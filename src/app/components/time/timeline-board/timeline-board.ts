import {
  Component,
  DestroyRef,
  ElementRef,
  Injector,
  afterNextRender,
  computed,
  effect,
  inject,
  input,
  signal,
  viewChild,
} from '@angular/core';
import { TimeCatalogueService } from '@app/services/time/time-catalogue.service';
import { TimeDisplayPrefsService } from '@app/services/time/time-display-prefs.service';
import { isConfirmedEntry, TimeEntriesService } from '@app/services/time/time-entries.service';
import { TimeActivity, TimeEntry, TimeEntrySelection, TimeVariant } from '@app/shared/time-types';
import { parseIsoParts } from '@app/shared/utils';
import { computeTooltipPosition } from '@ui-kit/components/v-tooltip/tooltip-position';
import { VTopLayerDirective } from '@ui-kit/directives/top-layer.directive';
import { ActivityPicker } from '@app/components/time/activity-picker/activity-picker';
import { SegmentLabel } from './segment-label/segment-label';

const MINUTES_PER_DAY = 1440;
const MIN_DURATION_MINUTES = 10;
const DEFAULT_DURATION_MINUTES = 60;
const INITIAL_VISIBLE_DAYS = 45;
const OLDER_DAYS_BATCH = 30;
const LOAD_OLDER_SCROLL_TOP_PX = 240;
// Must match .day-row's border-bottom (1px): rows sit edge to edge, with no gap between them.
const ROW_BORDER_PX = 1;
const VIRTUALIZATION_BUFFER_PX = 800;
const HOUR_TICKS = [0, 3, 6, 9, 12, 15, 18, 21, 24] as const;
const GRID_LINE_HOURS = Array.from({ length: 23 }, (_, i) => i + 1);
const SHORT_SEGMENT_MINUTES = 120;
const FALLBACK_SEGMENT_COLOR = '#868E96';

const PickerMode = {
  Create: 'create',
  Edit: 'edit',
} as const;

const HandleSide = {
  Left: 'left',
  Right: 'right',
} as const;

type HandleSide = (typeof HandleSide)[keyof typeof HandleSide];

interface SegmentGridLine {
  hour: number;
  leftPct: number;
  major: boolean;
}

interface Segment {
  entry: TimeEntry;
  startMinute: number;
  endMinute: number;
  isTrueStart: boolean;
  isTrueEnd: boolean;
  startClock: string;
  endClock: string;
  durationLabel: string;
  label: string;
  // Background variant name, or null: the segment then has no background band.
  backgroundLabel: string | null;
  // The band's color: the background variant's activity color.
  backgroundColor: string;
  color: string;
  gridLines: SegmentGridLine[];
}

interface ActiveAdjustment {
  entryId: number;
  entry: TimeEntry;
  startAbs: number;
  endAbs: number;
}

interface PreviewSlot {
  dayIso: string;
  leftPct: number;
  widthPct: number;
}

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

interface DayLabel {
  weekday: string;
  month: string;
  day: string;
  year: string;
}

interface HoveredSegment {
  text: string;
  triggerRect: DOMRect;
}

@Component({
  selector: 'timeline-board',
  templateUrl: './timeline-board.html',
  styleUrl: './timeline-board.scss',
  imports: [ActivityPicker, SegmentLabel, VTopLayerDirective],
})
export class TimelineBoard {
  public readonly snapMinutesInput = input<number>(15);

  private readonly timelineScrollElem = viewChild<ElementRef<HTMLDivElement>>('timelineScrollElem');
  private readonly tooltipPanelElem = viewChild<ElementRef<HTMLDivElement>>('tooltipPanelElem');

  protected readonly HandleSide = HandleSide;
  protected readonly hourTicks = HOUR_TICKS;
  protected readonly gridLineHours = GRID_LINE_HOURS;

  private readonly injector = inject(Injector);
  private readonly destroyRef = inject(DestroyRef);
  private readonly timeEntriesService = inject(TimeEntriesService);
  private readonly timeCatalogueService = inject(TimeCatalogueService);
  protected readonly timeDisplayPrefsService = inject(TimeDisplayPrefsService);

