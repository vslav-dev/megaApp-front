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
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { merge } from 'rxjs';
import { I18nService } from '@app/services/i18n.service';
import { KeyboardService } from '@app/services/keyboard.service';
import { TimeCatalogueService } from '@app/services/time/time-catalogue.service';
import { DEFAULT_SNAP_MINUTES, TimeDisplayPrefsService } from '@app/services/time/time-display-prefs.service';
import { isConfirmedEntry, TimeEntriesService } from '@app/services/time/time-entries.service';
import { localNow } from '@app/shared/local-now';
import { TimeEntry, TimeEntryCreateInput, TimeEntrySelection } from '@app/shared/time-types';
import { dateToIsoNoTimeNoTZ } from '@app/shared/utils';
import { ActivityPicker, PickerAnchor } from '@app/components/time/activity-picker/activity-picker';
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
import { rowWindow, sameRowRange } from './row-window';
import {
  cursorAt,
  cursorAtPointer,
  DEFAULT_DURATION_MINUTES,
  entryAt,
  gapAround,
  jumpCursor,
  jumpDayNumber,
  midpoint,
  MIN_DURATION_MINUTES,
  moveRange,
  overlapsAny,
  pasteRange,
  Range,
  resizeEnd,
  slotInGap,
  stepCursor,
  stepOnGrid,
} from './keyboard-cursor';

const INITIAL_VISIBLE_DAYS = 45;
// A pause this long ends a scroll gesture: its speed no longer stretches the rows ahead.
const SCROLL_IDLE_MS = 150;
// Must match the width of the handle pseudo-elements in timeline-row.scss.
const HANDLE_WIDTH_PX = 8;
// Every hour gets a mark on the ruler; every third one is major: a big label with AM/PM and a darker line.
const RULER_HOURS = Array.from({ length: 25 }, (_, i) => i);
const GRID_LINE_HOURS = RULER_HOURS.slice(1, -1);
const isMajorHour = (hour: number): boolean => hour % 3 === 0;

const PickerMode = {
  Create: 'create',
  Edit: 'edit',
} as const;

const HandleSide = {
  Left: 'left',
  Right: 'right',
} as const;

type HandleSide = (typeof HandleSide)[keyof typeof HandleSide];

const KeyCode = {
  ArrowUp: 'ArrowUp',
  ArrowDown: 'ArrowDown',
  ArrowLeft: 'ArrowLeft',
  ArrowRight: 'ArrowRight',
  Enter: 'Enter',
  Escape: 'Escape',
  Delete: 'Delete',
  // The Mac's delete key.
  Backspace: 'Backspace',
  KeyZ: 'KeyZ',
  KeyC: 'KeyC',
  KeyV: 'KeyV',
} as const;

const ARROWS = [KeyCode.ArrowUp, KeyCode.ArrowDown, KeyCode.ArrowLeft, KeyCode.ArrowRight];
const MODIFIER_KEYS = new Set(['Shift', 'Meta', 'Control']);

type PickerState =
  | {
      mode: typeof PickerMode.Create;
      dayIso: string;
      startMinute: number;
      endMinute: number;
      anchor: PickerAnchor;
    }
  | { mode: typeof PickerMode.Edit; entryId: number; anchor: PickerAnchor };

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

// One entry of a day, clipped to that day.
interface EntryRange extends Range {
  entryId: number;
}

// The keyboard's place on the board: a free slot or an entry, in minutes of the day. Up and down
// keep to the anchor minute, so passing a long entry doesn't drift the cursor sideways.
interface KeyboardCursor {
  dayIso: string;
  range: Range;
  anchorMinute: number;
}

// What Cmd/Ctrl+C took from an entry, for Cmd/Ctrl+V onto a free slot.
interface CopiedEntry extends TimeEntrySelection {
  durationMinutes: number;
}

@Component({
  selector: 'timeline-board',
  templateUrl: './timeline-board.html',
  styleUrl: './timeline-board.scss',
  host: {
    '(document:keyup)': 'onKeyUp($event)',
    '(window:blur)': 'commitKeyboardGesture()',
  },
  imports: [ActivityPicker, TimelineRow],
})
export class TimelineBoard {
  public readonly snapMinutesInput = input<number>(DEFAULT_SNAP_MINUTES);

  private readonly timelineScrollElem = viewChild<ElementRef<HTMLDivElement>>('timelineScrollElem');
  private readonly laneMeasureElem = viewChild<ElementRef<HTMLDivElement>>('laneMeasureElem');

