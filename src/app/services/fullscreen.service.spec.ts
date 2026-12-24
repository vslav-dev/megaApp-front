import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { DeviceInfoService } from '@app/services/device-info.service';
import { FullscreenService } from '@app/services/fullscreen.service';

// jsdom has no Fullscreen API: these stand in for the browser's side of it.
const requestFullscreen = vi.fn(async () => setFullscreenElement(document.documentElement));
const exitFullscreen = vi.fn(async () => setFullscreenElement(null));

function setFullscreenElement(element: Element | null): void {
  Object.defineProperty(document, 'fullscreenElement', { configurable: true, value: element });
  document.dispatchEvent(new Event('fullscreenchange'));
}

function setup({ isTouch = true, isSupported = true } = {}): FullscreenService {
  Object.defineProperty(document, 'fullscreenEnabled', { configurable: true, value: isSupported });
  TestBed.configureTestingModule({
    providers: [{ provide: DeviceInfoService, useValue: { isTouch$$: signal(isTouch) } }],
  });
  return TestBed.inject(FullscreenService);
}

async function tap(onClick?: () => void): Promise<void> {
  const button = document.createElement('button');
  button.addEventListener('click', (event) => {
    event.stopPropagation();
    onClick?.();
  });
  document.body.append(button);
  button.click();
  button.remove();
  TestBed.tick();
  await Promise.resolve();
}

function openOverlay(html: string): void {
  document.body.insertAdjacentHTML('beforeend', `<div data-overlay>${html}</div>`);
}

describe('FullscreenService', () => {
  beforeEach(() => {
    localStorage.clear();
    document.documentElement.requestFullscreen = requestFullscreen;
    document.exitFullscreen = exitFullscreen;
    setFullscreenElement(null);
    vi.clearAllMocks();
  });

  afterEach(() => {
    document.querySelectorAll('[data-overlay]').forEach((overlay) => overlay.remove());
  });

  it.each([
    { isTouch: true, isSupported: true, expected: true },
    { isTouch: false, isSupported: true, expected: false },
    { isTouch: true, isSupported: false, expected: false },
  ])('is available: touch $isTouch, supported $isSupported -> $expected', ({ expected, ...device }) => {
    expect(setup(device).isAvailable$$()).toBe(expected);
  });

  it('is off by default: taps leave the page as it is', async () => {
    setup();
    await tap();
    expect(requestFullscreen).not.toHaveBeenCalled();
  });

  it('follows the switch within the same tap', async () => {
    const service = setup();

    await tap(() => service.isEnabled$$.set(true));
    expect(requestFullscreen).toHaveBeenCalledTimes(1);

    await tap(() => service.isEnabled$$.set(false));
    expect(exitFullscreen).toHaveBeenCalledTimes(1);
  });

  it('returns to fullscreen on the next tap after the user left it', async () => {
    const service = setup();
    await tap(() => service.isEnabled$$.set(true));
    setFullscreenElement(null);

    await tap();
    expect(requestFullscreen).toHaveBeenCalledTimes(2);
  });

  it('never enters on a desktop, even with the setting on', async () => {
    setup({ isTouch: false }).isEnabled$$.set(true);
    await tap();
    expect(requestFullscreen).not.toHaveBeenCalled();
  });

  it.each(['<dialog open></dialog>', '<div popover="manual"></div>'])(
    'waits while an overlay opened by the tap is on screen: %s',
    async (overlay) => {
      setup().isEnabled$$.set(true);
      await tap(() => openOverlay(overlay));
      expect(requestFullscreen).not.toHaveBeenCalled();
    },
  );

  it('does not count the toast layer as an overlay', async () => {
    setup().isEnabled$$.set(true);
    openOverlay('<notifications><div popover="manual"></div></notifications>');
    await tap();
    expect(requestFullscreen).toHaveBeenCalledTimes(1);
  });

  it('leaves fullscreen when a modal opened during the transition', () => {
    setup().isEnabled$$.set(true);
    openOverlay('<dialog open></dialog>');
    setFullscreenElement(document.documentElement);
    expect(exitFullscreen).toHaveBeenCalledTimes(1);
  });
});
