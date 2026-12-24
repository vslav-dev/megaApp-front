import { NgComponentOutlet } from '@angular/common';
import {
  afterNextRender,
  Component,
  computed,
  DestroyRef,
  effect,
  ElementRef,
  inject,
  input,
  viewChild,
} from '@angular/core';
import { getBrush } from '@app/holidays/core/canvas/paint';
import { findHolidayAnchor } from '@app/holidays/core/holiday-anchor.directive';
import { HolidayPerformanceService } from '@app/holidays/core/holiday-performance.service';
import { HolidayScreenState } from '@app/holidays/core/holiday-screen-state';
import { HolidayService } from '@app/holidays/core/holiday.service';
import { prefersReducedMotion } from '@app/holidays/core/reduced-motion';
import { HolidayScene, SceneLayout } from '@app/holidays/core/scene';
import {
  HolidayAnchor,
  HolidayTheme,
  MEASURED_ANCHORS,
  Point,
  Rect,
  StageFacts,
  StageLayer,
} from '@app/holidays/core/theme';
import { DeviceInfoService } from '@app/services/device-info.service';
import { SettingsService } from '@app/services/settings.service';
import { clamp } from '@app/shared/utils';

const MAX_PIXEL_RATIO = 2;
const MAX_STEP_SECONDS = 0.034;
// How far the middle canvas goes beyond the visible part of the screen, above and below it.
const MIDDLE_MARGIN_PX = 256;
// Whatever the user can work with: a tap on it is never a tap on the background.
const WORKING_ELEMENTS = 'a, button, input, select, textarea, label, dialog, v-expand, navigation, notifications';

// The canvases of a holiday theme and their clock. Put it into the screen to decorate, next to its content;
// the screen itself must be positioned (position: relative).
@Component({
  selector: 'holiday-stage',
  templateUrl: './holiday-stage.html',
  styleUrl: './holiday-stage.scss',
  host: { 'aria-hidden': 'true' },
  imports: [NgComponentOutlet],
})
export class HolidayStage {
  public readonly themeInput = input.required<HolidayTheme>();
  public readonly screenInput = input.required<HolidayScreenState>();

  private readonly backElem = viewChild.required<ElementRef<HTMLCanvasElement>>('backElem');
  private readonly middleAreaElem = viewChild.required<ElementRef<HTMLElement>>('middleAreaElem');
  private readonly middleElem = viewChild.required<ElementRef<HTMLCanvasElement>>('middleElem');
  private readonly frontElem = viewChild.required<ElementRef<HTMLCanvasElement>>('frontElem');

  private readonly holidayService = inject(HolidayService);
  private readonly performanceService = inject(HolidayPerformanceService);
  private readonly settingsService = inject(SettingsService);
  private readonly deviceInfoService = inject(DeviceInfoService);
  private readonly destroyRef = inject(DestroyRef);

  private readonly isStill = prefersReducedMotion();
  private readonly isRunning$$ = computed(
    () => !this.isStill && !this.screenInput().isCovered && !this.deviceInfoService.isKeyboardOpen$$(),
  );
  private readonly facts$$ = computed((): StageFacts => {
    const { dayIso, entryCount, goalPercent } = this.screenInput();
    return {
      dayIso,
      entryCount,
      goalPercent,
      isDark: this.settingsService.darkTheme$$(),
      today: this.holidayService.today$$(),
    };
  });

  private scene: HolidayScene | null = null;
  // The place of the middle canvas inside its area.
  private middleTopPx = 0;
  private frameId: number | null = null;
  // Null = the motion stood still before this frame.
  private lastFrameAt: number | null = null;

  private readonly factsEffect$$ = effect(() => {
    const facts = this.facts$$();
    this.isRunning$$();
    this.guard(() => this.scene?.setFacts(facts));
    this.requestFrame();
  });

  public constructor() {
    afterNextRender(() => this.guard(() => this.start()));
    this.destroyRef.onDestroy(() => this.stop());
  }

  private start(): void {
    const anchors = MEASURED_ANCHORS.map((anchor) => findHolidayAnchor(anchor));
    this.scene = new HolidayScene(this.themeInput(), this.measureLayout(), this.facts$$(), this.isStill);

    const resizeObserver = new ResizeObserver(() => {
      this.guard(() => this.scene?.setLayout(this.measureLayout()));
      this.requestFrame();
    });
    for (const element of [...anchors, this.backElem().nativeElement]) resizeObserver.observe(element);

    const listeners = new AbortController();
    const { signal } = listeners;
    // Capture: the state must be read before the tap itself closes a section or opens a modal.
    document.addEventListener('click', (event) => this.onClick(event), { signal, capture: true });
    document.addEventListener('pointermove', (event) => this.onPointerMove(event), { signal, passive: true });
    for (const type of ['pointerup', 'pointercancel']) {
      document.addEventListener(type, () => this.onPointerGone(), { signal });
    }
    // A hidden tab gets no frames: the time spent there is not a slow frame.
    document.addEventListener('visibilitychange', () => (this.lastFrameAt = null), { signal });
    window.addEventListener('scroll', () => this.requestFrame(), { signal, passive: true });

    this.destroyRef.onDestroy(() => {
      resizeObserver.disconnect();
      listeners.abort();
    });
    this.requestFrame();
  }

