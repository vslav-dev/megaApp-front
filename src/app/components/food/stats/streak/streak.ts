import { Component, computed, inject, OnDestroy, Signal } from '@angular/core';
import { StatsHelpIcon } from '@app/components/food/stats/stats-help-icon/stats-help-icon';
import { FoodDayHighlightService } from '@app/services/food/food-day-highlight.service';
import { FoodScreenModeService } from '@app/services/food/food-screen-mode.service';
import { FoodStatsInsightsService, FoodStatsStreak } from '@app/services/food/food-stats-insights.service';
import { I18nService } from '@app/services/i18n.service';
import { CROSSHAIR_COLOR } from '@app/shared/chart-crosshair';
import { foodTodayIso } from '@app/shared/food-day';
import {
  FOOD_DAY_BAND_COLOR_VAR,
  FOOD_DAY_BAND_TEXT_COLOR_VAR,
  FoodDayBand,
  foodDayBandRangeLabel,
} from '@app/shared/food-day-band';
import { parseIsoParts } from '@app/shared/utils';
import { VCard } from '@ui-kit/components/v-card/v-card';

interface CalendarCell {
  dateIso: string;
  // No verdict for today (not over yet) and for a day that was not filled in.
  band: FoodDayBand | null;
  isToday: boolean;
}

@Component({
  selector: 'food-stats-streak',
  templateUrl: './streak.html',
  imports: [VCard, StatsHelpIcon],
})
export class Streak implements OnDestroy {
  protected readonly legendBands: FoodDayBand[] = [
    FoodDayBand.Under,
    FoodDayBand.Normal,
    FoodDayBand.SlightOver,
    FoodDayBand.Over,
  ];
  // The same dashed red as the charts' crosshair.
  protected readonly highlightOutline = `1px dashed ${CROSSHAIR_COLOR}`;

  private readonly insightsService = inject(FoodStatsInsightsService);
  private readonly foodScreenModeService = inject(FoodScreenModeService);
  private readonly dayHighlight = inject(FoodDayHighlightService);
  private readonly i18nService = inject(I18nService);
  protected readonly t$$ = this.i18nService.t$$;

  protected readonly streak$$: Signal<FoodStatsStreak> = this.insightsService.streak$$;

  // Front-padded with nulls so the first real day lands in its correct Mon..Sun column,
  // making full weeks (rows of 7) read as actual calendar weeks.
  protected readonly calendarCells$$: Signal<(CalendarCell | null)[]> = computed(() => {
    const completedDays = this.insightsService.ribbon30$$();
    const todayIso = foodTodayIso();
    const cells: CalendarCell[] = [
      ...completedDays.map((day) => ({ dateIso: day.dateIso, band: day.hasNoData ? null : day.band, isToday: false })),
      { dateIso: todayIso, band: null, isToday: true },
    ];
    const padding = Array<null>(this.mondayIndex(completedDays[0]?.dateIso ?? todayIso)).fill(null);
    return [...padding, ...cells];
  });

  // A click can close this block (the compact layout jumps to the diary tab) before the pointer leaves it.
  public ngOnDestroy(): void {
    this.setHoveredDay(null);
  }

  protected goToDay(dateIso: string): void {
    this.foodScreenModeService.showDiaryDay(dateIso);
  }

  protected setHoveredDay(dateIso: string | null): void {
    this.dayHighlight.hoveredCalendarDay$$.set(dateIso);
  }

  protected isHighlighted(dateIso: string): boolean {
    return this.dayHighlight.isHighlighted(dateIso);
  }

  protected daysLabel(days: number): string {
    return this.i18nService.plural(days, this.i18nService.t$$().plurals.day);
  }

  protected cellColor(band: FoodDayBand): string {
    return FOOD_DAY_BAND_COLOR_VAR[band];
  }

  protected cellTextColor(band: FoodDayBand): string {
    return FOOD_DAY_BAND_TEXT_COLOR_VAR[band];
  }

  protected dayNumber(dateIso: string): number {
    return Number(dateIso.slice(8, 10));
  }

  protected cellTitle(cell: CalendarCell): string {
    const date = this.i18nService.formatIsoDate(cell.dateIso);
    const texts = this.t$$().food;
    if (cell.isToday) return `${date} — ${texts.streak.today}`;
    return `${date} — ${cell.band ? texts.bands[cell.band] : texts.streak.noData}`;
  }

  protected bandLegend(band: FoodDayBand): string {
    const texts = this.t$$().food.bands;
    return `${texts[band]} — ${foodDayBandRangeLabel(band, texts)} ${texts.ofTarget}`;
  }

  // Sun=0..Sat=6 -> Mon=0..Sun=6.
  private mondayIndex(dateIso: string): number {
    const [year, month, day] = parseIsoParts(dateIso);
    const sundayIndex = new Date(year, month - 1, day).getDay();
    return (sundayIndex + 6) % 7;
  }
}
