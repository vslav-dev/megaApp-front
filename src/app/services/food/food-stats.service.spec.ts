import { HttpClient } from '@angular/common/http';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { AuthService, AuthSessionState } from '@app/services/auth.service';
import { LocalStorageService } from '@app/services/local-storage.service';
import { NetworkService } from '@app/services/network.service';
import { SyncEngineService } from '@app/services/sync-engine.service';
import { DayStats, DayTotals, FoodStatsResponse, Stats, UnifiedDiary } from '@app/shared/types';
import { parseIsoParts } from '@app/shared/utils';
import { Subject } from 'rxjs';
import { FoodDiaryService } from './food-diary.service';
import { FoodProductHistoryStateService } from './food-product-history-state.service';
import { FoodSettingsService } from './food-settings.service';
import { FoodStatsService } from './food-stats.service';

function dayStats(overrides: Partial<DayStats> = {}): DayStats {
  return { weight: 70, weightAvg: 70, consumedKcal: 2000, targetKcal: 2200, hasNoData: false, ...overrides };
}

// Builds `count` consecutive daily entries starting at startDateIso (UTC-safe, ISO date-only math).
function buildDailyStats(count: number, startDateIso: string): Stats {
  const [y, m, d] = parseIsoParts(startDateIso);
  const stats: Stats = {};
  for (let i = 0; i < count; i++) {
    const date = new Date(Date.UTC(y, m - 1, d + i));
    const iso = `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}-${String(date.getUTCDate()).padStart(2, '0')}`;
    stats[iso] = dayStats();
  }
  return stats;
}

function emptyDiaryDay(): UnifiedDiary[string] {
  return { food: [], totals: { kcalsConsumed: 0, bodyWeight: null } as DayTotals };
}

function setup(
  response: FoodStatsResponse,
  selectedKcalByDate = new Map<string, number>(),
  diary: UnifiedDiary = {},
): FoodStatsService {
  const localStorageFake: Pick<LocalStorageService, 'getUserScoped' | 'setUserScoped'> = {
    getUserScoped: <T>() => response as unknown as T,
    setUserScoped: () => {},
  };
  const diaryServiceFake: Pick<FoodDiaryService, 'diary$$' | 'mutationApplied$'> = {
    diary$$: signal(diary),
    mutationApplied$: new Subject<string>(),
  };
  const settingsServiceFake: Pick<FoodSettingsService, 'statsDateRange$$' | 'ready'> = {
    statsDateRange$$: signal(null),
    // Never resolves -> applyDateRangeOnLoad() (triggered from the constructor) stalls right after
    // its synchronous tryRestoreSavedDateRange() no-op and never reaches its setTimeout/clipDateRange
    // tail, so selectedDateIdxStart$$/End$$ stay exactly what the test sets, deterministically.
    ready: () => new Promise<void>(() => {}),
  };
  const authServiceFake: Pick<AuthService, 'sessionState$$'> = {
    sessionState$$: signal(AuthSessionState.Authenticated),
  };

  TestBed.configureTestingModule({
    providers: [
      { provide: HttpClient, useValue: {} },
      { provide: LocalStorageService, useValue: localStorageFake },
      { provide: NetworkService, useValue: {} },
      { provide: SyncEngineService, useValue: {} },
      { provide: FoodDiaryService, useValue: diaryServiceFake },
      { provide: FoodSettingsService, useValue: settingsServiceFake },
      { provide: AuthService, useValue: authServiceFake },
      { provide: FoodProductHistoryStateService, useValue: { selectedKcalByDate$$: signal(selectedKcalByDate) } },
    ],
  });
  return TestBed.inject(FoodStatsService);
}

function emptyResponse(): FoodStatsResponse {
  return {
    days: {},
    topProductsByKcal: [],
    topProductsByWeight: [],
    topProductsWindowTotalKcal: 0,
    topProductsWindowTotalWeight: 0,
    totalEntries: 0,
  };
}

describe('FoodStatsService.getClipRange', () => {
  it('returns [0, 0] when there are no loaded days', () => {
    const service = setup(emptyResponse());
    expect(service.getClipRange(90)).toEqual([0, 0]);
  });

  it('returns the full range when fewer days are loaded than requested', () => {
    const days = buildDailyStats(10, '2026-01-01');
    const service = setup({ ...emptyResponse(), days });
    expect(service.getClipRange(90)).toEqual([0, 9]);
  });

  it('returns the full range when daysAmtToShow is -1 (show all)', () => {
    const days = buildDailyStats(30, '2026-01-01');
    const service = setup({ ...emptyResponse(), days });
    expect(service.getClipRange(-1)).toEqual([0, 29]);
  });

  it('windows the last N days ending at selectedDateIdxEnd$$ when enough days are loaded', () => {
    const days = buildDailyStats(30, '2026-01-01');
    const service = setup({ ...emptyResponse(), days });
    service.selectedDateIdxEnd$$.set(29);
    expect(service.getClipRange(10)).toEqual([20, 29]);
  });

  it.each([
    [90, 310, 280],
    [360, 40, 10],
  ])('can anchor the %i-day period to the latest day', (daysToShow, latestStart, selectedStart) => {
    const days = buildDailyStats(400, '2025-01-01');
    const service = setup({ ...emptyResponse(), days });
    service.selectedDateIdxEnd$$.set(369);

    expect(service.getClipRange(daysToShow, true)).toEqual([latestStart, 399]);
    expect(service.getClipRange(daysToShow)).toEqual([selectedStart, 369]);
  });

  it('shifts the window right when the desired length would run past day 0', () => {
    const days = buildDailyStats(30, '2026-01-01');
    const service = setup({ ...emptyResponse(), days });
    service.selectedDateIdxEnd$$.set(5);
    // desiredStart = 5 - 10 + 1 = -4 -> shift end forward by 4 (capped at lastDayIndex)
    expect(service.getClipRange(10)).toEqual([0, 9]);
  });

  it('clamps an out-of-range selectedDateIdxEnd$$ to the last available day', () => {
    const days = buildDailyStats(30, '2026-01-01');
    const service = setup({ ...emptyResponse(), days });
    service.selectedDateIdxEnd$$.set(999);
    expect(service.getClipRange(10)).toEqual([20, 29]);
  });
});