  // Single shared tooltip for the whole board instead of one v-tooltip component
  // per segment — hundreds of segments used to mean hundreds of components, each
  // with its own document:click listener and top-layer popover.
  protected readonly hoveredSegment$$ = signal<HoveredSegment | null>(null);
  protected readonly isTooltipBelow$$ = signal(false);
  protected readonly isTooltipPositioned$$ = signal(false);
  protected readonly tooltipTopPx$$ = signal(0);
  protected readonly tooltipLeftPx$$ = signal(0);

  protected readonly isLoaded$$ = computed(() => this.timeEntriesService.isLoaded$$());
  private readonly todayDayNumber = this.dayIsoToDayNumber(this.todayIso());
  // Renders one day beyond today so a late-evening entry (e.g. started 23:00) can be
  // dragged/resized past midnight into a visible "tomorrow" lane.
  private readonly lastVisibleDayNumber = this.todayDayNumber + 1;
  private readonly currentYear = new Date().getFullYear();
  protected readonly visibleStartDayNumber$$ = signal(this.lastVisibleDayNumber - INITIAL_VISIBLE_DAYS + 1);

  protected readonly days$$ = computed<string[]>(() => {
    const days: string[] = [];
    for (let dayNumber = this.visibleStartDayNumber$$(); dayNumber <= this.lastVisibleDayNumber; dayNumber++) {
      days.push(this.dayNumberToDayIso(dayNumber));
    }
    return days;
  });

  // Windowed rendering: only day-rows within the viewport (+ buffer) actually mount —
  // days$$() can grow into the hundreds as older days load, but the DOM must not.
  protected readonly scrollTop$$ = signal(0);
  private readonly scrollContainerHeightPx$$ = signal(600);
  // The scroll container exists only once entries are loaded, so both listeners attach when the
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
    const flushScroll = () => {
      rafScheduled = false;
      if (pendingScrollTop === null) return;
      const scrollTop = pendingScrollTop;
      pendingScrollTop = null;
      this.handleScrollTop(scrollEl, scrollTop);
    };

    const onScroll = () => {
      pendingScrollTop = scrollEl.scrollTop;
      if (!rafScheduled) {
        rafScheduled = true;
        requestAnimationFrame(flushScroll);
      }
    };