  protected readonly gridLineHours = GRID_LINE_HOURS;

  private readonly injector = inject(Injector);
  private readonly i18nService = inject(I18nService);

  protected readonly hourTicks$$ = computed(() =>
    RULER_HOURS.map((hour) => {
      const isMajor = isMajorHour(hour);
      const label = isMajor ? this.i18nService.formatHour(hour) : this.i18nService.formatHourNumber(hour);
      return { hour, label, isMajor };
    }),
  );
  private readonly destroyRef = inject(DestroyRef);
  private readonly timeEntriesService = inject(TimeEntriesService);
  private readonly timeCatalogueService = inject(TimeCatalogueService);
  protected readonly timeDisplayPrefsService = inject(TimeDisplayPrefsService);

  protected readonly isLoaded$$ = computed(() => this.timeEntriesService.isLoaded$$());
  private readonly now$$ = localNow();
  // The red "now" line across the board and its time in the ruler, moving every minute.
  protected readonly nowMark$$ = computed(() => {
    const now = this.now$$();
    const minute = now.getHours() * 60 + now.getMinutes();
    return { leftPct: (minute / MINUTES_PER_DAY) * 100, label: this.i18nService.formatTime(now) };
  });
  // Switches at local midnight (not at the 4 AM day boundary the rest of the app uses: the board's
  // rows are calendar days): the new day's row lights up and tomorrow's row appears. A string, so
  // the minute ticks between don't reach the rows.
  protected readonly todayIso$$ = computed(() => dateToIsoNoTimeNoTZ(this.now$$()));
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

  // Rows sit edge to edge, their bottom border inside the height (border-box): the math of the
  // virtualization and of the keyboard cursor's place both rest on this.
  private readonly rowHeightPx$$ = this.timeDisplayPrefsService.rowHeightPx$$;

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

  // Keyboard mode starts from the mouse's selection, or today's last hour if there is none.
  // A real mouse move or Escape takes it away. While it is there, it
  // replaces the mouse's preview and hides the mouse pointer.
  private readonly keyboardCursor$$ = signal<KeyboardCursor | null>(null);
  protected readonly isKeyboardMode$$ = computed(() => this.keyboardCursor$$() !== null);
  // A move or resize of an entry by the keys, shown live; saved once its modifier keys go up.
  private readonly keyboardGesture$$ = signal<Adjustment | null>(null);
  // The entry the cursor stands on. Found by position, not by id: a new entry's id changes when
  // the server confirms it, and the cursor must stay on it.
  private readonly keyboardEntry$$ = computed((): EntryRange | null => {
    const cursor = this.keyboardCursor$$();
    return cursor ? (entryAt(this.dayRanges(cursor.dayIso), midpoint(cursor.range)) ?? null) : null;
  });
  // The keyboard cursor is the same dashed frame on a free slot and on an entry.
  private readonly shownPreview$$ = computed((): PreviewSlot | null => {
    const cursor = this.keyboardCursor$$();
    if (!cursor) return this.previewSlot$$();
    // Mid-gesture the cursor holds the changed entry, not yet in the data.
    if (this.keyboardGesture$$()) return this.toPreviewSlot(cursor.dayIso, cursor.range, true);
    const entry = this.keyboardEntry$$();
    return this.toPreviewSlot(cursor.dayIso, entry ?? cursor.range, entry !== null);
  });
  // Where the mouse is over the board, null once it has left: scrolling under a still pointer can
  // fire mousemove without a move, and the keyboard cursor starts under it.
  private lastPointer: { clientX: number; clientY: number } | null = null;

  // The last deleted entry, for one undo.
  private lastDeleted: TimeEntryCreateInput | null = null;
  private copiedEntry: CopiedEntry | null = null;

