import { provideHttpClient, withXhr } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting, TestRequest } from '@angular/common/http/testing';
import { ApplicationRef, computed, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { AuthService, AuthSessionState } from '@app/services/auth.service';
import { IndexedDbCacheService } from '@app/services/indexed-db-cache.service';
import { NetworkService } from '@app/services/network.service';
import { catalogText, metricFixture } from '@app/testing/metrics-catalog.fake';
import { Subject } from 'rxjs';
import { MetricsCatalogService } from './metrics-catalog.service';

const CATALOG_URL = '/api/metrics/catalog';

// A catalog that names bot/orders with the given label.
function catalogWithLabel(label: string): string {
  const orders = metricFixture('orders', { label: { en: label, ru: label } });
  return catalogText({ services: [{ service: 'bot', metrics: [orders] }] });
}

function setup(browserCopy: Promise<string | null> = Promise.resolve(null)) {
  const sessionState$$ = signal<AuthSessionState>(AuthSessionState.Authenticated);
  const connected$ = new Subject<void>();
  const cache = { get: vi.fn(() => browserCopy), set: vi.fn(() => Promise.resolve()) };
  TestBed.configureTestingModule({
    providers: [
      provideHttpClient(withXhr()),
      provideHttpClientTesting(),
      { provide: IndexedDbCacheService, useValue: cache },
      { provide: NetworkService, useValue: { connected$ } },
      {
        provide: AuthService,
        useValue: {
          sessionState$$,
          isAuthenticated$$: computed(() => sessionState$$() === AuthSessionState.Authenticated),
          ensureBootstrapped: () => Promise.resolve(),
        },
      },
    ],
  });
  const service = TestBed.inject(MetricsCatalogService);
  const httpMock = TestBed.inject(HttpTestingController);
  return {
    service,
    httpMock,
    cache,
    connected$,
    sessionState$$,
    shownLabel: () => service.catalog$$().metric('bot', 'orders').label.en,
    // Opens the page: the first request goes out on the next timer tick.
    open: () => {
      const subscription = service.keepFresh().subscribe();
      vi.advanceTimersByTime(0);
      return subscription;
    },
    request: (): TestRequest => httpMock.expectOne(CATALOG_URL),
  };
}

describe('MetricsCatalogService', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => {
    TestBed.inject(HttpTestingController).verify();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('shows technical names until the server answers, then the names, and keeps a copy', () => {
    const { shownLabel, open, request, cache } = setup();
    expect(shownLabel()).toBe('orders');

    open();
    const text = catalogWithLabel('Orders');
    request().flush(text);

    expect(shownLabel()).toBe('Orders');
    expect(cache.set).toHaveBeenCalledExactlyOnceWith('metrics_catalog', text);
  });

  it('has the browser copy in place before the page opens, then the newer answer', async () => {
    const { service, shownLabel, open, request } = setup(Promise.resolve(catalogWithLabel('Copy')));
    await service.restore();
    expect(shownLabel()).toBe('Copy');

    open();
    request().flush(catalogWithLabel('Server'));
    expect(shownLabel()).toBe('Server');
  });

  it('opens the page without the copy when the browser storage hangs, and uses the copy later', async () => {
    let finishReading: (text: string) => void = () => undefined;
    const { service, shownLabel } = setup(new Promise((resolve) => (finishReading = resolve)));
    const restored = service.restore();
    await vi.advanceTimersByTimeAsync(500);
    await restored;
    expect(shownLabel()).toBe('orders');

    finishReading(catalogWithLabel('Copy'));
    await vi.advanceTimersByTimeAsync(0);
    expect(shownLabel()).toBe('Copy');
  });

  it('does not replace the answer of the server with a copy that was read later', async () => {
    let finishReading: (text: string) => void = () => undefined;
    const { service, shownLabel, open, request } = setup(new Promise((resolve) => (finishReading = resolve)));
    void service.restore();
    await vi.advanceTimersByTimeAsync(500);
    open();
    request().flush(catalogWithLabel('Server'));

    finishReading(catalogWithLabel('Copy'));
    await vi.advanceTimersByTimeAsync(0);
    expect(shownLabel()).toBe('Server');
  });

  it.each([
    ['cannot be read', () => Promise.reject(new Error('blocked'))],
    ['is broken', () => Promise.resolve('{"services":')],
  ])('works without the browser copy when it %s', async (_case, copy) => {
    const { service, shownLabel, open, request } = setup(copy());
    await service.restore();
    expect(shownLabel()).toBe('orders');

    open();
    request().flush(catalogWithLabel('Server'));
    expect(shownLabel()).toBe('Server');
  });

  it('changes nothing when the same catalog comes again', () => {
    const { service, open, request, cache } = setup();
    open();
    request().flush(catalogWithLabel('Orders'));
    const shown = service.catalog$$();

    vi.advanceTimersByTime(60_000);
    request().flush(catalogWithLabel('Orders'));

    expect(service.catalog$$()).toBe(shown);
    expect(cache.set).toHaveBeenCalledTimes(1);
  });

  it.each([
    ['the server is down', (failing: TestRequest) => failing.flush('', { status: 502, statusText: 'Bad Gateway' })],
    ['the network is down', (failing: TestRequest) => failing.error(new ProgressEvent('error'))],
    ['the answer is not a catalog', (failing: TestRequest) => failing.flush('<!doctype html>')],
  ])('keeps the current catalog when %s and asks again a minute later', (_case, fail) => {
    const { shownLabel, open, request, cache } = setup();
    open();
    request().flush(catalogWithLabel('Orders'));

    vi.advanceTimersByTime(60_000);
    fail(request());
    expect(shownLabel()).toBe('Orders');
    expect(cache.set).toHaveBeenCalledTimes(1);

    vi.advanceTimersByTime(60_000);
    request().flush(catalogWithLabel('Newer'));
    expect(shownLabel()).toBe('Newer');
  });

  it('gives up a request that hangs, so the next one can go', () => {
    const { shownLabel, open, request } = setup();
    open();
    const hanging = request();

    vi.advanceTimersByTime(30_000);
    expect(hanging.cancelled).toBe(true);

    vi.advanceTimersByTime(30_000);
    request().flush(catalogWithLabel('Orders'));
    expect(shownLabel()).toBe('Orders');
  });

  it('asks again on reconnect, on return to the tab and by hand, one request at a time', () => {
    const { service, httpMock, open, request, connected$ } = setup();
    open();
    connected$.next();
    service.refresh();
    request().flush(catalogWithLabel('Orders'));

    for (const occasion of [
      () => connected$.next(),
      () => document.dispatchEvent(new Event('visibilitychange')),
      () => service.refresh(),
    ]) {
      httpMock.expectNone(CATALOG_URL);
      occasion();
      request().flush(catalogWithLabel('Orders'));
    }
  });

  it('is silent while the tab is hidden and after the page is closed', () => {
    const { httpMock, open, request } = setup();
    const page = open();
    request().flush(catalogWithLabel('Orders'));

    const visibility = vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('hidden');
    vi.advanceTimersByTime(180_000);
    httpMock.expectNone(CATALOG_URL);

    visibility.mockReturnValue('visible');
    document.dispatchEvent(new Event('visibilitychange'));
    const last = request();
    page.unsubscribe();
    expect(last.cancelled).toBe(true);
    vi.advanceTimersByTime(180_000);
    httpMock.expectNone(CATALOG_URL);
  });

  it('forgets the catalog on logout and ignores an answer that comes after it', () => {
    const { shownLabel, open, request, sessionState$$, cache } = setup();
    open();
    request().flush(catalogWithLabel('Orders'));
    vi.advanceTimersByTime(60_000);
    const late = request();

    sessionState$$.set(AuthSessionState.Guest);
    TestBed.inject(ApplicationRef).tick();
    expect(shownLabel()).toBe('orders');

    late.flush(catalogWithLabel('Late'));
    expect(shownLabel()).toBe('orders');
    expect(cache.set).toHaveBeenCalledTimes(1);
  });
});
