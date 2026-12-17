import { Component, computed, inject, input } from '@angular/core';
import { I18nService } from '@app/services/i18n.service';
import { TimeActivityHighlightService } from '@app/services/time/time-activity-highlight.service';
import { TimeCatalogueService } from '@app/services/time/time-catalogue.service';
import { TimeEntriesService } from '@app/services/time/time-entries.service';
import {
  Adjustment,
  applyAdjustment,
  buildDaySegments,
  dayLabel,
  DurationPlacement,
  isShortSegment,
  isWeekend,
  MeasureText,
  MINUTES_PER_DAY,
  sameSegments,
  Segment,
  SegmentLabelLayout,
  layoutDayLabels,
} from '@app/components/time/timeline-board/timeline-segments';

// The dashed frame: the mouse's slot for a new entry, or the keyboard cursor (on a slot or on an entry).
export interface PreviewSlot {
  dayIso: string;
  leftPct: number;
  widthPct: number;
  isOnEntry: boolean;
}

interface SegmentView {
  segment: Segment;
  layout: SegmentLabelLayout;
  isShort: boolean;
  leftPct: number;
  widthPct: number;
}

// One day of the board. Renders only: every pointer event is handled by the board on the scroll
// container. The board hands each row only the state that concerns it, so a drag, a preview or
// a hover re-renders the one or two rows involved, and scrolling renders only rows coming in.
@Component({
  selector: 'timeline-row',
  templateUrl: './timeline-row.html',
  styleUrl: './timeline-row.scss',
  host: {
    '[class.with-year]': 'showYearInput()',
    '[class.today]': 'isTodayInput()',
  },
})
export class TimelineRow {
  protected readonly DurationPlacement = DurationPlacement;

  public readonly dayIsoInput = input.required<string>();
  public readonly isTodayInput = input.required<boolean>();
  public readonly showYearInput = input.required<boolean>();
  public readonly snapMinutesInput = input.required<number>();
  public readonly laneWidthPxInput = input.required<number>();
  public readonly rowHeightPxInput = input.required<number>();
  public readonly measureInput = input.required<MeasureText | null>();
  // The dragged entry's live range, only for rows it touches (now or before the drag).
  public readonly adjustmentInput = input.required<Adjustment | null>();
  public readonly previewInput = input.required<PreviewSlot | null>();
  // The segment under the pointer: it alone shows the delete button.
  public readonly hoveredEntryIdInput = input.required<number | null>();

  private readonly timeEntriesService = inject(TimeEntriesService);
  private readonly timeCatalogueService = inject(TimeCatalogueService);

  private readonly i18nService = inject(I18nService);
  private readonly timeActivityHighlightService = inject(TimeActivityHighlightService);

  protected readonly dayLabel$$ = computed(() => dayLabel(this.dayIsoInput(), this.i18nService.t$$().time.board));
  protected readonly isDayBeforeMonth$$ = this.i18nService.isDayBeforeMonth$$;
  protected readonly isWeekend$$ = computed(() => isWeekend(this.dayIsoInput()));

  private readonly baseSegments$$ = computed(
    () =>
      buildDaySegments(
        this.dayIsoInput(),
        this.timeEntriesService.entriesByDay$$(),
        this.timeCatalogueService.activityById$$(),
        this.timeCatalogueService.variantById$$(),
        this.snapMinutesInput(),
      ),
    { equal: sameSegments },
  );

  private readonly segments$$ = computed(() => {
    const adjustment = this.adjustmentInput();
    if (!adjustment) return this.baseSegments$$();
    return applyAdjustment(
      this.baseSegments$$(),
      this.dayIsoInput(),
      adjustment,
      this.timeCatalogueService.activityById$$(),
      this.timeCatalogueService.variantById$$(),
    );
  });

  protected readonly draggedEntryId$$ = computed(() => this.adjustmentInput()?.entry.id ?? null);

  protected readonly segmentViews$$ = computed<SegmentView[]>(() => {
    const laneWidthPx = this.laneWidthPxInput();
    const rowHeightPx = this.rowHeightPxInput();
    const measure = this.measureInput();
    const units = this.i18nService.t$$().metrics.units;
    return layoutDayLabels(this.segments$$(), units, laneWidthPx, rowHeightPx, measure).map(({ segment, layout }) => ({
      segment,
      layout,
      isShort: isShortSegment(segment),
      leftPct: (segment.startMinute / MINUTES_PER_DAY) * 100,
      widthPct: ((segment.endMinute - segment.startMinute) / MINUTES_PER_DAY) * 100,
    }));
  });

  // A block stays lit while its activity is hovered, or the activity running in its background.
  protected segmentOpacity(segment: Segment): number | null {
    const highlight = this.timeActivityHighlightService;
    return highlight.isDimmed(segment.activityId, segment.backgroundActivityId) ? highlight.dimOpacity : null;
  }
}
