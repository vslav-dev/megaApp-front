import {
  Component,
  ElementRef,
  Injector,
  DestroyRef,
  afterNextRender,
  computed,
  effect,
  inject,
  input,
  linkedSignal,
  signal,
  viewChild,
} from '@angular/core';
import { I18nService } from '@app/services/i18n.service';
import { TimeCatalogueService } from '@app/services/time/time-catalogue.service';
import { TimeDisplayPrefsService } from '@app/services/time/time-display-prefs.service';
import { isConfirmedEntry, TimeEntriesService } from '@app/services/time/time-entries.service';
import { TimeEntry, TimeEntrySelection } from '@app/shared/time-types';
import { ActivityPicker } from '@app/components/time/activity-picker/activity-picker';
import {
  Adjustment,
  cachedMeasure,
  dayIsoToDayNumber,
  dayNumberToDayIso,
  MeasureText,
  MINUTES_PER_DAY,
  toAbsoluteMinutes,
} from './timeline-segments';
import { PreviewSlot, TimelineRow } from './timeline-row/timeline-row';
import { localToday } from './local-today';
import { rowWindow, sameRowRange } from './row-window';

const MIN_DURATION_MINUTES = 10;
const DEFAULT_DURATION_MINUTES = 60;
const INITIAL_VISIBLE_DAYS = 45;
// Must match the row's border-bottom (1px): rows sit edge to edge, with no gap between them.
const ROW_BORDER_PX = 1;
// A pause this long ends a scroll gesture: its speed no longer stretches the rows ahead.
const SCROLL_IDLE_MS = 150;
// Must match the width of the handle pseudo-elements in timeline-row.scss.
const HANDLE_WIDTH_PX = 8;
const HOUR_TICKS = [0, 3, 6, 9, 12, 15, 18, 21, 24] as const;
const GRID_LINE_HOURS = Array.from({ length: 23 }, (_, i) => i + 1);

const PickerMode = {
  Create: 'create',
  Edit: 'edit',
} as const;

const HandleSide = {
  Left: 'left',
  Right: 'right',
} as const;

type HandleSide = (typeof HandleSide)[keyof typeof HandleSide];

type PickerState =
  | {
      mode: typeof PickerMode.Create;
      dayIso: string;
      startMinute: number;
      endMinute: number;
      x: number;
      y: number;
    }
  | { mode: typeof PickerMode.Edit; entryId: number; x: number; y: number };

// The dragged entry plus the days it touches, before the drag and now: only their rows get it.
interface ActiveDrag {
  adjustment: Adjustment;
  firstDayNumber: number;
  lastDayNumber: number;
}

interface HoveredSegment {
  dayIso: string;
  entryId: number;
}

interface Range {
  start: number;
  end: number;
}

@Component({
  selector: 'timeline-board',
  templateUrl: './timeline-board.html',
  styleUrl: './timeline-board.scss',
  imports: [ActivityPicker, TimelineRow],
})
export class TimelineBoard {
  public readonly snapMinutesInput = input<number>(15);

  private readonly timelineScrollElem = viewChild<ElementRef<HTMLDivElement>>('timelineScrollElem');
  private readonly laneMeasureElem = viewChild<ElementRef<HTMLDivElement>>('laneMeasureElem');

  protected readonly gridLineHours = GRID_LINE_HOURS;

  private readonly injector = inject(Injector);
  private readonly i18nService = inject(I18nService);

  protected readonly hourTicks$$ = computed(() =>
    HOUR_TICKS.map((hour) => ({ hour, label: this.i18nService.formatHour(hour) })),
  );
  private readonly destroyRef = inject(DestroyRef);
  private readonly timeEntriesService = inject(TimeEntriesService);
  private readonly timeCatalogueService = inject(TimeCatalogueService);
  protected readonly timeDisplayPrefsService = inject(TimeDisplayPrefsService);

  protected readonly isLoaded$$ = computed(() => this.timeEntriesService.isLoaded$$());
  // Switches at local midnight: the new day's row lights up and tomorrow's row appears.
  protected readonly todayIso$$ = localToday();
  // Renders one day beyond today so a late-evening entry (e.g. started 23:00) can be
  // dragged/resized past midnight into a visible "tomorrow" lane.
  private readonly lastVisibleDayNumber$$ = computed(() => dayIsoToDayNumber(this.todayIso$$()) + 1);
  private readonly currentYear$$ = computed(() => this.todayIso$$().slice(0, 4));

