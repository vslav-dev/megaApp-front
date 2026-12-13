import { computed, Service, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { isPhoneScreen, screenColumnCount } from '@app/shared/screen-layout';
import { EMPTY, fromEvent, merge } from 'rxjs';
import { map, startWith } from 'rxjs/operators';

interface DeviceInfo {
  isMobile: boolean;
  hasRearCamera: boolean;
  hasFrontCamera: boolean;
  isTouchDevice: boolean;
  platform: 'mobile' | 'tablet' | 'desktop';
}

const KEYBOARD_DETECTION_HEIGHT_THRESHOLD_PX = 150;
const KEYBOARD_CLOSE_DEBOUNCE_MS = 150; // don't show buttons between food diary selections
const COARSE_POINTER_QUERY = '(pointer: coarse)';

interface ViewportState {
  widthPx: number;
  isTouch: boolean;
  isPhone: boolean;
}

function readViewport(): ViewportState {
  const isTouch = window.matchMedia?.(COARSE_POINTER_QUERY).matches ?? false;
  return {
    widthPx: window.innerWidth,
    isTouch,
    isPhone: isPhoneScreen(window.screen.width, window.screen.height, isTouch),
  };
}

@Service()
export class DeviceInfoService {
  // Re-read on resize (a foldable unfolding changes the screen) and on a primary-pointer change
  // (a tablet keyboard with a trackpad attached). Rotation changes neither the phone class nor the input.
  private readonly viewport$$ = toSignal(
    merge(
      fromEvent(window, 'resize'),
      window.matchMedia ? fromEvent(window.matchMedia(COARSE_POINTER_QUERY), 'change') : EMPTY,
    ).pipe(startWith(null), map(readViewport)),
    { requireSync: true },
  );

  public readonly windowWidthPx$$ = computed(() => this.viewport$$().widthPx);

  // The device is a phone: decided by the screen, never by the window width.
  public readonly isPhone$$ = computed(() => this.viewport$$().isPhone);

  // A finger is the primary input (phones and tablets): bigger rows, swipes, no hover-only controls.
  public readonly isTouch$$ = computed(() => this.viewport$$().isTouch);

  // The single-column layout with the mobile chrome (hamburger, FABs): every phone, plus any window
  // too narrow for two columns.
  public readonly isCompact$$ = computed(() => this.isPhone$$() || screenColumnCount(this.windowWidthPx$$()) === 1);

  // How many columns a multi-column screen shows: 1 in the compact layout, otherwise as many as fit (2+).
  public readonly screenColumnCount$$ = computed(() =>
    this.isCompact$$() ? 1 : screenColumnCount(this.windowWidthPx$$()),
  );

  public readonly isMobileDevice$$ = computed(() => this.isDeviceMobile());
  public readonly isDesktopDevice$$ = computed(() => !this.isDeviceMobile());

  public readonly hasCameras$$ = computed(() => this.shouldShowCameraButton());

  public readonly isKeyboardOpen$$ = signal(false);

  // Shared by every fixed-position mobile FAB — keyboard opening pushes the viewport up, so FABs
  // slide off-screen rather than floating over the keyboard.
  public readonly shouldHideFabButtons$$ = computed(() => this.isCompact$$() && this.isKeyboardOpen$$());

  private deviceInfo: DeviceInfo | null = null;
  private initialViewportHeight: number = 0;
  private keyboardCloseTimeout: ReturnType<typeof setTimeout> | null = null;

  public constructor() {
    this.setupKeyboardDetection();
  }

  private setupKeyboardDetection(): void {
    if (typeof window === 'undefined') return;

    const visualViewport = window.visualViewport;
    if (!visualViewport) return;

    this.initialViewportHeight = visualViewport.height;

    const checkKeyboardState = () => {
      const currentHeight = visualViewport.height;
      const heightDifference = this.initialViewportHeight - currentHeight;
      const isOpen = heightDifference > KEYBOARD_DETECTION_HEIGHT_THRESHOLD_PX;

      if (isOpen) {
        if (this.keyboardCloseTimeout) {
          clearTimeout(this.keyboardCloseTimeout);
          this.keyboardCloseTimeout = null;
        }
        this.isKeyboardOpen$$.set(true);
      } else {
        if (this.keyboardCloseTimeout) {
          clearTimeout(this.keyboardCloseTimeout);
        }
        this.keyboardCloseTimeout = setTimeout(() => {
          this.isKeyboardOpen$$.set(false);
          this.keyboardCloseTimeout = null;
        }, KEYBOARD_CLOSE_DEBOUNCE_MS);
      }
    };

    visualViewport.addEventListener('resize', checkKeyboardState);
    visualViewport.addEventListener('scroll', checkKeyboardState);
  }

  public shouldShowCameraButton(): boolean {
    const userAgent = navigator.userAgent.toLowerCase();
    const isLaptop =
      userAgent.includes('macintosh') ||
      userAgent.includes('windows') ||
      (userAgent.includes('linux') && !userAgent.includes('android'));

    const isTouchDevice = this.isTouchDevice();
    if (isLaptop && !isTouchDevice) {
      return false;
    }

    const isMobile = this.isDeviceMobile();
    const hasMediaDevices = Boolean(navigator.mediaDevices && 'getUserMedia' in navigator.mediaDevices);
    return (isMobile || isTouchDevice) && hasMediaDevices;
  }

  private isTouchDevice(): boolean {
    return 'ontouchstart' in window || navigator.maxTouchPoints > 0;
  }

  private isDeviceMobile(): boolean {
    const userAgent = navigator.userAgent.toLowerCase();
    const mobileKeywords = ['android', 'iphone', 'ipad', 'ipod', 'blackberry', 'windows phone', 'mobile', 'opera mini'];

    return mobileKeywords.some((keyword) => userAgent.includes(keyword));
  }

  public async shouldShowCameraButtonAsync(): Promise<boolean> {
    const deviceInfo = await this.getDeviceInfo();

    return deviceInfo.isMobile || deviceInfo.hasRearCamera;
  }

  public async getDeviceInfo(): Promise<DeviceInfo> {
    if (this.deviceInfo) {
      return this.deviceInfo;
    }

    const isTouchDevice = this.isTouchDevice();
    const isMobile = this.isDeviceMobile();
    const platform = this.getDevicePlatform();
    const { hasRearCamera, hasFrontCamera } = await this.detectCameras();

    this.deviceInfo = {
      isMobile,
      hasRearCamera,
      hasFrontCamera,
      isTouchDevice,
      platform,
    };

    return this.deviceInfo;
  }

  public logDeviceInfo(): void {
    const isMobile = this.isDeviceMobile();
    const isTouchDevice = this.isTouchDevice();
    const hasMediaDevices = Boolean(navigator.mediaDevices && 'getUserMedia' in navigator.mediaDevices);
    const userAgent = navigator.userAgent;
    const shouldShow = this.shouldShowCameraButton();

    console.log('Device Detection Info:', {
      userAgent,
      isMobile,
      isTouchDevice,
      hasMediaDevices,
      shouldShowCameraButton: shouldShow,
      platform: this.getDevicePlatform(),
    });
  }

  public getDevicePlatform(): 'mobile' | 'tablet' | 'desktop' {
    const userAgent = navigator.userAgent.toLowerCase();

    if (/iphone|android.*mobile/.test(userAgent)) {
      return 'mobile';
    }

    if (/ipad|android(?!.*mobile)|tablet/.test(userAgent)) {
      return 'tablet';
    }

    return 'desktop';
  }

  private async detectCameras(): Promise<{ hasRearCamera: boolean; hasFrontCamera: boolean }> {
    try {
      if (!navigator.mediaDevices?.enumerateDevices) {
        return { hasRearCamera: false, hasFrontCamera: false };
      }

      const devices = await navigator.mediaDevices.enumerateDevices();
      const videoInputs = devices.filter((device) => device.kind === 'videoinput');

      let hasRearCamera = false;
      let hasFrontCamera = false;

      for (const device of videoInputs) {
        const label = device.label.toLowerCase();

        if (label.includes('back') || label.includes('rear') || label.includes('environment')) {
          hasRearCamera = true;
        } else if (label.includes('front') || label.includes('user') || label.includes('facing')) {
          hasFrontCamera = true;
        } else if (label.includes('webcam') || label.includes('camera') || label.includes('usb')) {
          hasFrontCamera = true;
        }
      }

      if (videoInputs.length > 0 && !hasRearCamera && !hasFrontCamera) {
        const isMobile = this.isDeviceMobile();

        if (isMobile) {
          if (videoInputs.length === 1) {
            hasRearCamera = true;
          } else {
            hasRearCamera = true;
            hasFrontCamera = true;
          }
        } else {
          hasFrontCamera = true;
        }
      }

      return { hasRearCamera, hasFrontCamera };
    } catch (error) {
      console.warn('Failed to detect cameras:', error);
      return { hasRearCamera: false, hasFrontCamera: false };
    }
  }
}
