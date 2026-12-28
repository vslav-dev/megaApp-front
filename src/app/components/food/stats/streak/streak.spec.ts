import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FoodDayHighlightService } from '@app/services/food/food-day-highlight.service';
import { FoodScreenModeService } from '@app/services/food/food-screen-mode.service';
import { FoodStatsInsightsService } from '@app/services/food/food-stats-insights.service';
import { I18nService } from '@app/services/i18n.service';
import { FoodDayBand } from '@app/shared/food-day-band';
import { createI18nFake } from '@app/testing/i18n.fake';
import { Streak } from './streak';

function setup() {
  vi.useFakeTimers();
  vi.setSystemTime(new Date('2026-01-08T12:00:00'));

  const hoveredCalendarDay$$ = signal<string | null>(null);
  const highlightedDay$$ = signal<string | null>(null);
  const i18n = createI18nFake();

  TestBed.configureTestingModule({
    providers: [
      { provide: I18nService, useValue: { ...i18n, plural: () => '', formatIsoDate: (iso: string) => iso } },
      { provide: FoodScreenModeService, useValue: {} },
      {
        provide: FoodStatsInsightsService,
        useValue: {
          streak$$: signal({ current: 1, record: 1 }),
          ribbon30$$: signal([
            { dateIso: '2026-01-05', band: FoodDayBand.Normal, hasNoData: false },
            { dateIso: '2026-01-06', band: FoodDayBand.Over, hasNoData: false },
            { dateIso: '2026-01-07', band: FoodDayBand.Under, hasNoData: true },
          ]),
        },
      },
      {
        provide: FoodDayHighlightService,
        useValue: { hoveredCalendarDay$$, isHighlighted: (day: string) => day === highlightedDay$$() },
      },
    ],
  });
  const fixture = TestBed.createComponent(Streak);
  fixture.detectChanges();
  const host: HTMLElement = fixture.nativeElement;
  const day = (dateIso: string) => host.querySelector<HTMLButtonElement>(`button[title^="${dateIso}"]`)!;
  return { fixture, day, hoveredCalendarDay$$, highlightedDay$$, texts: i18n.t$$().food };
}

describe('Streak', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('fills a judged day and leaves today and a day without data as empty rings', () => {
    const { day, texts } = setup();
    expect(day('2026-01-05').style.background).toContain('--v-color-success');
    expect(day('2026-01-05').classList.contains('border')).toBe(false);

    expect(day('2026-01-07').style.background).toBe('');
    expect(day('2026-01-07').title).toContain(texts.streak.noData);
    expect(day('2026-01-07').classList.contains('border')).toBe(true);
    expect(day('2026-01-07').classList.contains('border-dashed')).toBe(false);

    expect(day('2026-01-08').title).toContain(texts.streak.today);
    expect(day('2026-01-08').classList.contains('border-dashed')).toBe(true);
  });

  it('rings the highlighted day', () => {
    const { fixture, day, highlightedDay$$ } = setup();
    expect(day('2026-01-06').style.outline).toBe('');

    highlightedDay$$.set('2026-01-06');
    fixture.detectChanges();
    expect(day('2026-01-06').style.outline).toContain('dashed');
    expect(day('2026-01-05').style.outline).toBe('');
  });

  it('reports the hovered day until the pointer leaves the calendar or the block closes', () => {
    const { fixture, day, hoveredCalendarDay$$ } = setup();
    day('2026-01-05').dispatchEvent(new Event('pointerenter'));
    expect(hoveredCalendarDay$$()).toBe('2026-01-05');
    day('2026-01-05').parentElement!.dispatchEvent(new Event('pointerleave'));
    expect(hoveredCalendarDay$$()).toBeNull();

    day('2026-01-06').dispatchEvent(new Event('pointerenter'));
    fixture.destroy();
    expect(hoveredCalendarDay$$()).toBeNull();
  });
});