  private stop(): void {
    this.scene = null;
    if (this.frameId !== null) cancelAnimationFrame(this.frameId);
    this.frameId = null;
  }

  private requestFrame(): void {
    if (this.scene) this.frameId ??= requestAnimationFrame((now) => this.guard(() => this.renderFrame(now)));
  }

  private renderFrame(now: number): void {
    this.frameId = null;
    if (!this.scene) return;

    const isRunning = this.isRunning$$();
    const intervalMs = this.lastFrameAt === null ? 0 : now - this.lastFrameAt;
    this.lastFrameAt = isRunning ? now : null;

    const drawStartedAt = performance.now();
    this.scene.fixedOrigin = this.toMiddle({ x: 0, y: window.innerHeight - this.scene.size.height });
    if (isRunning) this.scene.step(Math.min(MAX_STEP_SECONDS, intervalMs / 1000));
    this.drawFixedLayer(this.scene, StageLayer.Back, this.backElem().nativeElement);
    this.drawMiddleLayer(this.scene);
    this.drawFixedLayer(this.scene, StageLayer.Front, this.frontElem().nativeElement);

    if (!isRunning) return;
    if (intervalMs > 0) this.performanceService.addFrame(intervalMs, performance.now() - drawStartedAt);
    this.requestFrame();
  }

  private drawFixedLayer(scene: HolidayScene, layer: StageLayer, canvas: HTMLCanvasElement): void {
    scene.draw(layer, prepareCanvas(canvas, scene.size.width, scene.size.height));
  }

  // The canvas covers only the visible part of a long list. It scrolls together with the page, so it
  // never lags behind the cards, and is moved on when its margin is about to run out.
  private drawMiddleLayer(scene: HolidayScene): void {
    const area = this.middleAreaElem().nativeElement;
    const canvas = this.middleElem().nativeElement;
    const height = Math.min(area.clientHeight, window.innerHeight + MIDDLE_MARGIN_PX * 2);
    const visibleTop = this.toMiddle({ x: 0, y: 0 }).y;
    const bestTop = clamp(visibleTop - MIDDLE_MARGIN_PX, 0, area.clientHeight - height);
    const hasDrifted = Math.abs(bestTop - this.middleTopPx) > MIDDLE_MARGIN_PX / 2;
    const isBelowArea = this.middleTopPx > area.clientHeight - height;
    if (hasDrifted || isBelowArea) this.middleTopPx = bestTop;

    canvas.style.top = `${this.middleTopPx}px`;
    canvas.style.height = `${height}px`;
    const brush = prepareCanvas(canvas, area.clientWidth, height);
    brush.translate(0, -this.middleTopPx);
    scene.draw(StageLayer.Middle, brush);
  }

  private measureLayout(): SceneLayout {
    const { clientWidth: width, clientHeight: height } = this.backElem().nativeElement;
    return {
      size: { width, height },
      anchors: {
        [HolidayAnchor.DateRowStart]: this.measureAnchor(HolidayAnchor.DateRowStart),
        [HolidayAnchor.DateRowEnd]: this.measureAnchor(HolidayAnchor.DateRowEnd),
        [HolidayAnchor.DayCard]: this.measureAnchor(HolidayAnchor.DayCard),
        [HolidayAnchor.EntryList]: this.measureAnchor(HolidayAnchor.EntryList),
      },
    };
  }

  private measureAnchor(anchor: HolidayAnchor): Rect {
    const { x, y, width, height } = findHolidayAnchor(anchor).getBoundingClientRect();
    return { ...this.toMiddle({ x, y }), width, height };
  }

  // From the browser's viewport coordinates to those of the middle layer.
  private toMiddle(point: Point): Point {
    const area = this.middleAreaElem().nativeElement.getBoundingClientRect();
    return { x: point.x - area.x, y: point.y - area.y };
  }

  private onClick(event: MouseEvent): void {
    // detail 0 = a keyboard "click": it has no place on the screen.
    if (!this.isRunning$$() || event.detail === 0 || this.screenInput().isSectionOpen) return;
    if (!(event.target instanceof Element) || event.target.closest(WORKING_ELEMENTS)) return;

    this.guard(() => this.scene?.tap(this.toMiddle({ x: event.clientX, y: event.clientY })));
  }

  private onPointerMove(event: PointerEvent): void {
    if (this.scene) this.scene.pointer = this.toMiddle({ x: event.clientX, y: event.clientY });
  }

  private onPointerGone(): void {
    if (this.scene) this.scene.pointer = null;
  }

  private guard(action: () => void): void {
    try {
      action();
    } catch (error) {
      this.stop();
      this.holidayService.turnOffAfterFailure(error);
    }
  }
}

// A cleared canvas of the given CSS size, ready to draw in CSS pixels.
function prepareCanvas(canvas: HTMLCanvasElement, width: number, height: number): CanvasRenderingContext2D {
  const ratio = Math.min(MAX_PIXEL_RATIO, window.devicePixelRatio);
  const pixelWidth = Math.round(width * ratio);
  const pixelHeight = Math.round(height * ratio);
  if (canvas.width !== pixelWidth) canvas.width = pixelWidth;
  if (canvas.height !== pixelHeight) canvas.height = pixelHeight;

  const brush = getBrush(canvas);
  brush.setTransform(ratio, 0, 0, ratio, 0, 0);
  brush.clearRect(0, 0, width, height);
  return brush;
}
