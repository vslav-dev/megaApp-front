import { HttpClient } from '@angular/common/http';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { AuthService, AuthSessionState } from '@app/services/auth.service';
import { LocalStorageService } from '@app/services/local-storage.service';
import { NetworkService } from '@app/services/network.service';
import { TelemetryService } from '@app/services/telemetry.service';
import { foodTodayIso } from '@app/shared/food-day';
import { WebSocketMessageType } from '@app/shared/types';
import { of, Subject } from 'rxjs';
import { FoodCatalogueService } from './food-catalogue.service';
import { FoodDiaryService } from './food-diary.service';
import { FoodPersonalKcalsService } from './food-personal-kcals.service';
import { FoodStatsService } from './food-stats.service';
import { FoodSyncCoordinatorService } from './food-sync-coordinator.service';

const CHECKPOINT_KEY = 'food_sync_checkpoint';

function setup({ diary = true, catalogue = true, kcals = true, stats = true, checkpoint = null as string | null } = {}) {
  const setUserScoped = vi.fn();
  const record = vi.fn();
  const recordAfterPaint = vi.fn(() => Promise.resolve());
  const wsMessages$ = new Subject<unknown>();
  TestBed.configureTestingModule({
    providers: [
      { provide: HttpClient, useValue: { get: () => of({ version: 1 }) } },
      {
        provide: AuthService,
        useValue: { sessionState$$: signal(AuthSessionState.Authenticated), sessionGeneration$$: signal(1) },
      },
      { provide: NetworkService, useValue: { wsMessages$ } },
      { provide: LocalStorageService, useValue: { getUserScoped: () => checkpoint, setUserScoped } },
      { provide: TelemetryService, useValue: { record, recordAfterPaint } },
      {
        provide: FoodDiaryService,
        useValue: {
          ensureTodaySegmentLoaded: () => Promise.resolve(diary),
          getFoodDiaryFullUpdateRange: () => Promise.resolve({}),
        },
      },
      {
        provide: FoodCatalogueService,
        useValue: {
          getCatalogueEntries: () => Promise.resolve(catalogue),
          catalogue$$: signal({}),
          catalogueVersion$$: signal(1),
        },
      },
      { provide: FoodPersonalKcalsService, useValue: { getPersonalKcals: () => Promise.resolve(kcals) } },
      { provide: FoodStatsService, useValue: { getStats: () => Promise.resolve(stats), loadedDates$$: signal([]) } },
    ],
  });
  return { service: TestBed.inject(FoodSyncCoordinatorService), setUserScoped, record, recordAfterPaint, wsMessages$ };
}

describe('FoodSyncCoordinatorService.loadInitialFoodData', () => {
  it('sets the checkpoint and records a success when everything has landed', async () => {
    const { service, setUserScoped, record, recordAfterPaint } = setup();

    await service.loadInitialFoodData();

    expect(setUserScoped).toHaveBeenCalledWith(CHECKPOINT_KEY, foodTodayIso());
    expect(recordAfterPaint).toHaveBeenCalledWith('food.initial_load', expect.any(Number), expect.any(Object));
    expect(record).not.toHaveBeenCalled();
  });

  it.each(['diary', 'catalogue', 'kcals', 'stats'])('records an error when %s has not landed', async (failed) => {
    const { service, record, recordAfterPaint } = setup({ [failed]: false });

    await service.loadInitialFoodData();

    expect(record).toHaveBeenCalledWith('food.initial_load', expect.any(Number), undefined, 'error');
    expect(recordAfterPaint).not.toHaveBeenCalled();
  });

  it('sets no checkpoint when the diary has not landed', async () => {
    const { service, setUserScoped } = setup({ diary: false });

    await service.loadInitialFoodData();

    expect(setUserScoped).not.toHaveBeenCalled();
  });
});

describe('FoodSyncCoordinatorService catch-up after a reconnect', () => {
  it.each([
    { stats: true, advanced: 1 },
    { stats: false, advanced: 0 },
  ])('advances the checkpoint only when everything has landed (stats: $stats)', async ({ stats, advanced }) => {
    const { setUserScoped, wsMessages$ } = setup({ stats, checkpoint: '2026-01-01' });

    wsMessages$.next({ type: WebSocketMessageType.SYNC_STATUS, payload: { userDataLastModifiedTs: Date.now() } });
    await new Promise((resolve) => setTimeout(resolve));

    expect(setUserScoped).toHaveBeenCalledTimes(advanced);
  });
});