  // The whole history is in memory, so the board spans it from the first day with an entry: the
  // virtualization keeps the DOM to the visible rows, and scrolling never hits an edge to load
  // more. The first day only ever moves earlier — deleting the oldest entry must not shift every
  // row under the reader.
  private readonly firstDayNumber$$ = linkedSignal<number, number>({
    source: () => this.earliestEntryDayNumber(),
    computation: (earliest, previous) => (previous ? Math.min(previous.value, earliest) : earliest),
  });

  protected readonly days$$ = computed<string[]>(() => {
    const days: string[] = [];
    for (let dayNumber = this.firstDayNumber$$(); dayNumber <= this.lastVisibleDayNumber$$(); dayNumber++) {
      days.push(dayNumberToDayIso(dayNumber));
    }
    return days;
  });

  // Every lane has the same width and every segment the same font: one observer for the whole
  // board, on the top spacer's lane cell. Rows lay out their labels from these, measuring nothing.
  protected readonly laneWidthPx$$ = signal(0);
  protected readonly measure$$ = signal<MeasureText | null>(null);
  private readonly laneMeasureEffect$$ = effect((onCleanup) => {
    const measureEl = this.laneMeasureElem()?.nativeElement;
    if (!measureEl) return;
    let font = '';
    const observer = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      this.laneWidthPx$$.set(entry.contentRect.width);
      const nextFont = getComputedStyle(measureEl).font;
      if (nextFont !== font) {
        font = nextFont;
        this.measure$$.set(cachedMeasure(font));
      }
    });
    observer.observe(measureEl);
    onCleanup(() => observer.disconnect());
  });

  // Windowed rendering: only day-rows within the viewport (+ buffers, see row-window.ts) mount —
  // days$$() spans years of history, the DOM must not.
  private readonly scrollTop$$ = signal(0);
  // The scroll's speed, in px per ms: its peak within the gesture, so the rows ahead only grow while
  // it lasts (a jittery speed would mount and unmount rows at their far edge every frame).
  // Back to 0 once the scroll pauses; a turn around starts over.
  private readonly scrollVelocity$$ = signal(0);
  private readonly scrollContainerHeightPx$$ = signal(600);
  // The scroll container exists only once entries are loaded, so its listeners attach when the
  // element appears (and detach if it goes away), not once after the first render.
  private readonly containerResizeEffect$$ = effect((onCleanup) => {
    const scrollEl = this.timelineScrollElem()?.nativeElement;
    if (!scrollEl) return;
    this.scrollContainerHeightPx$$.set(scrollEl.clientHeight);
    const observer = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (entry) this.scrollContainerHeightPx$$.set(entry.contentRect.height);
    });
    observer.observe(scrollEl);
    onCleanup(() => observer.disconnect());
  });

  // Native passive listener instead of an Angular (scroll) template binding — a
  // template binding marks the view dirty on every single scroll event.
  // rAF-coalescing caps the signal writes that drive the view to once per frame.
  private readonly scrollListenerEffect$$ = effect((onCleanup) => {
    const scrollEl = this.timelineScrollElem()?.nativeElement;
    if (!scrollEl) return;
    // The container may already be scrolled (initial scroll to the bottom) before this attaches.
    this.scrollTop$$.set(scrollEl.scrollTop);

    let pendingScrollTop: number | null = null;
    let rafScheduled = false;
    let lastFlushAt = 0;
    let idleTimer = 0;
    const flushScroll = () => {
      rafScheduled = false;
      if (pendingScrollTop === null) return;
      const now = performance.now();
      const elapsed = now - lastFlushAt;
      if (elapsed > 0 && elapsed < SCROLL_IDLE_MS) {
        const velocity = (pendingScrollTop - this.scrollTop$$()) / elapsed;
        const peak = this.scrollVelocity$$();
        if (Math.sign(velocity) !== Math.sign(peak) || Math.abs(velocity) > Math.abs(peak)) {
          this.scrollVelocity$$.set(velocity);
        }
      }
      lastFlushAt = now;
      this.scrollTop$$.set(pendingScrollTop);
      pendingScrollTop = null;
    };

    const onScroll = () => {
      pendingScrollTop = scrollEl.scrollTop;
      if (!rafScheduled) {
        rafScheduled = true;
        requestAnimationFrame(flushScroll);
      }
      clearTimeout(idleTimer);
      idleTimer = setTimeout(() => this.scrollVelocity$$.set(0), SCROLL_IDLE_MS);
    };

    scrollEl.addEventListener('scroll', onScroll, { passive: true });
    onCleanup(() => {
      scrollEl.removeEventListener('scroll', onScroll);
      clearTimeout(idleTimer);
    });
  });

  // The rows' pointer events, delegated to the container as native listeners: a template binding
  // would mark the board dirty on every mouse move; here only a real change of state (the hovered
  // segment, the preview slot) reaches a signal.
  private readonly pointerEventsEffect$$ = effect((onCleanup) => {
    const scrollEl = this.timelineScrollElem()?.nativeElement;
    if (!scrollEl) return;
    const listeners = new AbortController();
    const options = { signal: listeners.signal };
    scrollEl.addEventListener('pointerdown', (event) => this.onPointerDown(event), options);
    scrollEl.addEventListener('click', (event) => this.onClick(event), options);
    scrollEl.addEventListener('mousemove', (event) => this.onMouseMove(event), options);
    scrollEl.addEventListener('mouseover', (event) => this.onMouseOver(event), options);
    scrollEl.addEventListener('mouseleave', () => this.onMouseLeave(), options);
    onCleanup(() => listeners.abort());
  });

  private readonly rowHeightPx$$ = computed(() => this.timeDisplayPrefsService.rowHeightPx$$() + ROW_BORDER_PX);

  private readonly visibleRowRange$$ = computed(
    () =>
      rowWindow({
        scrollTopPx: this.scrollTop$$(),
        viewportPx: this.scrollContainerHeightPx$$(),
        velocityPxPerMs: this.scrollVelocity$$(),
        rowHeightPx: this.rowHeightPx$$(),
        totalRows: this.days$$().length,
      }),
    { equal: sameRowRange },
  );

  protected readonly visibleDays$$ = computed(() => {
    const { startIndex, endIndex } = this.visibleRowRange$$();
    return this.days$$().slice(startIndex, endIndex);
  });

  protected readonly paddingTopPx$$ = computed(() => this.visibleRowRange$$().startIndex * this.rowHeightPx$$());

  protected readonly paddingBottomPx$$ = computed(() => {
    const { endIndex } = this.visibleRowRange$$();
    return (this.days$$().length - endIndex) * this.rowHeightPx$$();
  });

  // Rows of empty space under the last day: the board opens at the bottom, and this lifts the
  // newest days above the screen's edge. Only the scroll height grows, the row indices stay.
  protected readonly bottomGapPx$$ = computed(
    () => this.timeDisplayPrefsService.bottomGapRows$$() * this.rowHeightPx$$(),
  );

  // The year column appears once rows of an earlier year come into view, and stays: toggling it
  // back and forth would change every lane's width while scrolling around New Year.
  protected readonly shouldShowYearColumn$$ = linkedSignal<boolean, boolean>({
    source: () => {
      const firstVisibleDay = this.visibleDays$$()[0];
      return firstVisibleDay !== undefined && firstVisibleDay.slice(0, 4) !== this.currentYear$$();
    },
    computation: (isOlderYearVisible, previous) => isOlderYearVisible || (previous?.value ?? false),
  });

  private readonly activeDrag$$ = signal<ActiveDrag | null>(null);
  private readonly previewSlot$$ = signal<PreviewSlot | null>(null);
  private readonly hoveredSegment$$ = signal<HoveredSegment | null>(null);
  protected readonly pickerState$$ = signal<PickerState | null>(null);
  // The hour of day the picked slot starts at: the picker ranks its choices for it.
  protected readonly pickerHour$$ = computed(() => {
    const picker = this.pickerState$$();
    if (!picker) return 0;
    if (picker.mode === PickerMode.Create) return Math.floor(picker.startMinute / 60);
    const entry = this.timeEntriesService.entries$$().find((candidate) => candidate.id === picker.entryId);
    return entry ? Number(entry.startAt.slice(11, 13)) : 0;
  });
  // The edited entry's current selection is highlighted in the picker; a new entry starts empty.
  protected readonly pickerInitialSelection$$ = computed((): TimeEntrySelection | null => {
    const picker = this.pickerState$$();
    if (picker?.mode !== PickerMode.Edit) return null;
    const entry = this.timeEntriesService.entries$$().find((candidate) => candidate.id === picker.entryId);
    return entry ? { variantId: entry.variantId, backgroundVariantId: entry.backgroundVariantId } : null;
  });
  protected readonly isInitialScrollReady$$ = signal(false);

  private hasScrolledToInitialBottom = false;
  // While a new block is being stretched — and then while the picker for it is open — the
  // preview shows that block, and hovering the lanes leaves it alone.
  private isCreatingRange = false;
  private readonly initialBottomScrollEffect$$ = effect(() => {
    if (!this.isLoaded$$() || this.hasScrolledToInitialBottom) return;
    this.scrollToBottomAfterRender();
  });

  protected hourLeftPct(hour: number): number {
    return (hour / 24) * 100;
  }

  protected isMajorGridHour(hour: number): boolean {
    return hour % 3 === 0;
  }

  //                                                            ~~~ PER-ROW STATE ~~~
  // Each row gets its own slice: null for rows the state doesn't concern, so their inputs stay
  // unchanged and they are not re-rendered.

  protected adjustmentFor(dayIso: string): Adjustment | null {
    const drag = this.activeDrag$$();
    if (!drag) return null;
    const dayNumber = dayIsoToDayNumber(dayIso);
    return dayNumber >= drag.firstDayNumber && dayNumber <= drag.lastDayNumber ? drag.adjustment : null;
  }

  protected previewFor(dayIso: string): PreviewSlot | null {
    const preview = this.previewSlot$$();
    return preview?.dayIso === dayIso ? preview : null;
  }

  protected hoveredEntryIdFor(dayIso: string): number | null {
    const hovered = this.hoveredSegment$$();
    return hovered?.dayIso === dayIso && !this.activeDrag$$() ? hovered.entryId : null;
  }

  //                                                            ~~~ POINTER EVENTS ~~~

  private onPointerDown(event: PointerEvent): void {
    const target = event.target as HTMLElement;
    if (target.closest('.seg-delete')) return;
    const laneEl = target.closest<HTMLElement>('.lane');
    const dayIso = laneEl?.dataset['dayIso'];
    if (!laneEl || !dayIso) return;

    const segEl = target.closest<HTMLElement>('.seg');
    if (!segEl) {
      this.onLanePointerDown(event, laneEl, dayIso);
      return;
    }

    // An entry whose create the server hasn't confirmed yet has no real id to address — it can't
    // be moved, resized, edited or deleted until it has one.
    const entry = this.findEntry(dayIso, Number(segEl.dataset['entryId']));
    if (!entry || !isConfirmedEntry(entry)) return;
    const side = this.handleSideAt(segEl, event.clientX);
    if (side) {
      this.startResize(event, laneEl, entry, side);
    } else {
      this.startMove(event, laneEl, entry);
    }
  }

  // The handles are the segment's pseudo-elements: a press within their width of an edge that has
  // one. Where both overlap (a very narrow segment), the end handle wins, as it is drawn on top.
  private handleSideAt(segEl: HTMLElement, clientX: number): HandleSide | null {
    const rect = segEl.getBoundingClientRect();
    if (segEl.classList.contains('has-end-handle') && rect.right - clientX <= HANDLE_WIDTH_PX) return HandleSide.Right;
    if (segEl.classList.contains('has-start-handle') && clientX - rect.left <= HANDLE_WIDTH_PX) return HandleSide.Left;
    return null;
  }

  private onClick(event: MouseEvent): void {
    const target = event.target as HTMLElement;
    if (!target.closest('.seg-delete')) return;
    const dayIso = target.closest<HTMLElement>('.lane')?.dataset['dayIso'];
    const entryId = Number(target.closest<HTMLElement>('.seg')?.dataset['entryId']);
    const entry = dayIso ? this.findEntry(dayIso, entryId) : undefined;
    if (entry) this.timeEntriesService.deleteEntry(entry.id);
  }

  private onMouseOver(event: MouseEvent): void {
    const target = event.target as HTMLElement;
    const segEl = target.closest<HTMLElement>('.seg');
    const dayIso = target.closest<HTMLElement>('.lane')?.dataset['dayIso'];
    const next = segEl && dayIso ? { dayIso, entryId: Number(segEl.dataset['entryId']) } : null;
    const current = this.hoveredSegment$$();
    if (current?.dayIso === next?.dayIso && current?.entryId === next?.entryId) return;
    this.hoveredSegment$$.set(next);
  }

  private onMouseMove(event: MouseEvent): void {
    if (this.isCreatingRange || this.pickerState$$()) return;
    const laneEl = (event.target as HTMLElement).closest<HTMLElement>('.lane');
    const dayIso = laneEl?.dataset['dayIso'];
    if (!laneEl || !dayIso || this.activeDrag$$()) {
      this.setPreviewSlot(null);
      return;
    }
    const laneRect = laneEl.getBoundingClientRect();
    const rawMinute = ((event.clientX - laneRect.left) / laneRect.width) * MINUTES_PER_DAY;
    const slot = this.findGapSlot(dayIso, rawMinute);
    this.setPreviewSlot(slot && this.toPreviewSlot(dayIso, slot));
  }

  private onMouseLeave(): void {
    this.hoveredSegment$$.set(null);
    if (this.isCreatingRange || this.pickerState$$()) return;
    this.setPreviewSlot(null);
  }

  // An entry shown in a day's row started that day or the day before (crossing midnight).
  private findEntry(dayIso: string, entryId: number): TimeEntry | undefined {
    const index = this.timeEntriesService.entriesByDay$$();
    const previousDayIso = dayNumberToDayIso(dayIsoToDayNumber(dayIso) - 1);
    return [...(index.get(dayIso) ?? []), ...(index.get(previousDayIso) ?? [])].find((entry) => entry.id === entryId);
  }

  // Every mousemove tick recomputes a brand-new object even when nothing about
  // the preview actually changed — skip the signal write in that case so a
  // still cursor doesn't keep re-rendering the row.
  private setPreviewSlot(next: PreviewSlot | null): void {
    const current = this.previewSlot$$();
    if (current === next) return;
    if (
      current &&
      next &&
      current.dayIso === next.dayIso &&
      current.leftPct === next.leftPct &&
      current.widthPct === next.widthPct
    ) {
      return;
    }
    this.previewSlot$$.set(next);
  }

  //                                                            ~~~ MOVE / RESIZE ~~~

  // The other entries as absolute ranges, computed once per gesture: every pointermove of a drag
  // checks its neighbours against these instead of re-parsing every entry ever loaded.
  private otherRanges(excludeId: number): Range[] {
    return this.timeEntriesService
      .entries$$()
      .filter((entry) => entry.id !== excludeId)
      .map((entry) => ({ start: toAbsoluteMinutes(entry.startAt), end: toAbsoluteMinutes(entry.endAt) }));
  }

  private setAdjustment(adjustment: Adjustment): void {
    const originStartDay = dayIsoToDayNumber(adjustment.entry.startAt.slice(0, 10));
    const originEndDay = dayIsoToDayNumber(adjustment.entry.endAt.slice(0, 10));
    const startDay = Math.floor(adjustment.startAbs / MINUTES_PER_DAY);
    const endDay = Math.floor(adjustment.endAbs / MINUTES_PER_DAY);
    this.activeDrag$$.set({
      adjustment,
      firstDayNumber: Math.min(originStartDay, startDay),
      lastDayNumber: Math.max(originEndDay, endDay),
    });
  }

  // A drag writes the adjustment at most once per frame: pointermove fires far more often than a
  // frame renders. A press released without moving opens the picker (edit) or does nothing.
  private trackAdjustment(
    entry: TimeEntry,
    nextAdjustment: (moveEvent: PointerEvent) => Adjustment,
    onClick: (upEvent: PointerEvent) => void,
  ): void {
    let moved = false;
    let pending: Adjustment | null = null;
    let rafScheduled = false;
    const flush = () => {
      rafScheduled = false;
      if (!pending) return;
      this.setAdjustment(pending);
      pending = null;
    };

    this.setAdjustment({ entry, startAbs: toAbsoluteMinutes(entry.startAt), endAbs: toAbsoluteMinutes(entry.endAt) });

    const onMove = (moveEvent: PointerEvent) => {
      moved = true;
      pending = nextAdjustment(moveEvent);
      if (!rafScheduled) {
        rafScheduled = true;
        requestAnimationFrame(flush);
      }
    };

    const onUp = (upEvent: PointerEvent) => {
      if (pending) flush();
      const adjustment = this.activeDrag$$()?.adjustment;
      this.activeDrag$$.set(null);
      if (!moved) {
        onClick(upEvent);
        return;
      }
      if (!adjustment) return;
      this.timeEntriesService.updateEntryTime(entry.id, {
        startAt: this.fromAbsoluteMinutes(adjustment.startAbs),
        endAt: this.fromAbsoluteMinutes(adjustment.endAbs),
      });
    };

    this.listenToDrag(onMove, onUp);
  }

  private startMove(event: PointerEvent, laneEl: HTMLElement, entry: TimeEntry): void {
    event.preventDefault();
    const laneRect = laneEl.getBoundingClientRect();
    const startClientX = event.clientX;
    const originDayNumber = dayIsoToDayNumber(entry.startAt.slice(0, 10));
    const originStartAbs = toAbsoluteMinutes(entry.startAt);
    const duration = toAbsoluteMinutes(entry.endAt) - originStartAbs;
    const others = this.otherRanges(entry.id);

    this.trackAdjustment(
      entry,
      (moveEvent) => {
        const dxMinutes = ((moveEvent.clientX - startClientX) / laneRect.width) * MINUTES_PER_DAY;
        let rowDeltaMinutes = 0;
        const hoverLaneEl = document
          .elementFromPoint(moveEvent.clientX, moveEvent.clientY)
          ?.closest<HTMLElement>('.lane');
        const hoverDayIso = hoverLaneEl?.dataset['dayIso'];
        if (hoverDayIso) {
          rowDeltaMinutes = (dayIsoToDayNumber(hoverDayIso) - originDayNumber) * MINUTES_PER_DAY;
        }
        const candidateStart = this.snapValue(originStartAbs + rowDeltaMinutes + dxMinutes);
        const start = this.constrainMoveStart(candidateStart, duration, others);
        return { entry, startAbs: start, endAbs: start + duration };
      },
      // A plain click (no drag) on the segment body opens the picker in edit mode.
      (upEvent) =>
        this.pickerState$$.set({ mode: PickerMode.Edit, entryId: entry.id, x: upEvent.clientX, y: upEvent.clientY }),
    );
  }

  private startResize(event: PointerEvent, laneEl: HTMLElement, entry: TimeEntry, side: HandleSide): void {
    event.preventDefault();
    const laneRect = laneEl.getBoundingClientRect();
    const startClientX = event.clientX;
    const originStartAbs = toAbsoluteMinutes(entry.startAt);
    const originEndAbs = toAbsoluteMinutes(entry.endAt);

    let lower = -Infinity;
    let upper = Infinity;
    for (const other of this.otherRanges(entry.id)) {
      if (other.end <= originStartAbs) lower = Math.max(lower, other.end);
      if (other.start >= originEndAbs) upper = Math.min(upper, other.start);
    }

    this.trackAdjustment(
      entry,
      (moveEvent) => {
        const dxMinutes = ((moveEvent.clientX - startClientX) / laneRect.width) * MINUTES_PER_DAY;
        if (side === HandleSide.Left) {
          const candidateStart = this.snapValue(originStartAbs + dxMinutes);
          const startAbs = Math.max(lower, Math.min(candidateStart, originEndAbs - MIN_DURATION_MINUTES));
          return { entry, startAbs, endAbs: originEndAbs };
        }
        const candidateEnd = this.snapValue(originEndAbs + dxMinutes);
        const endAbs = Math.min(upper, Math.max(candidateEnd, originStartAbs + MIN_DURATION_MINUTES));
        return { entry, startAbs: originStartAbs, endAbs };
      },
      () => undefined,
    );
  }

  // One drag gesture's pointer listeners live on document: removed on pointerup, or when the
  // board is destroyed mid-drag so they never write into a destroyed component.
  private listenToDrag(onMove: (event: PointerEvent) => void, onUp: (event: PointerEvent) => void): void {
    const drag = new AbortController();
    const stopOnDestroy = this.destroyRef.onDestroy(() => drag.abort());
    const finish = (event: PointerEvent): void => {
      drag.abort();
      stopOnDestroy();
      onUp(event);
    };
    document.addEventListener('pointermove', onMove, { signal: drag.signal });
    document.addEventListener('pointerup', finish, { signal: drag.signal });
  }

  private constrainMoveStart(candidateStart: number, duration: number, others: Range[]): number {
    let lower = -Infinity;
    let upper = Infinity;
    const center = candidateStart + duration / 2;

    for (const other of others) {
      const mid = (other.start + other.end) / 2;
      if (center < mid) {
        upper = Math.min(upper, other.start - duration);
      } else {
        lower = Math.max(lower, other.end);
      }
    }

    if (lower > upper) return candidateStart;
    return Math.max(lower, Math.min(candidateStart, upper));
  }

  //                                                            ~~~ CREATE ~~~

  // Press on a free spot: the hovered slot (up to an hour) is the base block and stays as it is.
  // Dragging past either of its edges stretches that edge to the cursor in snap steps, up to the
  // neighbouring entries; the block never gets smaller than the base. Release opens the picker,
  // and the block stays shown until the picker saves it as an entry or is closed.
  private onLanePointerDown(event: PointerEvent, laneEl: HTMLElement, dayIso: string): void {
    if (event.button !== 0) return;
    const laneRect = laneEl.getBoundingClientRect();
    const minuteAt = (clientX: number) => ((clientX - laneRect.left) / laneRect.width) * MINUTES_PER_DAY;
    const pressedMinute = minuteAt(event.clientX);
    const gap = this.findGap(dayIso, pressedMinute);
    const base = this.findGapSlot(dayIso, pressedMinute);
    if (!gap || !base) return;
    event.preventDefault();

    let range = base;
    this.isCreatingRange = true;
    this.setPreviewSlot(this.toPreviewSlot(dayIso, range));

    const onMove = (moveEvent: PointerEvent) => {
      const cursor = Math.max(gap.start, Math.min(this.snapValue(minuteAt(moveEvent.clientX)), gap.end));
      range = { start: Math.min(base.start, cursor), end: Math.max(base.end, cursor) };
      this.setPreviewSlot(this.toPreviewSlot(dayIso, range));
    };

    const onUp = (upEvent: PointerEvent) => {
      this.isCreatingRange = false;
      this.pickerState$$.set({
        mode: PickerMode.Create,
        dayIso,
        startMinute: range.start,
        endMinute: range.end,
        x: upEvent.clientX,
        y: upEvent.clientY,
      });
    };

    this.listenToDrag(onMove, onUp);
  }

  private toPreviewSlot(dayIso: string, range: Range): PreviewSlot {
    return {
      dayIso,
      leftPct: (range.start / MINUTES_PER_DAY) * 100,
      widthPct: ((range.end - range.start) / MINUTES_PER_DAY) * 100,
    };
  }

  // The new entry replaces the held preview in the same render.
  protected onPickerConfirm(selection: TimeEntrySelection): void {
    const picker = this.pickerState$$();
    this.pickerState$$.set(null);
    this.setPreviewSlot(null);
    if (!picker) return;

    if (picker.mode === PickerMode.Edit) {
      this.timeEntriesService.updateEntrySelection(picker.entryId, selection);
      return;
    }

    const dayAbsBase = dayIsoToDayNumber(picker.dayIso) * MINUTES_PER_DAY;
    this.timeEntriesService.createEntry({
      ...selection,
      startAt: this.fromAbsoluteMinutes(dayAbsBase + picker.startMinute),
      endAt: this.fromAbsoluteMinutes(dayAbsBase + picker.endMinute),
    });
  }

  protected closePicker(): void {
    this.pickerState$$.set(null);
    this.setPreviewSlot(null);
  }

  // Scoped to the day itself + the previous day (an entry can only overlap
  // today's [0, 1440) minute range if it started today or crossed into today
  // from yesterday — a later day's entries start at/after tomorrow's base and
  // can never reach back into today) — O(couple of entries) instead of every
  // entry ever loaded.
  // The free stretch of the day around rawMinute, in minutes of the day; null on an occupied spot.
  private findGap(dayIso: string, rawMinute: number): Range | null {
    const dayAbsBase = dayIsoToDayNumber(dayIso) * MINUTES_PER_DAY;
    const index = this.timeEntriesService.entriesByDay$$();
    const previousDayIso = dayNumberToDayIso(dayIsoToDayNumber(dayIso) - 1);
    const ranges = [...(index.get(dayIso) ?? []), ...(index.get(previousDayIso) ?? [])].map((entry) => ({
      start: toAbsoluteMinutes(entry.startAt),
      end: toAbsoluteMinutes(entry.endAt),
    }));

    const rawAbs = dayAbsBase + rawMinute;
    if (ranges.some((range) => rawAbs >= range.start && rawAbs < range.end)) return null;

    let gapStart = dayAbsBase;
    let gapEnd = dayAbsBase + MINUTES_PER_DAY;
    for (const range of ranges) {
      if (range.end <= rawAbs && range.end > gapStart) gapStart = range.end;
      if (range.start >= rawAbs && range.start < gapEnd) gapEnd = range.start;
    }
    return { start: gapStart - dayAbsBase, end: gapEnd - dayAbsBase };
  }

  // The default slot for a click: up to an hour, centered on the snapped click point, inside the gap.
  private findGapSlot(dayIso: string, rawMinute: number): Range | null {
    const gap = this.findGap(dayIso, rawMinute);
    if (!gap) return null;

    const duration = Math.min(DEFAULT_DURATION_MINUTES, gap.end - gap.start);
    if (duration < MIN_DURATION_MINUTES) return null;

    const snappedCenter = this.snapValue(rawMinute);
    const start = Math.max(gap.start, Math.min(snappedCenter - duration / 2, gap.end - duration));
    return { start, end: start + duration };
  }

  //                                                            ~~~ SCROLL ~~~

  // The first day with an entry; without entries, the last INITIAL_VISIBLE_DAYS days.
  private earliestEntryDayNumber(): number {
    let earliest: string | null = null;
    for (const dayIso of this.timeEntriesService.entriesByDay$$().keys()) {
      if (earliest === null || dayIso < earliest) earliest = dayIso;
    }
    const fallback = this.lastVisibleDayNumber$$() - INITIAL_VISIBLE_DAYS + 1;
    return earliest === null ? fallback : Math.min(fallback, dayIsoToDayNumber(earliest));
  }

  private scrollToBottomAfterRender(): void {
    this.hasScrolledToInitialBottom = true;
    afterNextRender(
      {
        write: () => {
          const scrollEl = this.timelineScrollElem()?.nativeElement;
          if (!scrollEl) {
            this.hasScrolledToInitialBottom = false;
            return;
          }
          scrollEl.scrollTop = scrollEl.scrollHeight;
          this.isInitialScrollReady$$.set(true);
        },
      },
      { injector: this.injector },
    );
  }

  //                                                            ~~~ TIME MATH ~~~

  private snapValue(absMinutes: number): number {
    const snap = this.snapMinutesInput();
    if (!snap) return Math.round(absMinutes);
    return Math.round(absMinutes / snap) * snap;
  }

  private fromAbsoluteMinutes(absMinutes: number): string {
    const dayNumber = Math.floor(absMinutes / MINUTES_PER_DAY);
    const minutesOfDay = Math.round(absMinutes - dayNumber * MINUTES_PER_DAY);
    const hours = Math.floor(minutesOfDay / 60);
    const minutes = minutesOfDay % 60;
    return `${dayNumberToDayIso(dayNumber)}T${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:00`;
  }
}