    scrollEl.addEventListener('scroll', onScroll, { passive: true });
    onCleanup(() => scrollEl.removeEventListener('scroll', onScroll));
  });

  private readonly rowHeightPx$$ = computed(() => this.timeDisplayPrefsService.rowHeightPx$$() + ROW_BORDER_PX);

  private readonly visibleRowRange$$ = computed(() => {
    const rowHeight = this.rowHeightPx$$();
    const total = this.days$$().length;
    const scrollTop = this.scrollTop$$();
    const viewport = this.scrollContainerHeightPx$$();
    const startIndex = Math.max(0, Math.floor((scrollTop - VIRTUALIZATION_BUFFER_PX) / rowHeight));
    const endIndex = Math.min(total, Math.ceil((scrollTop + viewport + VIRTUALIZATION_BUFFER_PX) / rowHeight));
    return { startIndex, endIndex };
  });

  protected readonly visibleDays$$ = computed(() => {
    const { startIndex, endIndex } = this.visibleRowRange$$();
    return this.days$$().slice(startIndex, endIndex);
  });

  protected readonly paddingTopPx$$ = computed(() => this.visibleRowRange$$().startIndex * this.rowHeightPx$$());

  protected readonly paddingBottomPx$$ = computed(() => {
    const { endIndex } = this.visibleRowRange$$();
    return (this.days$$().length - endIndex) * this.rowHeightPx$$();
  });

  protected readonly shouldShowYearColumn$$ = computed(() => {
    const startYear = new Date(this.visibleStartDayNumber$$() * 86_400_000).getFullYear();
    return startYear !== this.currentYear;
  });

  protected readonly activeAdjustment$$ = signal<ActiveAdjustment | null>(null);
  protected readonly previewSlot$$ = signal<PreviewSlot | null>(null);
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
  private isPrependingDays = false;
  private readonly initialBottomScrollEffect$$ = effect(() => {
    if (!this.isLoaded$$() || this.hasScrolledToInitialBottom) return;
    this.scrollToBottomAfterRender();
  });

  protected isWeekend(dayIso: string): boolean {
    const [year, month, day] = parseIsoParts(dayIso);
    const weekday = new Date(year, month - 1, day).getDay();
    return weekday === 0 || weekday === 6;
  }

  protected dayLabel(dayIso: string): DayLabel {
    const [year, month, day] = parseIsoParts(dayIso);
    const date = new Date(year, month - 1, day);
    return {
      weekday: date.toLocaleDateString('en-US', { weekday: 'short' }),
      month: date.toLocaleDateString('en-US', { month: 'short' }),
      day: String(day),
      year: String(year),
    };
  }

  protected hourLeftPct(hour: number): number {
    return (hour / 24) * 100;
  }

  protected isMajorGridHour(hour: number): boolean {
    return hour % 3 === 0;
  }

  // Base segments (label/color/gridLines precomputed) keyed by dayIso —
  // depends only on entries + catalogue, NOT on activeAdjustment$$/pickerState$$/
  // hoveredSegment$$. Those change often (every drag pointermove, every picker
  // open/close) and used to force a full label/color/gridline recompute across
  // every visible segment on each such change — this decouples the two.
  private readonly segmentsBaseByDay$$ = computed<Map<string, Segment[]>>(() => {
    const index = this.timeEntriesService.entriesByDay$$();
    const activityById = this.timeCatalogueService.activityById$$();
    const variantById = this.timeCatalogueService.variantById$$();
    const snapMinutes = this.snapMinutesInput();

    // A day contributes segments to itself and, for entries crossing midnight,
    // to the following day too — so the map must cover both for every loaded day.
    const relevantDays = new Set<string>();
    for (const dayIso of index.keys()) {
      relevantDays.add(dayIso);
      relevantDays.add(this.dayNumberToDayIso(this.dayIsoToDayNumber(dayIso) + 1));
    }

    const map = new Map<string, Segment[]>();
    for (const dayIso of relevantDays) {
      map.set(dayIso, this.buildDaySegmentsBase(dayIso, index, activityById, variantById, snapMinutes));
    }
    return map;
  });

  private buildDaySegmentsBase(
    dayIso: string,
    index: Map<string, TimeEntry[]>,
    activityById: Map<number, TimeActivity>,
    variantById: Map<number, TimeVariant>,
    snapMinutes: number,
  ): Segment[] {
    const segments: Segment[] = [];
    const ownEntries = index.get(dayIso) ?? [];
    const firstOwnStartMinute = Math.min(
      MINUTES_PER_DAY,
      ...ownEntries.map((entry) => this.minutesOfDay(entry.startAt)),
    );

    for (const entry of ownEntries) {
      const crossesMidnight = entry.endAt.slice(0, 10) !== dayIso;
      const startMinute = this.minutesOfDay(entry.startAt);
      const endMinute = crossesMidnight ? MINUTES_PER_DAY : this.minutesOfDay(entry.endAt);
      segments.push({
        entry,
        startMinute,
        endMinute,
        isTrueStart: true,
        isTrueEnd: !crossesMidnight,
        startClock: this.formatClock(entry.startAt),
        endClock: this.formatClock(entry.endAt),
        durationLabel: this.durationLabel(this.toAbsoluteMinutes(entry.startAt), this.toAbsoluteMinutes(entry.endAt)),
        ...this.describeEntry(entry, activityById, variantById),
        gridLines: this.buildGridLines(startMinute, endMinute),
      });
    }

    const previousDayIso = this.dayNumberToDayIso(this.dayIsoToDayNumber(dayIso) - 1);
    for (const entry of index.get(previousDayIso) ?? []) {
      if (entry.endAt.slice(0, 10) !== dayIso) continue;
      const endMinute = this.minutesOfDay(entry.endAt);
      // An entry ending exactly at midnight leaves a zero-length stub here, only there to be
      // dragged into this day — shown while the day's start has at least one snap step free.
      if (endMinute === 0 && firstOwnStartMinute < Math.max(snapMinutes, 1)) continue;
      segments.push({
        entry,
        startMinute: 0,
        endMinute,
        isTrueStart: false,
        isTrueEnd: true,
        startClock: this.formatClock(entry.startAt),
        endClock: this.formatClock(entry.endAt),
        durationLabel: this.durationLabel(this.toAbsoluteMinutes(entry.startAt), this.toAbsoluteMinutes(entry.endAt)),
        ...this.describeEntry(entry, activityById, variantById),
        gridLines: this.buildGridLines(0, endMinute),
      });
    }

    return segments.sort((a, b) => a.startMinute - b.startMinute);
  }

  // Hour grid lines that fall strictly inside a segment's own span, in
  // percentages local to the segment's box — lets the grid line render in
  // white on top of the segment while the shared full-lane lines underneath
  // stay their usual muted gray on the empty canvas.
  private buildGridLines(startMinute: number, endMinute: number): SegmentGridLine[] {
    const duration = endMinute - startMinute;
    return this.gridLineHours
      .filter((hour) => hour * 60 > startMinute && hour * 60 < endMinute)
      .map((hour) => ({
        hour,
        leftPct: ((hour * 60 - startMinute) / duration) * 100,
        major: this.isMajorGridHour(hour),
      }));
  }

  // Thin per-render assembly: base segments come straight out of the memoized
  // map above (O(1) lookup); only the one actively-dragged segment (if any) is
  // rebuilt fresh here, since its start/end genuinely change every pointermove.
  protected segmentsFor(dayIso: string): Segment[] {
    const base = this.segmentsBaseByDay$$().get(dayIso) ?? [];
    const adjustment = this.activeAdjustment$$();
    if (!adjustment) return base;

    const withoutDragged = base.filter((segment) => segment.entry.id !== adjustment.entryId);
    const dayAbsBase = this.dayIsoToDayNumber(dayIso) * MINUTES_PER_DAY;
    const segStart = Math.max(adjustment.startAbs, dayAbsBase);
    const segEnd = Math.min(adjustment.endAbs, dayAbsBase + MINUTES_PER_DAY);
    if (segStart >= segEnd) return withoutDragged;

    const overlay = this.buildAdjustmentSegment(adjustment, dayAbsBase, segStart, segEnd);
    return [...withoutDragged, overlay].sort((a, b) => a.startMinute - b.startMinute);
  }

  private buildAdjustmentSegment(
    adjustment: ActiveAdjustment,
    dayAbsBase: number,
    segStart: number,
    segEnd: number,
  ): Segment {
    const entry = adjustment.entry;
    const startMinute = segStart - dayAbsBase;
    const endMinute = segEnd - dayAbsBase;
    return {
      entry,
      startMinute,
      endMinute,
      isTrueStart: segStart === adjustment.startAbs,
      isTrueEnd: segEnd === adjustment.endAbs,
      startClock: this.clockFromAbsMinutes(adjustment.startAbs),
      endClock: this.clockFromAbsMinutes(adjustment.endAbs),
      durationLabel: this.durationLabel(adjustment.startAbs, adjustment.endAbs),
      ...this.describeEntry(
        entry,
        this.timeCatalogueService.activityById$$(),
        this.timeCatalogueService.variantById$$(),
      ),
      gridLines: this.buildGridLines(startMinute, endMinute),
    };
  }

  protected segmentStyle(segment: Segment): Record<string, string> {
    return {
      left: `${(segment.startMinute / MINUTES_PER_DAY) * 100}%`,
      width: `${((segment.endMinute - segment.startMinute) / MINUTES_PER_DAY) * 100}%`,
    };
  }

  protected isShortSegment(segment: Segment): boolean {
    return segment.endMinute - segment.startMinute < SHORT_SEGMENT_MINUTES;
  }

  // Label: the variant's name alone. Color: its activity's — the activity only groups and colors.
  // The background is a narrow band along the bottom, named and colored by its own activity.
  private describeEntry(
    entry: TimeEntry,
    activityById: Map<number, TimeActivity>,
    variantById: Map<number, TimeVariant>,
  ): Pick<Segment, 'label' | 'backgroundLabel' | 'backgroundColor' | 'color'> {
    const variant = variantById.get(entry.variantId);
    const activity = variant && activityById.get(variant.activityId);
    const background = entry.backgroundVariantId === null ? null : variantById.get(entry.backgroundVariantId);
    const backgroundActivity = background && activityById.get(background.activityId);
    return {
      label: variant?.name ?? '…',
      backgroundLabel: entry.backgroundVariantId === null ? null : (background?.name ?? '…'),
      backgroundColor: backgroundActivity?.color ?? FALLBACK_SEGMENT_COLOR,
      color: activity?.color ?? FALLBACK_SEGMENT_COLOR,
    };
  }

  // Tooltip text: everything about the entry — variant, background, duration, start–end —
  // however little of it the segment box itself shows.
  protected segmentTooltipText(segment: Segment): string {
    const arrowL = segment.isTrueStart ? '' : '◂ ';
    const arrowR = segment.isTrueEnd ? '' : ' ▸';
    const background = segment.backgroundLabel ? ` + ${segment.backgroundLabel}` : '';
    return `${arrowL}${segment.label}${background} · ${segment.durationLabel} · ${segment.startClock}–${segment.endClock}${arrowR}`;
  }

  // An entry whose create the server hasn't confirmed yet has no real id to address — it can't be
  // moved, resized, edited or deleted until it has one.
  protected onSegmentPointerDown(event: PointerEvent, entry: TimeEntry): void {
    this.closeTooltip();
    const target = event.target as HTMLElement;
    if (target.closest('.handle') || target.closest('.seg-delete')) return;
    if (!isConfirmedEntry(entry)) return;
    this.startMove(event, entry);
  }

  protected onHandlePointerDown(event: PointerEvent, entry: TimeEntry, side: HandleSide): void {
    event.stopPropagation();
    this.closeTooltip();
    if (!isConfirmedEntry(entry)) return;
    this.startResize(event, entry, side);
  }

  protected deleteEntry(entry: TimeEntry): void {
    this.closeTooltip();
    this.timeEntriesService.deleteEntry(entry.id);
  }

  protected onSegmentMouseEnter(event: MouseEvent, segment: Segment): void {
    this.hoveredSegment$$.set({
      text: this.segmentTooltipText(segment),
      triggerRect: (event.currentTarget as HTMLElement).getBoundingClientRect(),
    });
    this.isTooltipPositioned$$.set(false);
    setTimeout(() => this.updateTooltipPosition(), 0);
  }

  protected closeTooltip(): void {
    this.hoveredSegment$$.set(null);
    this.isTooltipPositioned$$.set(false);
  }

  private updateTooltipPosition(): void {
    const hovered = this.hoveredSegment$$();
    const panel = this.tooltipPanelElem()?.nativeElement;
    if (!hovered || !panel) return;

    const position = computeTooltipPosition(hovered.triggerRect, panel.getBoundingClientRect());
    this.isTooltipBelow$$.set(position.placement === 'bottom');
    this.tooltipTopPx$$.set(position.top);
    this.tooltipLeftPx$$.set(position.left);
    this.isTooltipPositioned$$.set(true);
  }

  private handleScrollTop(scrollEl: HTMLDivElement, scrollTop: number): void {
    this.scrollTop$$.set(scrollTop);
    if (scrollTop > LOAD_OLDER_SCROLL_TOP_PX || this.isPrependingDays) return;
    this.prependOlderDays(scrollEl);
  }

  private startMove(event: PointerEvent, entry: TimeEntry): void {
    event.preventDefault();
    const laneEl = (event.currentTarget as HTMLElement).closest('.lane') as HTMLElement;
    const laneRect = laneEl.getBoundingClientRect();
    const startClientX = event.clientX;
    const originDayNumber = this.dayIsoToDayNumber(entry.startAt.slice(0, 10));
    const originStartAbs = this.toAbsoluteMinutes(entry.startAt);
    const originEndAbs = this.toAbsoluteMinutes(entry.endAt);
    const duration = originEndAbs - originStartAbs;
    let moved = false;

    this.activeAdjustment$$.set({
      entryId: entry.id,
      entry,
      startAbs: originStartAbs,
      endAbs: originEndAbs,
    });

    // pointermove fires far more often than a frame renders — coalescing to
    // rAF means a drag writes the signal (and re-renders) at most once per frame.
    let pendingAdjustment: ActiveAdjustment | null = null;
    let rafScheduled = false;
    const flushAdjustment = () => {
      rafScheduled = false;
      if (!pendingAdjustment) return;
      const next = pendingAdjustment;
      pendingAdjustment = null;
      this.activeAdjustment$$.set(next);
    };

    const onMove = (moveEvent: PointerEvent) => {
      moved = true;
      const dxMinutes = ((moveEvent.clientX - startClientX) / laneRect.width) * MINUTES_PER_DAY;

      let rowDeltaMinutes = 0;
      const hoverLaneEl = (
        document.elementFromPoint(moveEvent.clientX, moveEvent.clientY) as HTMLElement | null
      )?.closest('.lane') as HTMLElement | null;
      if (hoverLaneEl?.dataset['dayIso']) {
        const hoverDayNumber = this.dayIsoToDayNumber(hoverLaneEl.dataset['dayIso']);
        rowDeltaMinutes = (hoverDayNumber - originDayNumber) * MINUTES_PER_DAY;
      }

      const candidateStart = this.snapValue(originStartAbs + rowDeltaMinutes + dxMinutes);
      const constrainedStart = this.constrainMoveStart(candidateStart, duration, entry.id);
      pendingAdjustment = {
        entryId: entry.id,
        entry,
        startAbs: constrainedStart,
        endAbs: constrainedStart + duration,
      };
      if (!rafScheduled) {
        rafScheduled = true;
        requestAnimationFrame(flushAdjustment);
      }
    };

    const onUp = (upEvent: PointerEvent) => {
      if (pendingAdjustment) {
        this.activeAdjustment$$.set(pendingAdjustment);
        pendingAdjustment = null;
      }
      const adjustment = this.activeAdjustment$$();
      this.activeAdjustment$$.set(null);
      if (!moved) {
        // A plain click (no drag) on the segment body opens the picker in
        // edit mode — matches the plan's "on edit selection open the same
        // picker" without introducing a separate click handler that would
        // race with the drag's pointerdown.
        this.pickerState$$.set({ mode: PickerMode.Edit, entryId: entry.id, x: upEvent.clientX, y: upEvent.clientY });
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

  private startResize(event: PointerEvent, entry: TimeEntry, side: HandleSide): void {
    event.preventDefault();
    const laneEl = (event.currentTarget as HTMLElement).closest('.lane') as HTMLElement;
    const laneRect = laneEl.getBoundingClientRect();
    const startClientX = event.clientX;
    const originStartAbs = this.toAbsoluteMinutes(entry.startAt);
    const originEndAbs = this.toAbsoluteMinutes(entry.endAt);
    let moved = false;

    let lower = -Infinity;
    let upper = Infinity;
    for (const other of this.timeEntriesService.entries$$()) {
      if (other.id === entry.id) continue;
      const otherStart = this.toAbsoluteMinutes(other.startAt);
      const otherEnd = this.toAbsoluteMinutes(other.endAt);
      if (otherEnd <= originStartAbs) lower = Math.max(lower, otherEnd);
      if (otherStart >= originEndAbs) upper = Math.min(upper, otherStart);
    }

    this.activeAdjustment$$.set({
      entryId: entry.id,
      entry,
      startAbs: originStartAbs,
      endAbs: originEndAbs,
    });

    let pendingAdjustment: ActiveAdjustment | null = null;
    let rafScheduled = false;
    const flushAdjustment = () => {
      rafScheduled = false;
      if (!pendingAdjustment) return;
      const next = pendingAdjustment;
      pendingAdjustment = null;
      this.activeAdjustment$$.set(next);
    };

    const onMove = (moveEvent: PointerEvent) => {
      moved = true;
      const dxMinutes = ((moveEvent.clientX - startClientX) / laneRect.width) * MINUTES_PER_DAY;
      if (side === HandleSide.Left) {
        const candidateStart = this.snapValue(originStartAbs + dxMinutes);
        const newStart = Math.max(lower, Math.min(candidateStart, originEndAbs - MIN_DURATION_MINUTES));
        pendingAdjustment = {
          entryId: entry.id,
          entry,
          startAbs: newStart,
          endAbs: originEndAbs,
        };
      } else {
        const candidateEnd = this.snapValue(originEndAbs + dxMinutes);
        const newEnd = Math.min(upper, Math.max(candidateEnd, originStartAbs + MIN_DURATION_MINUTES));
        pendingAdjustment = {
          entryId: entry.id,
          entry,
          startAbs: originStartAbs,
          endAbs: newEnd,
        };
      }
      if (!rafScheduled) {
        rafScheduled = true;
        requestAnimationFrame(flushAdjustment);
      }
    };

    const onUp = () => {
      if (pendingAdjustment) {
        this.activeAdjustment$$.set(pendingAdjustment);
        pendingAdjustment = null;
      }
      const adjustment = this.activeAdjustment$$();
      this.activeAdjustment$$.set(null);
      if (!moved || !adjustment) return;
      this.timeEntriesService.updateEntryTime(entry.id, {
        startAt: this.fromAbsoluteMinutes(adjustment.startAbs),
        endAt: this.fromAbsoluteMinutes(adjustment.endAbs),
      });
    };

    this.listenToDrag(onMove, onUp);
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

  protected onLaneMouseMove(event: MouseEvent, dayIso: string): void {
    if (this.isCreatingRange || this.pickerState$$()) return;
    if (this.activeAdjustment$$()) {
      this.setPreviewSlot(null);
      return;
    }
    const laneRect = (event.currentTarget as HTMLElement).getBoundingClientRect();
    const rawMinute = ((event.clientX - laneRect.left) / laneRect.width) * MINUTES_PER_DAY;
    const slot = this.findGapSlot(dayIso, rawMinute);
    this.setPreviewSlot(slot && this.toPreviewSlot(dayIso, slot));
  }

  protected onLaneMouseLeave(): void {
    if (this.isCreatingRange || this.pickerState$$()) return;
    this.setPreviewSlot(null);
  }

  // Every mousemove tick recomputes a brand-new object even when nothing about
  // the preview actually changed — skip the signal write in that case so a
  // still cursor doesn't keep re-marking the component dirty.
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

  // Press on a free spot: the hovered slot (up to an hour) is the base block and stays as it is.
  // Dragging past either of its edges stretches that edge to the cursor in snap steps, up to the
  // neighbouring entries; the block never gets smaller than the base. Release opens the picker,
  // and the block stays shown until the picker saves it as an entry or is closed.
  protected onLanePointerDown(event: PointerEvent, dayIso: string): void {
    if (event.button !== 0 || (event.target as HTMLElement).closest('.seg')) return;
    const laneRect = (event.currentTarget as HTMLElement).getBoundingClientRect();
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

  private toPreviewSlot(dayIso: string, range: { start: number; end: number }): PreviewSlot {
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

    const dayAbsBase = this.dayIsoToDayNumber(picker.dayIso) * MINUTES_PER_DAY;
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
  private findGap(dayIso: string, rawMinute: number): { start: number; end: number } | null {
    const dayAbsBase = this.dayIsoToDayNumber(dayIso) * MINUTES_PER_DAY;
    const index = this.timeEntriesService.entriesByDay$$();
    const previousDayIso = this.dayNumberToDayIso(this.dayIsoToDayNumber(dayIso) - 1);
    const ranges = [...(index.get(dayIso) ?? []), ...(index.get(previousDayIso) ?? [])].map((entry) => ({
      start: this.toAbsoluteMinutes(entry.startAt),
      end: this.toAbsoluteMinutes(entry.endAt),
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
  private findGapSlot(dayIso: string, rawMinute: number): { start: number; end: number } | null {
    const gap = this.findGap(dayIso, rawMinute);
    if (!gap) return null;

    const duration = Math.min(DEFAULT_DURATION_MINUTES, gap.end - gap.start);
    if (duration < MIN_DURATION_MINUTES) return null;

    const snappedCenter = this.snapValue(rawMinute);
    const start = Math.max(gap.start, Math.min(snappedCenter - duration / 2, gap.end - duration));
    return { start, end: start + duration };
  }

  private constrainMoveStart(candidateStart: number, duration: number, excludeId: number): number {
    let lower = -Infinity;
    let upper = Infinity;
    const center = candidateStart + duration / 2;

    for (const entry of this.timeEntriesService.entries$$()) {
      if (entry.id === excludeId) continue;
      const start = this.toAbsoluteMinutes(entry.startAt);
      const end = this.toAbsoluteMinutes(entry.endAt);
      const mid = (start + end) / 2;
      if (center < mid) {
        upper = Math.min(upper, start - duration);
      } else {
        lower = Math.max(lower, end);
      }
    }

    if (lower > upper) return candidateStart;
    return Math.max(lower, Math.min(candidateStart, upper));
  }

  // Rows have a fixed, known height (rowHeightPx$$) — so the scroll compensation
  // for 30 newly-prepended days is computed analytically, not by measuring
  // scrollHeight after a render. That lets scrollTop$$ (which drives the
  // virtualization window) update in the SAME synchronous tick as
  // visibleStartDayNumber$$, so the very first re-render already has a
  // consistent (new day count, new scrollTop) pair — no intermediate frame
  // where the window is computed against a stale scrollTop, which used to
  // show a flash of the wrong/blank rows and a visible jump until the native
  // scroll event eventually caught the signal up.
  private prependOlderDays(scrollEl: HTMLDivElement): void {
    this.isPrependingDays = true;
    const anchoredScrollTop = this.scrollTop$$() + OLDER_DAYS_BATCH * this.rowHeightPx$$();

    this.visibleStartDayNumber$$.update((dayNumber) => dayNumber - OLDER_DAYS_BATCH);
    this.scrollTop$$.set(anchoredScrollTop);

    afterNextRender(
      {
        write: () => {
          scrollEl.scrollTop = anchoredScrollTop;
          this.isPrependingDays = false;
        },
      },
      { injector: this.injector },
    );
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

  private snapValue(absMinutes: number): number {
    const snap = this.snapMinutesInput();
    if (!snap) return Math.round(absMinutes);
    return Math.round(absMinutes / snap) * snap;
  }

  private minutesOfDay(iso: string): number {
    return Number(iso.slice(11, 13)) * 60 + Number(iso.slice(14, 16));
  }

  private toAbsoluteMinutes(iso: string): number {
    return this.dayIsoToDayNumber(iso.slice(0, 10)) * MINUTES_PER_DAY + this.minutesOfDay(iso);
  }

  private fromAbsoluteMinutes(absMinutes: number): string {
    const dayNumber = Math.floor(absMinutes / MINUTES_PER_DAY);
    const minutesOfDay = Math.round(absMinutes - dayNumber * MINUTES_PER_DAY);
    const hours = Math.floor(minutesOfDay / 60);
    const minutes = minutesOfDay % 60;
    return `${this.dayNumberToDayIso(dayNumber)}T${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:00`;
  }

  private formatClock(iso: string): string {
    return iso.slice(11, 16);
  }

  private clockFromAbsMinutes(absMinutes: number): string {
    const minutesOfDay = ((Math.round(absMinutes) % MINUTES_PER_DAY) + MINUTES_PER_DAY) % MINUTES_PER_DAY;
    const hours = Math.floor(minutesOfDay / 60);
    const minutes = minutesOfDay % 60;
    return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
  }

  private durationLabel(startAbs: number, endAbs: number): string {
    const totalMinutes = Math.round(endAbs - startAbs);
    const hours = Math.floor(totalMinutes / 60);
    const minutes = totalMinutes % 60;
    if (hours === 0) return `${minutes}m`;
    if (minutes === 0) return `${hours}h`;
    return `${hours}h ${minutes}m`;
  }

  private dayIsoToDayNumber(dayIso: string): number {
    const [year, month, day] = parseIsoParts(dayIso);
    return Math.round(new Date(year, month - 1, day).getTime() / 86_400_000);
  }

  private dayNumberToDayIso(dayNumber: number): string {
    const date = new Date(dayNumber * 86_400_000);
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
  }

  private todayIso(): string {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  }
}