describe('FoodStatsService.statsChartData$$ live window', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('keeps the night hours before the day cutoff on the previous day', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-01-06T02:00:00'));
    const diary = { '2026-01-05': emptyDiaryDay(), '2026-01-06': emptyDiaryDay() };
    const service = setup({ ...emptyResponse(), days: buildDailyStats(3, '2026-01-03') }, new Map(), diary);
    expect(service.statsChartData$$().dates.at(-1)).toBe('2026-01-05');
  });

  it('starts the new day once the cutoff has passed', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-01-06T05:00:00'));
    const diary = { '2026-01-05': emptyDiaryDay(), '2026-01-06': emptyDiaryDay() };
    const service = setup({ ...emptyResponse(), days: buildDailyStats(3, '2026-01-03') }, new Map(), diary);
    expect(service.statsChartData$$().dates.at(-1)).toBe('2026-01-06');
  });
});

describe('FoodStatsService.statsChartDataClipped$$', () => {
  it('slices dates/values to the selected window at day granularity', () => {
    const days = buildDailyStats(10, '2026-01-01');
    const service = setup({ ...emptyResponse(), days });
    service.selectedDateIdxStart$$.set(2);
    service.selectedDateIdxEnd$$.set(4);
    const result = service.statsChartDataClipped$$();
    expect(result.dates).toEqual(['2026-01-03', '2026-01-04', '2026-01-05']);
    expect(result.kcalsFactual).toEqual([2000, 2000, 2000]);
    expect(service.getChartLabelForDay('2026-01-04')).toBe('2026-01-04');
    expect(service.getChartLabelForDay('2026-01-02')).toBeNull();
    expect(service.getChartLabelPeriod('2026-01-04')).toEqual({ startIso: '2026-01-04', endIso: '2026-01-04' });
  });

  it('switches to weekly aggregation once the selected window exceeds the day-granularity threshold', () => {
    // GRANULARITY_WEEK_SWITCH_DAYS - 7 = 363 -> need > 363 selected days to force 'week'
    const days = buildDailyStats(365, '2025-01-01');
    const service = setup({ ...emptyResponse(), days });
    service.selectedDateIdxStart$$.set(0);
    service.selectedDateIdxEnd$$.set(364);
    const result = service.statsChartDataClipped$$();
    // Aggregated into ~52 weekly buckets, far fewer than 365 raw days.
    expect(result.dates.length).toBeGreaterThan(0);
    expect(result.dates.length).toBeLessThan(365);
    // hideWeights=true is applied for aggregated granularities.
    expect(result.weights.every((w) => Number.isNaN(w))).toBe(true);
    // Every complete week averages the same constant daily kcal value.
    expect(result.kcalsFactual.filter((v) => !Number.isNaN(v)).every((v) => v === 2000)).toBe(true);
    expect(service.getChartLabelForDay('2025-01-08')).toBe('2025-01-06');
    expect(service.getChartLabelForDay('2025-01-02')).toBeNull();
    expect(service.getChartLabelPeriod('2025-01-06')).toEqual({ startIso: '2025-01-06', endIso: '2025-01-12' });
    expect(service.getChartLabelPeriod('2025-01-08')).toBeNull();
  });

  it('maps a selected day to its visible month at monthly granularity', () => {
    const service = setup({ ...emptyResponse(), days: buildDailyStats(1800, '2020-01-01') });
    service.selectedDateIdxEnd$$.set(1799);
    expect(service.getChartLabelForDay('2022-06-15')).toBe('2022-06-01');
    expect(service.getChartLabelPeriod('2022-06-01')).toEqual({ startIso: '2022-06-01', endIso: '2022-06-30' });
  });

  it('carries the calories of the tracked products per day, zero on a day without them', () => {
    const days = buildDailyStats(5, '2026-01-01');
    const service = setup({ ...emptyResponse(), days }, new Map([['2026-01-02', 600]]));
    service.selectedDateIdxStart$$.set(0);
    service.selectedDateIdxEnd$$.set(4);

    expect(service.statsChartDataClipped$$().kcalsSelected).toEqual([0, 600, 0, 0, 0]);
  });

  it('averages the tracked calories the same way as the total when days are merged into weeks', () => {
    const days = buildDailyStats(365, '2025-01-01');
    // 700 kcal of the tracked products on every day: any complete week must average exactly that.
    const selected = new Map(Object.keys(days).map((date) => [date, 700] as const));
    const service = setup({ ...emptyResponse(), days }, selected);
    service.selectedDateIdxStart$$.set(0);
    service.selectedDateIdxEnd$$.set(364);

    const result = service.statsChartDataClipped$$();

    expect(result.dates.length).toBeLessThan(365);
    expect(result.kcalsSelected.filter((v) => !Number.isNaN(v)).every((v) => v === 700)).toBe(true);
    expect(result.kcalsFactual.filter((v) => !Number.isNaN(v)).every((v) => v === 2000)).toBe(true);
  });
});
