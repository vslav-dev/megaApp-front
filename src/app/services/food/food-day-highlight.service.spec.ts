import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FoodDayHighlightService } from './food-day-highlight.service';
import { FoodDiaryService } from './food-diary.service';
import { DayPeriod, FoodStatsService } from './food-stats.service';

const TODAY = '2026-01-20';
const WEEK: DayPeriod = { startIso: '2026-01-05', endIso: '2026-01-11' };

function setup(isWeekly = false) {
  vi.useFakeTimers();
  vi.setSystemTime(new Date(`${TODAY}T12:00:00`));

  const selectedDayIso$$ = signal(TODAY);
  const foodStatsServiceFake: Pick<FoodStatsService, 'getChartLabelForDay' | 'getChartLabelPeriod'> = {
    getChartLabelForDay: (day) => {
      if (!isWeekly) return day;
      return WEEK.startIso <= day && day <= WEEK.endIso ? WEEK.startIso : null;
    },
    getChartLabelPeriod: (label) => (isWeekly ? WEEK : { startIso: label, endIso: label }),
  };

  TestBed.configureTestingModule({
    providers: [
      FoodDayHighlightService,
      { provide: FoodDiaryService, useValue: { selectedDayIso$$ } },
      { provide: FoodStatsService, useValue: foodStatsServiceFake },
    ],
  });
  return { service: TestBed.inject(FoodDayHighlightService), selectedDayIso$$ };
}

describe('FoodDayHighlightService', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('marks the selected day everywhere, but not today', () => {
    const { service, selectedDayIso$$ } = setup();
    expect(service.chartLabel$$()).toBeNull();
    expect(service.isHighlighted(TODAY)).toBe(false);

    selectedDayIso$$.set('2026-01-10');
    expect(service.chartLabel$$()).toBe('2026-01-10');
    expect(service.isHighlighted('2026-01-10')).toBe(true);
    expect(service.isHighlighted('2026-01-11')).toBe(false);
    expect(service.isHovered$$()).toBe(false);
  });

  it.each(['hoveredChartLabel$$', 'hoveredCalendarDay$$'] as const)(
    'lets %s win over the selected day, today included, and gives the mark back afterwards',
    (hover) => {
      const { service, selectedDayIso$$ } = setup();
      selectedDayIso$$.set('2026-01-10');

      service[hover].set(TODAY);
      expect(service.isHovered$$()).toBe(true);
      expect(service.chartLabel$$()).toBe(TODAY);
      expect(service.isHighlighted(TODAY)).toBe(true);
      expect(service.isHighlighted('2026-01-10')).toBe(false);

      service[hover].set(null);
      expect(service.isHovered$$()).toBe(false);
      expect(service.chartLabel$$()).toBe('2026-01-10');
      expect(service.isHighlighted('2026-01-10')).toBe(true);
    },
  );

  it('keeps the calendar hover when the chart reports the pointer leaving late', () => {
    const { service } = setup();
    service.hoveredChartLabel$$.set('2026-01-08');
    service.hoveredCalendarDay$$.set('2026-01-09');
    service.hoveredChartLabel$$.set(null);
    expect(service.chartLabel$$()).toBe('2026-01-09');
    expect(service.isHighlighted('2026-01-09')).toBe(true);
  });

  it('marks every day of a hovered week, but only the hovered day of the calendar', () => {
    const { service } = setup(true);
    service.hoveredChartLabel$$.set(WEEK.startIso);
    expect(service.chartLabel$$()).toBe(WEEK.startIso);
    expect(['2026-01-04', '2026-01-05', '2026-01-11', '2026-01-12'].map((day) => service.isHighlighted(day))).toEqual([
      false,
      true,
      true,
      false,
    ]);

    service.hoveredChartLabel$$.set(null);
    service.hoveredCalendarDay$$.set('2026-01-07');
    expect(service.chartLabel$$()).toBe(WEEK.startIso);
    expect(service.isHighlighted('2026-01-07')).toBe(true);
    expect(service.isHighlighted('2026-01-08')).toBe(false);
  });
});