  private readonly keyboardService = inject(KeyboardService);
  // Arrows move the cursor; Option+arrows jump to the edge of a free or occupied stretch.
  // Shift+←/→ resize the slot or entry under it by its end; Cmd+Shift (or
  // Ctrl+Shift) + arrows move the entry; Cmd/Ctrl+C copies the entry, Cmd/Ctrl+V pastes it onto a
  // free slot. The picker, while open, handles the keys itself.
  private readonly keyboardSubscription = merge(
    ...ARROWS.flatMap((code) => [
      this.keyboardService.shortcut$({ code, allowRepeat: true, when: () => this.isKeyboardFree() }),
      this.keyboardService.shortcut$({ code, altKey: true, allowRepeat: true, when: () => this.isKeyboardFree() }),
      this.keyboardService.shortcut$({ code, shiftKey: true, metaKey: true, allowRepeat: true, when: () => this.hasCursor() }),
      this.keyboardService.shortcut$({ code, shiftKey: true, ctrlKey: true, allowRepeat: true, when: () => this.hasCursor() }),
    ]),
    ...[KeyCode.ArrowLeft, KeyCode.ArrowRight].map((code) =>
      this.keyboardService.shortcut$({ code, shiftKey: true, allowRepeat: true, when: () => this.hasCursor() }),
    ),
    this.keyboardService.shortcut$({
      code: KeyCode.Enter,
      when: () => this.isKeyboardFree() && (this.keyboardCursor$$() !== null || this.cursorUnderPointer() !== null),
    }),
    ...[KeyCode.Escape, KeyCode.Delete, KeyCode.Backspace].map((code) =>
      this.keyboardService.shortcut$({ code, when: () => this.hasCursor() }),
    ),
    ...[{ metaKey: true }, { ctrlKey: true }].flatMap((modifier) => [
      this.keyboardService.shortcut$({
        code: KeyCode.KeyZ,
        ...modifier,
        when: () => this.isKeyboardFree() && this.lastDeleted !== null,
      }),
      this.keyboardService.shortcut$({
        code: KeyCode.KeyC,
        ...modifier,
        when: () => this.hasCursor() && this.keyboardEntry$$() !== null,
      }),
      this.keyboardService.shortcut$({
        code: KeyCode.KeyV,
        ...modifier,
        when: () => this.hasCursor() && this.keyboardEntry$$() === null && this.copiedEntry !== null,
      }),
    ]),
  )
    .pipe(takeUntilDestroyed())
    .subscribe((event) => this.onKey(event));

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
    return isMajorHour(hour);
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
    const preview = this.shownPreview$$();
    return preview?.dayIso === dayIso ? preview : null;
  }

  // The delete button belongs to the mouse: none in keyboard mode.
  protected hoveredEntryIdFor(dayIso: string): number | null {
    const hovered = this.hoveredSegment$$();
    const isShown = hovered?.dayIso === dayIso && !this.activeDrag$$() && !this.isKeyboardMode$$();
    return isShown ? hovered.entryId : null;
  }

  //                                                            ~~~ POINTER EVENTS ~~~

  private onPointerDown(event: PointerEvent): void {
    this.exitKeyboardMode();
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
    if (entry) this.deleteEntry(entry);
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
    const hasMoved = event.clientX !== this.lastPointer?.clientX || event.clientY !== this.lastPointer.clientY;
    this.lastPointer = { clientX: event.clientX, clientY: event.clientY };
    if (!hasMoved || this.isCreatingRange || this.pickerState$$()) return;
    this.exitKeyboardMode();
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
    this.lastPointer = null;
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
    onClick: () => void,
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

    const onUp = () => {
      if (pending) flush();
      const adjustment = this.activeDrag$$()?.adjustment;
      this.activeDrag$$.set(null);
      if (!moved) {
        onClick();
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
      () => this.openEditPicker(laneEl.dataset['dayIso'] ?? '', entry.id),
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

    const onUp = () => {
      this.isCreatingRange = false;
      this.openCreatePicker(dayIso, range);
    };

    this.listenToDrag(onMove, onUp);
  }

  private toPreviewSlot(dayIso: string, range: Range, isOnEntry = false): PreviewSlot {
    return {
      dayIso,
      leftPct: (range.start / MINUTES_PER_DAY) * 100,
      widthPct: ((range.end - range.start) / MINUTES_PER_DAY) * 100,
      isOnEntry,
    };
  }

  //                                                            ~~~ PICKER ~~~
  // The picker drops from the block it is for, by mouse or by keyboard alike.

  private openCreatePicker(dayIso: string, range: Range): void {
    this.pickerState$$.set({
      mode: PickerMode.Create,
      dayIso,
      startMinute: range.start,
      endMinute: range.end,
      anchor: this.blockAnchor(dayIso, range),
    });
  }

  // An entry whose create the server hasn't confirmed yet has no real id to edit by.
  private openEditPicker(dayIso: string, entryId: number): void {
    const entry = this.findEntry(dayIso, entryId);
    const range = this.dayRanges(dayIso).find((candidate) => candidate.entryId === entryId);
    if (!entry || !isConfirmedEntry(entry) || !range) return;
    this.pickerState$$.set({ mode: PickerMode.Edit, entryId, anchor: this.blockAnchor(dayIso, range) });
  }

  // The block's box on screen, worked out from the layout: the row need not be rendered yet.
  private blockAnchor(dayIso: string, range: Range): PickerAnchor {
    const scrollEl = this.timelineScrollElem()?.nativeElement;
    const laneRect = this.laneMeasureElem()?.nativeElement.getBoundingClientRect();
    if (!scrollEl || !laneRect) return { left: 0, right: 0, top: 0, bottom: 0 };
    const rowHeight = this.rowHeightPx$$();
    const rowTop = (dayIsoToDayNumber(dayIso) - this.firstDayNumber$$()) * rowHeight;
    const top = scrollEl.getBoundingClientRect().top + scrollEl.clientTop + rowTop - scrollEl.scrollTop;
    return {
      left: laneRect.left + (range.start / MINUTES_PER_DAY) * laneRect.width,
      right: laneRect.left + (range.end / MINUTES_PER_DAY) * laneRect.width,
      top,
      bottom: top + rowHeight,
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
    const ranges = this.dayRanges(dayIso);
    return entryAt(ranges, rawMinute) ? null : gapAround(ranges, rawMinute);
  }

  // The entries shown in a day's row, clipped to the day.
  private dayRanges(dayIso: string): EntryRange[] {
    const dayAbsBase = dayIsoToDayNumber(dayIso) * MINUTES_PER_DAY;
    const index = this.timeEntriesService.entriesByDay$$();
    const previousDayIso = dayNumberToDayIso(dayIsoToDayNumber(dayIso) - 1);
    return [...(index.get(dayIso) ?? []), ...(index.get(previousDayIso) ?? [])]
      .map((entry) => ({
        entryId: entry.id,
        start: Math.max(0, toAbsoluteMinutes(entry.startAt) - dayAbsBase),
        end: Math.min(MINUTES_PER_DAY, toAbsoluteMinutes(entry.endAt) - dayAbsBase),
      }))
      .filter((range) => range.end > range.start);
  }

  // The default slot for a click: up to an hour, centered on the snapped click point, inside the gap.
  private findGapSlot(dayIso: string, rawMinute: number): Range | null {
    const gap = this.findGap(dayIso, rawMinute);
    return gap ? slotInGap(gap, this.snapValue(rawMinute)) : null;
  }

  //                                                            ~~~ KEYBOARD ~~~

  // Free of the mouse's gestures and of the picker; the keys' own gesture doesn't count.
  private isKeyboardFree(): boolean {
    const isMouseDragging = this.activeDrag$$() !== null && this.keyboardGesture$$() === null;
    return this.isLoaded$$() && !this.pickerState$$() && !isMouseDragging && !this.isCreatingRange;
  }

  private hasCursor(): boolean {
    return this.isKeyboardFree() && this.keyboardCursor$$() !== null;
  }

  private onKey(event: KeyboardEvent): void {
    const { code } = event;
    if (code === KeyCode.Escape) {
      this.keyboardGesture$$.set(null);
      this.activeDrag$$.set(null);
      this.keyboardCursor$$.set(null);
      return;
    }
    if (code === KeyCode.KeyZ) {
      this.restoreLastDeleted();
      return;
    }
    const isMove = event.shiftKey && (event.metaKey || event.ctrlKey);
    if (!isMove && !event.shiftKey) this.commitKeyboardGesture();

    let cursor = this.keyboardCursor$$();
    if (!cursor) {
      cursor = this.cursorUnderPointer();
      if (!cursor) {
        if (code !== KeyCode.Enter) this.placeCursorOnLastHour();
        return;
      }
      this.setCursor(cursor);
    }
    if (code === KeyCode.KeyC) {
      this.copyAtCursor(cursor);
      return;
    }
    if (code === KeyCode.KeyV) {
      this.pasteAtCursor(cursor);
      return;
    }
    const direction = code === KeyCode.ArrowLeft || code === KeyCode.ArrowUp ? -1 : 1;
    const isAlongDay = code === KeyCode.ArrowLeft || code === KeyCode.ArrowRight;
    if (isMove) {
      this.moveEntryAtCursor(direction, isAlongDay);
    } else if (event.shiftKey) {
      this.resizeAtCursor(cursor, direction);
    } else if (code === KeyCode.Enter) {
      this.openPickerAtCursor(cursor);
    } else if (code === KeyCode.Delete || code === KeyCode.Backspace) {
      this.deleteAtCursor(cursor);
    } else if (isAlongDay) {
      this.moveCursorAlongDay(cursor, direction, event.altKey);
    } else {
      this.moveCursorToDay(cursor, direction, event.altKey);
    }
  }

  // Letting go of the modifiers saves the gesture.
  protected onKeyUp(event: KeyboardEvent): void {
    if (MODIFIER_KEYS.has(event.key)) this.commitKeyboardGesture();
  }

  private exitKeyboardMode(): void {
    this.commitKeyboardGesture();
    this.keyboardCursor$$.set(null);
  }

  //                                                            ~~~ KEYBOARD EDITS ~~~

  // A slot's end grows or shrinks within its gap and its day, and the slot stays sized until a
  // plain arrow moves it on at the usual size. An entry's end goes live until the keys go up.
  private resizeAtCursor(cursor: KeyboardCursor, direction: 1 | -1): void {
    const step = this.snapMinutesInput();
    const entry = this.gestureBase();
    if (!entry) {
      if (this.keyboardEntry$$()) return;
      const range = resizeEnd(this.dayRanges(cursor.dayIso), cursor.range, direction, step, MINUTES_PER_DAY);
      this.setCursor({ ...cursor, range });
      return;
    }
    const current = { start: entry.startAbs, end: entry.endAbs };
    const maxEnd = (this.lastVisibleDayNumber$$() + 1) * MINUTES_PER_DAY;
    const next = resizeEnd(this.rangesAround(entry.entry.id, current), current, direction, step, maxEnd);
    if (next.end !== current.end) this.applyGesture(entry.entry, next, 0);
  }

  // A step along the day or a day up or down, only onto free time; otherwise nothing happens.
  private moveEntryAtCursor(direction: 1 | -1, isAlongDay: boolean): void {
    const entry = this.gestureBase();
    if (!entry) return;
    const current = { start: entry.startAbs, end: entry.endAbs };
    const delta = isAlongDay
      ? stepOnGrid(current.start, direction, this.snapMinutesInput()) - current.start
      : direction * MINUTES_PER_DAY;
    const target = { start: current.start + delta, end: current.end + delta };
    const startDay = Math.floor(target.start / MINUTES_PER_DAY);
    if (startDay < this.firstDayNumber$$() || startDay > this.lastVisibleDayNumber$$()) return;
    const next = moveRange(this.rangesAround(entry.entry.id, target), current, delta);
    if (next) this.applyGesture(entry.entry, next, isAlongDay ? 0 : direction);
  }

  // The entry the gesture changes, as it is now: the gesture's own state, or the confirmed entry
  // under the cursor at its start.
  private gestureBase(): Adjustment | null {
    const gesture = this.keyboardGesture$$();
    if (gesture) return gesture;
    const cursor = this.keyboardCursor$$();
    const entryRange = this.keyboardEntry$$();
    const entry = cursor && entryRange ? this.findEntry(cursor.dayIso, entryRange.entryId) : undefined;
    if (!entry || !isConfirmedEntry(entry)) return null;
    return { entry, startAbs: toAbsoluteMinutes(entry.startAt), endAbs: toAbsoluteMinutes(entry.endAt) };
  }

  // Shows the changed entry in its rows and keeps the cursor on it: on the same day after a step
  // along it (unless the entry left that day), on the next day after a move by a day.
  private applyGesture(entry: TimeEntry, range: Range, dayDelta: number): void {
    const adjustment = { entry, startAbs: range.start, endAbs: range.end };
    this.keyboardGesture$$.set(adjustment);
    this.setAdjustment(adjustment);
    const cursor = this.keyboardCursor$$();
    if (!cursor) return;
    const sameDayIso = dayNumberToDayIso(dayIsoToDayNumber(cursor.dayIso) + dayDelta);
    const startDayIso = dayNumberToDayIso(Math.floor(range.start / MINUTES_PER_DAY));
    const dayIso = this.clipToDay(range, sameDayIso) ? sameDayIso : startDayIso;
    const dayRange = this.clipToDay(range, dayIso) ?? cursor.range;
    this.setCursor({ dayIso, range: dayRange, anchorMinute: midpoint(dayRange) });
  }

  protected commitKeyboardGesture(): void {
    const gesture = this.keyboardGesture$$();
    if (!gesture) return;
    this.keyboardGesture$$.set(null);
    this.activeDrag$$.set(null);
    const { entry, startAbs, endAbs } = gesture;
    if (startAbs === toAbsoluteMinutes(entry.startAt) && endAbs === toAbsoluteMinutes(entry.endAt)) return;
    this.timeEntriesService.updateEntryTime(entry.id, {
      startAt: this.fromAbsoluteMinutes(startAbs),
      endAt: this.fromAbsoluteMinutes(endAbs),
    });
  }

  // The cursor stays where the entry was, now a free slot of its size: undo brings it back there.
  private deleteAtCursor(cursor: KeyboardCursor): void {
    const entryRange = this.keyboardEntry$$();
    const entry = entryRange ? this.findEntry(cursor.dayIso, entryRange.entryId) : undefined;
    if (!entryRange || !entry) return;
    this.keyboardCursor$$.set({ ...cursor, range: { start: entryRange.start, end: entryRange.end } });
    this.deleteEntry(entry);
  }

  // Remembers what it deletes, by mouse or by keyboard, for one undo.
  private deleteEntry(entry: TimeEntry): void {
    if (!isConfirmedEntry(entry)) return;
    const { variantId, backgroundVariantId, startAt, endAt } = entry;
    this.lastDeleted = { variantId, backgroundVariantId, startAt, endAt };
    this.timeEntriesService.deleteEntry(entry.id);
  }

  // Creates the last deleted entry again, unless its time has been taken since.
  private restoreLastDeleted(): void {
    const deleted = this.lastDeleted;
    if (!deleted) return;
    this.lastDeleted = null;
    const range = { start: toAbsoluteMinutes(deleted.startAt), end: toAbsoluteMinutes(deleted.endAt) };
    if (overlapsAny(this.rangesAround(null, range), range)) return;
    this.timeEntriesService.createEntry(deleted);
  }

  private copyAtCursor(cursor: KeyboardCursor): void {
    const entryRange = this.keyboardEntry$$();
    const entry = entryRange ? this.findEntry(cursor.dayIso, entryRange.entryId) : undefined;
    if (!entry) return;
    const { variantId, backgroundVariantId, startAt, endAt } = entry;
    this.copiedEntry = { variantId, backgroundVariantId, durationMinutes: toAbsoluteMinutes(endAt) - toAbsoluteMinutes(startAt) };
  }

  // The copy starts where the slot starts, as long as the copied entry, cut short by the next
  // entry; the cursor then stands on it.
  private pasteAtCursor(cursor: KeyboardCursor): void {
    const copied = this.copiedEntry;
    if (!copied) return;
    const start = dayIsoToDayNumber(cursor.dayIso) * MINUTES_PER_DAY + cursor.range.start;
    const wanted = { start, end: start + copied.durationMinutes };
    const maxEnd = (this.lastVisibleDayNumber$$() + 1) * MINUTES_PER_DAY;
    const range = pasteRange(this.rangesAround(null, wanted), start, copied.durationMinutes, maxEnd);
    if (!range) return;
    this.timeEntriesService.createEntry({
      variantId: copied.variantId,
      backgroundVariantId: copied.backgroundVariantId,
      startAt: this.fromAbsoluteMinutes(range.start),
      endAt: this.fromAbsoluteMinutes(range.end),
    });
    const dayRange = this.clipToDay(range, cursor.dayIso) ?? cursor.range;
    this.setCursor({ dayIso: cursor.dayIso, range: dayRange, anchorMinute: midpoint(dayRange) });
  }

  // Entries near a range, in absolute minutes: those starting from the day before it to the day
  // after it, the excluded one left out.
  private rangesAround(excludeId: number | null, range: Range): Range[] {
    const index = this.timeEntriesService.entriesByDay$$();
    const ranges: Range[] = [];
    const lastDay = Math.floor((range.end - 1) / MINUTES_PER_DAY) + 1;
    for (let day = Math.floor(range.start / MINUTES_PER_DAY) - 1; day <= lastDay; day++) {
      for (const entry of index.get(dayNumberToDayIso(day)) ?? []) {
        if (entry.id === excludeId) continue;
        ranges.push({ start: toAbsoluteMinutes(entry.startAt), end: toAbsoluteMinutes(entry.endAt) });
      }
    }
    return ranges;
  }

  // An absolute range's part within a day, in minutes of that day; null if it misses the day.
  private clipToDay(range: Range, dayIso: string): Range | null {
    const base = dayIsoToDayNumber(dayIso) * MINUTES_PER_DAY;
    const start = Math.max(0, range.start - base);
    const end = Math.min(MINUTES_PER_DAY, range.end - base);
    return end > start ? { start, end } : null;
  }

  // The entry or the slot the mouse points at, as the mouse would show it. Read from the screen
  // now: the board may have scrolled under the still pointer.
  private cursorUnderPointer(): KeyboardCursor | null {
    if (!this.lastPointer) return null;
    const { clientX, clientY } = this.lastPointer;
    const laneEl = document.elementFromPoint(clientX, clientY)?.closest<HTMLElement>('.lane');
    const dayIso = laneEl?.dataset['dayIso'];
    if (!laneEl || !dayIso) return null;
    const laneRect = laneEl.getBoundingClientRect();
    const rawMinute = ((clientX - laneRect.left) / laneRect.width) * MINUTES_PER_DAY;
    const anchorMinute = this.snapValue(rawMinute);
    const range = cursorAtPointer(this.dayRanges(dayIso), rawMinute, anchorMinute);
    return range ? { dayIso, range, anchorMinute } : null;
  }

  // The hour that ends at the current time, snapped.
  private placeCursorOnLastHour(): void {
    const now = new Date();
    const dayIso = this.todayIso$$();
    const anchorMinute = this.snapValue(now.getHours() * 60 + now.getMinutes()) - DEFAULT_DURATION_MINUTES / 2;
    this.setCursor({ dayIso, range: cursorAt(this.dayRanges(dayIso), anchorMinute), anchorMinute });
  }

  private moveCursorAlongDay(cursor: KeyboardCursor, direction: 1 | -1, jump: boolean): void {
    const ranges = this.dayRanges(cursor.dayIso);
    const range = jump
      ? jumpCursor(ranges, cursor.range, direction)
      : stepCursor(ranges, cursor.range, direction, this.snapMinutesInput());
    this.setCursor({ dayIso: cursor.dayIso, range, anchorMinute: midpoint(range) });
  }

  private moveCursorToDay(cursor: KeyboardCursor, direction: 1 | -1, jump: boolean): void {
    const currentDay = dayIsoToDayNumber(cursor.dayIso);
    const dayNumber = jump
      ? jumpDayNumber(currentDay, direction, this.firstDayNumber$$(), this.lastVisibleDayNumber$$(), (day) => {
          const ranges = this.dayRanges(dayNumberToDayIso(day));
          const range = day === currentDay ? cursor.range : cursorAt(ranges, cursor.anchorMinute);
          return entryAt(ranges, midpoint(range)) !== undefined;
        })
      : currentDay + direction;
    if (dayNumber === currentDay || dayNumber < this.firstDayNumber$$() || dayNumber > this.lastVisibleDayNumber$$()) return;
    const dayIso = dayNumberToDayIso(dayNumber);
    this.setCursor({ ...cursor, dayIso, range: cursorAt(this.dayRanges(dayIso), cursor.anchorMinute) });
  }

  private setCursor(cursor: KeyboardCursor): void {
    this.keyboardCursor$$.set(cursor);
    this.scrollDayIntoView(cursor.dayIso);
  }

  // Enter does what a click would: a free slot opens the picker for a new entry, an entry opens
  // it to edit.
  private openPickerAtCursor(cursor: KeyboardCursor): void {
    this.scrollDayIntoView(cursor.dayIso);
    const entry = this.keyboardEntry$$();
    if (entry) {
      this.openEditPicker(cursor.dayIso, entry.entryId);
    } else {
      this.openCreatePicker(cursor.dayIso, cursor.range);
    }
  }

  private scrollDayIntoView(dayIso: string): void {
    const scrollEl = this.timelineScrollElem()?.nativeElement;
    if (!scrollEl) return;
    const rowHeight = this.rowHeightPx$$();
    const rowTop = (dayIsoToDayNumber(dayIso) - this.firstDayNumber$$()) * rowHeight;
    if (rowTop < scrollEl.scrollTop) {
      scrollEl.scrollTop = rowTop;
    } else if (rowTop + rowHeight > scrollEl.scrollTop + scrollEl.clientHeight) {
      scrollEl.scrollTop = rowTop + rowHeight - scrollEl.clientHeight;
    }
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
