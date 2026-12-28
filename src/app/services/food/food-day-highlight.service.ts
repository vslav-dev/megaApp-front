import { computed, inject, Service, Signal, signal, WritableSignal } from '@angular/core';
import { FoodDiaryService } from '@app/services/food/food-diary.service';
import { DayPeriod, FoodStatsService } from '@app/services/food/food-stats.service';
import { foodTodayIso } from '@app/shared/food-day';

// Scoped to FoodScreen (provided there, not root) — the day marked on every stats block at once: a dashed
// line on the charts, a dashed ring in the streak calendar. A hover in any block wins over the diary's day.
@Service({ autoProvided: false })
export class FoodDayHighlightService {
  private readonly foodDiaryService = inject(FoodDiaryService);
  private readonly foodStatsService = inject(FoodStatsService);

  // One slot per block, so a block clears only its own hover: Chart.js reports the pointer leaving a chart
  // a frame late, when it may already be over the calendar.
  public readonly hoveredChartLabel$$: WritableSignal<string | null> = signal(null);
  public readonly hoveredCalendarDay$$: WritableSignal<string | null> = signal(null);

  public readonly isHovered$$: Signal<boolean> = computed(
    () => this.hoveredCalendarDay$$() !== null || this.hoveredChartLabel$$() !== null,
  );

  // A chart label covers a week or a month on long ranges, hence a period rather than a day.
  private readonly period$$: Signal<DayPeriod | null> = computed(() => {
    const calendarDay = this.hoveredCalendarDay$$();
    if (calendarDay !== null) return { startIso: calendarDay, endIso: calendarDay };

    const chartLabel = this.hoveredChartLabel$$();
    if (chartLabel !== null) return this.foodStatsService.getChartLabelPeriod(chartLabel);

    // Today is where the diary stands by default, not a choice worth marking.
    const selectedDay = this.foodDiaryService.selectedDayIso$$();
    return selectedDay === foodTodayIso() ? null : { startIso: selectedDay, endIso: selectedDay };
  });

  public readonly chartLabel$$: Signal<string | null> = computed(() => {
    const period = this.period$$();
    return period && this.foodStatsService.getChartLabelForDay(period.startIso);
  });

  public isHighlighted(dayIso: string): boolean {
    const period = this.period$$();
    return period !== null && period.startIso <= dayIso && dayIso <= period.endIso;
  }
}
