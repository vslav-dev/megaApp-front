import { HttpRequest, provideHttpClient, withXhr } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { AuthService, AuthSessionState } from '@app/services/auth.service';
import { I18nService } from '@app/services/i18n.service';
import { IndexedDbCacheService } from '@app/services/indexed-db-cache.service';
import { LocalStorageService } from '@app/services/local-storage.service';
import { NetworkService } from '@app/services/network.service';
import { NotificationService } from '@app/services/notification.service';
import { SyncEngineService, SyncOperationType } from '@app/services/sync-engine.service';
import { DiaryEntry, HistoryEntryAction } from '@app/shared/types';
import { Subject } from 'rxjs';
import { FoodCatalogueService } from './food-catalogue.service';
import { FoodDiaryService } from './food-diary.service';
import { FoodPersonalKcalsService } from './food-personal-kcals.service';
import { FoodSettingsService } from './food-settings.service';
import { createI18nFake } from '@app/testing/i18n.fake';

function setup() {
  const addOperation = vi.fn();
  TestBed.configureTestingModule({
    providers: [
      { provide: I18nService, useValue: createI18nFake() },
      provideHttpClient(withXhr()),
      provideHttpClientTesting(),
      { provide: NetworkService, useValue: { wsMessages$: new Subject<unknown>(), isNetworkAvailable$$: signal(true) } },
      { provide: SyncEngineService, useValue: { addOperation } },
      { provide: LocalStorageService, useValue: { getUserScoped: () => null, setUserScoped: vi.fn() } },
      { provide: AuthService, useValue: { sessionState$$: signal(AuthSessionState.Unknown) } },
      { provide: NotificationService, useValue: { addNotification: vi.fn() } },
      { provide: IndexedDbCacheService, useValue: { setDay: vi.fn(() => Promise.resolve()) } },
      { provide: FoodCatalogueService, useValue: { catalogue$$: signal({}) } },
      { provide: FoodPersonalKcalsService, useValue: { personalKcals$$: signal({}) } },
      { provide: FoodSettingsService, useValue: { reset: vi.fn(), height$$: signal(null) } },
    ],
  });
  return { service: TestBed.inject(FoodDiaryService), httpMock: TestBed.inject(HttpTestingController), addOperation };
}

const isDiaryRequest = (request: HttpRequest<unknown>) => request.url.startsWith('/api/food/diary-full-update');

describe('FoodDiaryService.ensureTodaySegmentLoaded', () => {
  it('awaits the fetch that is already in flight instead of starting another', async () => {
    const { service, httpMock } = setup();
    const first = service.ensureTodaySegmentLoaded();
    const second = service.ensureTodaySegmentLoaded();
    let secondSettled = false;
    void second.then(() => (secondSettled = true));

    const request = httpMock.expectOne(isDiaryRequest);
    await Promise.resolve();
    expect(secondSettled).toBe(false);
    request.flush({});

    expect(await Promise.all([first, second])).toEqual([true, true]);
  });

  it('tells that today has not landed when the fetch fails', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const { service, httpMock } = setup();
    const loaded = service.ensureTodaySegmentLoaded();

    httpMock.expectOne(isDiaryRequest).flush(null, { status: 502, statusText: 'Bad Gateway' });

    expect(await loaded).toBe(false);
  });
});

const entry: DiaryEntry = {
  id: 0,
  dateISO: '2026-10-30',
  foodCatalogueId: 5,
  foodWeight: 80,
  kcals: 0,
  history: [{ action: HistoryEntryAction.INIT, value: 80 }],
};

describe('FoodDiaryService.createDiaryEntry search query', () => {
  it('sends the query to the server next to the entry', async () => {
    const { service, addOperation } = setup();

    await service.createDiaryEntry(entry, 'конфеты');

    expect(addOperation).toHaveBeenCalledWith(
      expect.objectContaining({
        type: SyncOperationType.CREATE,
        endpoint: '/api/food/diary/',
        data: { ...entry, searchQuery: 'конфеты' },
      }),
    );
  });

  it.each([null, ''])('sends the entry alone when the query is %j', async (searchQuery) => {
    const { service, addOperation } = setup();

    await service.createDiaryEntry(entry, searchQuery);

    expect(addOperation).toHaveBeenCalledWith(expect.objectContaining({ data: entry }));
  });

  it('leaves the entry itself without the query', async () => {
    const { service } = setup();

    await service.createDiaryEntry(entry, 'конфеты');

    expect(entry).not.toHaveProperty('searchQuery');
  });
});
