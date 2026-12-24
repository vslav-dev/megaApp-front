import { DOCUMENT } from '@angular/common';
import { afterNextRender, computed, inject, Injector, Service } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { DeviceInfoService } from '@app/services/device-info.service';
import { persistedSignal } from '@app/services/settings/persisted-signal';
import { fromEvent } from 'rxjs';
import { filter } from 'rxjs/operators';

// Hides the phone's system bars while the setting is on. Browsers enter fullscreen only from a tap, so every
// tap brings the page in line with the setting: the tap on the switch itself, the first one after a launch,
// and the next one after the user left fullscreen with a gesture.
@Service()
export class FullscreenService {
  private readonly document = inject(DOCUMENT);
  private readonly injector = inject(Injector);
  private readonly deviceInfoService = inject(DeviceInfoService);

  public readonly isEnabled$$ = persistedSignal('fullscreen', false, 'device');

  // Phones and tablets whose browser has the Fullscreen API: an iPhone has none for pages.
  public readonly isAvailable$$ = computed(
    () => this.deviceInfoService.isTouch$$() && Boolean(this.document.fullscreenEnabled),
  );

  public constructor() {
    // Captured: components stop the propagation of their clicks. Synced after the render, when the switch
    // has changed the setting and an overlay opened by this tap is already in the page.
    fromEvent(this.document, 'click', { capture: true })
      .pipe(
        filter(() => this.isAvailable$$()),
        takeUntilDestroyed(),
      )
      .subscribe(() => afterNextRender(() => this.sync(), { injector: this.injector }));

    // An overlay opened while the browser was still entering fullscreen is now under the page.
    fromEvent(this.document, 'fullscreenchange')
      .pipe(
        filter(() => this.isFullscreen() && this.isOverlayOpen()),
        takeUntilDestroyed(),
      )
      .subscribe(() => this.exit());
  }

  private sync(): void {
    if (this.isEnabled$$() === this.isFullscreen()) return;

    if (!this.isEnabled$$()) this.exit();
    else if (!this.isOverlayOpen()) this.enter();
  }

  // A refusal is not an error: the next tap tries again.
  private enter(): void {
    this.document.documentElement.requestFullscreen({ navigationUI: 'hide' }).catch(() => undefined);
  }

  private exit(): void {
    this.document.exitFullscreen().catch(() => undefined);
  }

  private isFullscreen(): boolean {
    return Boolean(this.document.fullscreenElement);
  }

  // Chrome puts a page entering fullscreen above the overlays already open, and a covered modal blocks the
  // whole page. Toasts do not count: their layer is always open and raises itself (see Notifications).
  private isOverlayOpen(): boolean {
    const overlays = [...this.document.querySelectorAll('dialog[open], [popover]')];
    return overlays.some((overlay) => !overlay.closest('notifications'));
  }
}
