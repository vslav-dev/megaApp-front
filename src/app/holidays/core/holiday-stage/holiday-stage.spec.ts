import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { HolidayAnchorDirective } from '@app/holidays/core/holiday-anchor.directive';
import { HolidayPerformanceService } from '@app/holidays/core/holiday-performance.service';
import { HolidayScreenState } from '@app/holidays/core/holiday-screen-state';
import { HolidayService } from '@app/holidays/core/holiday.service';
import { Decoration, HolidayTheme, StageEvent, StageEventType, StageLayer } from '@app/holidays/core/theme';
import { DeviceInfoService } from '@app/services/device-info.service';
import { SettingsService } from '@app/services/settings.service';
import { stubCanvas } from '@app/testing/canvas.fake';
import { HolidayStage } from './holiday-stage';

@Component({
  selector: 'decorated-screen',
  templateUrl: './holiday-stage.spec.html',
  imports: [HolidayAnchorDirective, HolidayStage],
})
class DecoratedScreen {
  public readonly theme$$ = signal<HolidayTheme>({});
  public readonly screen$$ = signal<HolidayScreenState>({
    dayIso: '2026-10-31',
    entryCount: 0,
    goalPercent: 0,
    isSectionOpen: false,
    isCovered: false,
  });
}

function setup(decoration: Partial<Decoration> = {}) {
  // Angular's own scheduler asks for frames too, so they are told apart by id.
  const frames = new Map<number, FrameRequestCallback>();
  let lastFrameId = 0;
  vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
    frames.set(++lastFrameId, callback);
    return lastFrameId;
  });
  vi.stubGlobal('cancelAnimationFrame', (id: number) => frames.delete(id));
  vi.stubGlobal(
    'ResizeObserver',
    class {
      public readonly observe = vi.fn();
      public readonly disconnect = vi.fn();
    },
  );

  const turnOffAfterFailure = vi.fn();
  const addFrame = vi.fn();
  TestBed.configureTestingModule({
    providers: [
      {
        provide: HolidayService,
        useValue: { today$$: signal(new Date(2026, 9, 31)), turnOffAfterFailure },
      },
      { provide: HolidayPerformanceService, useValue: { addFrame } },
      { provide: SettingsService, useValue: { darkTheme$$: signal(true) } },
      { provide: DeviceInfoService, useValue: { isKeyboardOpen$$: signal(false) } },
    ],
  });

  const events: StageEvent[] = [];
  const step = vi.fn();
  const listener: Decoration = {
    layer: StageLayer.Front,
    draw: vi.fn(),
    step,
    onEvent: (event) => events.push(event),
    ...decoration,
  };
  const fixture = TestBed.createComponent(DecoratedScreen);
  fixture.componentInstance.theme$$.set({ decorations: [() => listener] });
  document.body.append(fixture.nativeElement as HTMLElement);
  fixture.detectChanges();

  const host = fixture.nativeElement as HTMLElement;
  let now = 1000;
  const runFrame = (intervalMs = 16): void => {
    now += intervalMs;
    const callbacks = [...frames.values()];
    frames.clear();
    for (const callback of callbacks) callback(now);
  };
  const getMeasuredIntervals = (): unknown[] => addFrame.mock.calls.map(([intervalMs]) => intervalMs as unknown);
  const tap = (selector: string, detail = 1): void => {
    host.querySelector(selector)?.dispatchEvent(new MouseEvent('click', { bubbles: true, detail }));
  };
  const setScreen = (change: Partial<HolidayScreenState>): void => {
    fixture.componentInstance.screen$$.update((screen) => ({ ...screen, ...change }));
    fixture.detectChanges();
  };
  return { fixture, frames, events, step, turnOffAfterFailure, runFrame, getMeasuredIntervals, tap, setScreen };
}

describe('HolidayStage', () => {
  beforeEach(() => stubCanvas());
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
    document.body.replaceChildren();
  });

  it('reports a tap on the background', () => {
    const { events, tap } = setup();
    tap('.empty');
    expect(events.map(({ type }) => type)).toEqual([StageEventType.BackgroundTapped]);
  });

  it.each([
    ['a button', '.icon', 1],
    ['a keyboard click', '.empty', 0],
  ])('ignores %s', (_name, selector, detail) => {
    const { events, tap } = setup();
    tap(selector, detail);
    expect(events).toEqual([]);
  });

  it('leaves a tap that closes an open section to the screen', () => {
    const { events, tap, setScreen } = setup();
    setScreen({ isSectionOpen: true });
    tap('.empty');
    expect(events).toEqual([]);
  });

  it('stands still under a modal and goes on after it', () => {
    const { step, frames, runFrame, setScreen } = setup();
    runFrame();
    expect(step).toHaveBeenCalledTimes(1);

    setScreen({ isCovered: true });
    runFrame();
    expect(step).toHaveBeenCalledTimes(1);
    expect(frames.size).toBe(0);

    setScreen({ isCovered: false });
    runFrame();
    expect(step).toHaveBeenCalledTimes(2);
  });

  it('measures only the frames that follow one another', () => {
    const { runFrame, getMeasuredIntervals, setScreen } = setup();
    runFrame();
    runFrame(20);
    expect(getMeasuredIntervals()).toEqual([20]);

    // A modal, then a hidden tab: neither pause is a slow frame.
    setScreen({ isCovered: true });
    runFrame();
    setScreen({ isCovered: false });
    runFrame(9000);
    document.dispatchEvent(new Event('visibilitychange'));
    runFrame(9000);
    runFrame(30);
    expect(getMeasuredIntervals()).toEqual([20, 30]);
  });

  it('draws one still picture when the system asks to reduce motion', () => {
    vi.stubGlobal('matchMedia', () => ({ matches: true }));
    const draw = vi.fn();
    const { frames, runFrame } = setup({ draw });
    runFrame();
    expect(draw).toHaveBeenCalledOnce();
    expect(frames.size).toBe(0);
  });

  it('stops and turns the theme off when a decoration fails', () => {
    const error = new Error('cannot draw');
    const { frames, runFrame, turnOffAfterFailure } = setup({
      draw: () => {
        throw error;
      },
    });
    runFrame();
    expect(turnOffAfterFailure).toHaveBeenCalledExactlyOnceWith(error);
    expect(frames.size).toBe(0);
  });

  it('leaves nothing running after it is gone', () => {
    const { fixture, frames, events } = setup();
    const empty = document.querySelector('.empty');
    fixture.destroy();
    empty?.dispatchEvent(new MouseEvent('click', { bubbles: true, detail: 1 }));
    expect(frames.size).toBe(0);
    expect(events).toEqual([]);
  });
});
