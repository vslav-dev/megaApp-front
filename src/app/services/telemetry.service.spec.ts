import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Event as RouterEvent, NavigationEnd, NavigationStart, Router } from '@angular/router';
import { DeviceInfoService } from '@app/services/device-info.service';
import { LocalStorageService } from '@app/services/local-storage.service';
import buildInfo from '@assets/build-info.json';
import { Subject } from 'rxjs';
import { TelemetryService } from './telemetry.service';

const EVENTS_URL = '/api/ingest/telemetry';
const BATCH_WINDOW_MS = 60 * 1000;
// what the intake answers when it has stored everything; the service only needs the status
const ANSWER_STORED_ALL = { received: 1, stored: 1, rejected: [] };

// `savedQueue` — what the user's local storage already holds from an earlier visit
function setup(savedQueue: unknown = null, routerUrl = '/money') {
  const routerEvents = new Subject<RouterEvent>();
  const routerFake: Pick<Router, 'url' | 'events'> = { url: routerUrl, events: routerEvents };
  const deviceInfoFake: Pick<DeviceInfoService, 'getDevicePlatform' | 'isMobileDevice$$' | 'isPhone$$' | 'isTouch$$' | 'isCompact$$'> = {
    getDevicePlatform: () => 'desktop',
    isMobileDevice$$: (() => false) as DeviceInfoService['isMobileDevice$$'],
    isPhone$$: (() => false) as DeviceInfoService['isPhone$$'],
    isTouch$$: (() => false) as DeviceInfoService['isTouch$$'],
    isCompact$$: (() => false) as DeviceInfoService['isCompact$$'],
  };
  const localStorageFake: Pick<LocalStorageService, 'getUserScoped' | 'setUserScoped'> = {
    getUserScoped: (() => savedQueue) as LocalStorageService['getUserScoped'],
    setUserScoped: vi.fn(),
  };

  TestBed.configureTestingModule({
    providers: [
      provideHttpClient(),
      provideHttpClientTesting(),
      { provide: Router, useValue: routerFake },
      { provide: DeviceInfoService, useValue: deviceInfoFake },
      { provide: LocalStorageService, useValue: localStorageFake },
    ],
  });

  return {
    service: TestBed.inject(TelemetryService),
    httpMock: TestBed.inject(HttpTestingController),
    routerEvents,
  };
}

interface RequestBody {
  events: {
    id: string;
    stream: string;
    at: number;
    data: { operation: string; message?: string; attributes?: Record<string, unknown>; [field: string]: unknown };
  }[];
  dropped: number;
}

describe('TelemetryService — batching window', () => {
  afterEach(() => vi.useRealTimers());

  it('sends the first event into an empty queue immediately, as its own batch', () => {
    const { service, httpMock } = setup();

    service.record('app.route_ready', 12);

    const request = httpMock.expectOne(EVENTS_URL);
    const body = request.request.body as RequestBody;
    expect(body.events).toHaveLength(1);
    expect(body.events[0]?.data.operation).toBe('app.route_ready');
    request.flush(ANSWER_STORED_ALL);
    httpMock.verify();
  });

  it('accumulates further events during the window and flushes them together when it closes', async () => {
    vi.useFakeTimers();
    const { service, httpMock } = setup();

    service.record('app.a', 1);
    httpMock.expectOne(EVENTS_URL).flush(ANSWER_STORED_ALL);

    service.record('app.b', 2);
    service.record('app.c', 3);
    httpMock.expectNone(EVENTS_URL);

    await vi.advanceTimersByTimeAsync(BATCH_WINDOW_MS);

    const request = httpMock.expectOne(EVENTS_URL);
    const body = request.request.body as RequestBody;
    expect(body.events.map((event) => event.data.operation)).toEqual(['app.b', 'app.c']);
    request.flush(ANSWER_STORED_ALL);
    httpMock.verify();
  });

  it('keeps a batch queued and retries it after the window on a 5xx response', async () => {
    vi.useFakeTimers();
    const { service, httpMock } = setup();

    service.record('app.a', 1);
    httpMock.expectOne(EVENTS_URL).flush(null, { status: 500, statusText: 'Server Error' });

    await vi.advanceTimersByTimeAsync(BATCH_WINDOW_MS);

    const retry = httpMock.expectOne(EVENTS_URL);
    expect((retry.request.body as RequestBody).events).toHaveLength(1);
    retry.flush(ANSWER_STORED_ALL);
    httpMock.verify();
  });

  it('drops a batch without retrying it after a 4xx response', async () => {
    vi.useFakeTimers();
    const { service, httpMock } = setup();

    service.record('app.a', 1);
    httpMock.expectOne(EVENTS_URL).flush(null, { status: 400, statusText: 'Bad Request' });

    await vi.advanceTimersByTimeAsync(BATCH_WINDOW_MS);
    httpMock.expectNone(EVENTS_URL);
  });

  it('drains an oversized backlog across chunks, sending the next chunk right after the previous succeeds', () => {
    const { service, httpMock } = setup();
    // ~220 KB attribute string per event: two fit under the 512 KB chunk cap, a third pushes it over.
    const pad = 'x'.repeat(220_000);

    // 'a' is the trigger event, sent alone and immediately — that's unavoidable and not what's
    // under test here. What matters is how the backlog queued behind it gets chunked.
    service.record('app.a', 0, {});
    const first = httpMock.expectOne(EVENTS_URL);
    expect((first.request.body as RequestBody).events).toHaveLength(1);

    // Queued while the first request is still in flight.
    service.record('app.b', 1, { pad });
    service.record('app.c', 2, { pad });
    service.record('app.d', 3, { pad });
    httpMock.expectNone(EVENTS_URL);

    first.flush(ANSWER_STORED_ALL);

    // Draining continues immediately (no waiting for the window) — chunked to stay under the cap.
    const second = httpMock.expectOne(EVENTS_URL);
    expect((second.request.body as RequestBody).events.map((event) => event.data.operation)).toEqual([
      'app.b',
      'app.c',
    ]);
    second.flush(ANSWER_STORED_ALL);

    const third = httpMock.expectOne(EVENTS_URL);
    expect((third.request.body as RequestBody).events.map((event) => event.data.operation)).toEqual(['app.d']);
    third.flush(ANSWER_STORED_ALL);
    httpMock.verify();
  });

  it('stops draining on a mid-backlog 5xx and waits the full window before retrying, instead of looping', async () => {
    vi.useFakeTimers();
    const { service, httpMock } = setup();
    const pad = 'x'.repeat(220_000);

    service.record('app.a', 0, {});
    const first = httpMock.expectOne(EVENTS_URL);
    service.record('app.b', 1, { pad });
    service.record('app.c', 2, { pad });
    first.flush(ANSWER_STORED_ALL);

    const second = httpMock.expectOne(EVENTS_URL);
    expect((second.request.body as RequestBody).events.map((event) => event.data.operation)).toEqual([
      'app.b',
      'app.c',
    ]);
    second.flush(null, { status: 500, statusText: 'Server Error' });

    // No immediate re-attempt right after the failure.
    httpMock.expectNone(EVENTS_URL);

    // Still nothing just before the window elapses.
    await vi.advanceTimersByTimeAsync(BATCH_WINDOW_MS - 1000);
    httpMock.expectNone(EVENTS_URL);

    await vi.advanceTimersByTimeAsync(1000);
    const retry = httpMock.expectOne(EVENTS_URL);
    expect((retry.request.body as RequestBody).events.map((event) => event.data.operation)).toEqual(['app.b', 'app.c']);
    retry.flush(ANSWER_STORED_ALL);
    httpMock.verify();
  });
});

describe('TelemetryService — error rate limiting', () => {
  afterEach(() => vi.useRealTimers());

  it('suppresses an identical repeated error and reports the suppressed count once the limit passes', async () => {
    vi.useFakeTimers();
    const { service, httpMock } = setup();

    service.logError(new Error('boom'));
    const first = httpMock.expectOne(EVENTS_URL);
    expect((first.request.body as RequestBody).events).toHaveLength(1);
    first.flush(ANSWER_STORED_ALL);

    // Same signature, well within the 10s rate-limit window: suppressed, not sent.
    service.logError(new Error('boom'));
    httpMock.expectNone(EVENTS_URL);

    // Past the rate-limit window: goes through again, carrying the suppressed count.
    await vi.advanceTimersByTimeAsync(11 * 1000);
    service.logError(new Error('boom'));

    await vi.advanceTimersByTimeAsync(BATCH_WINDOW_MS);
    const request = httpMock.expectOne(EVENTS_URL);
    const body = request.request.body as RequestBody;
    expect(body.events[0]?.data.attributes?.['suppressedRepeats']).toBe(1);
    request.flush(ANSWER_STORED_ALL);
    httpMock.verify();
  });
});

describe('TelemetryService — global error listeners', () => {
  // Without a zone, errors thrown in timers and rejected promises reach only the window, so the service listens there itself.
  function expectRecorded(event: Event, operation: string): void {
    const { httpMock } = setup();

    window.dispatchEvent(event);

    const request = httpMock.expectOne(EVENTS_URL);
    expect((request.request.body as RequestBody).events[0]?.data.operation).toBe(operation);
    request.flush(ANSWER_STORED_ALL);
    httpMock.verify();
  }

  it('records an uncaught window error as error.window', () => {
    expectRecorded(new ErrorEvent('error', { error: new Error('timer boom'), message: 'timer boom' }), 'error.window');
  });

  it('records an unhandled promise rejection as error.unhandled_rejection', () => {
    const rejection = Object.assign(new Event('unhandledrejection'), { reason: new Error('lost promise') });
    expectRecorded(rejection, 'error.unhandled_rejection');
  });
});

describe('TelemetryService — the intake envelope', () => {
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('wraps an event as id / stream / at / data, keeping the rest of the event inside data', () => {
    vi.spyOn(Date, 'now').mockReturnValue(1_790_000_000_000);
    const { service, httpMock } = setup();

    service.record('money.chart_render', 12, { points: 3 });

    const request = httpMock.expectOne(EVENTS_URL);
    const body = request.request.body as RequestBody;
    const [event] = body.events;
    if (!event) throw new Error('Expected one telemetry event');
    expect(event.id).toMatch(/:1$/);
    expect(event.stream).toBe('money');
    expect(event.at).toBe(1_790_000_000_000);
    expect(event.data.operation).toBe('money.chart_render');
    expect(event.data.attributes).toEqual({ points: 3 });
    expect(event.data['build']).toBe(buildInfo.commitHash);
    expect(event.data).not.toHaveProperty('eventId');
    expect(event.data).not.toHaveProperty('timestampMs');
    expect(body.dropped).toBe(0);
    request.flush(ANSWER_STORED_ALL);
    httpMock.verify();
  });

  it.each([
    ['app.route_ready', 'app'],
    ['food.screen_ready', 'food'],
    ['metrics.dashboard_model', 'metrics'],
    ['error.window', 'error'],
    ['plain', 'plain'],
    ['Weird Name.x', 'misc'],
    ['', 'misc'],
  ])('puts the operation %j into the stream %j', (operation, stream) => {
    const { service, httpMock } = setup();

    service.record(operation, 1);

    const request = httpMock.expectOne(EVENTS_URL);
    expect((request.request.body as RequestBody).events[0]?.stream).toBe(stream);
    request.flush(ANSWER_STORED_ALL);
    httpMock.verify();
  });

  it('sends events queued before the move, and the lost count, in the new form', () => {
    const queuedBefore = {
      eventId: 'old-session:7',
      timestampMs: 1_700_000_000_000,
      sessionId: 'old-session',
      operation: 'food.screen_ready',
      route: '/food',
      device: {},
    };
    const { service, httpMock } = setup({ events: [queuedBefore], dropped: 5, nextSequence: 8 });

    service.record('app.a', 1);

    const request = httpMock.expectOne(EVENTS_URL);
    const body = request.request.body as RequestBody;
    expect(body.dropped).toBe(5);
    expect(body.events.map((event) => [event.id, event.stream, event.at])).toEqual([
      ['old-session:7', 'food', 1_700_000_000_000],
      [expect.stringMatching(/:8$/), 'app', expect.any(Number)],
    ]);
    request.flush(ANSWER_STORED_ALL);
    httpMock.verify();
  });

  it('warns about events the intake rejected and does not retry them', async () => {
    vi.useFakeTimers();
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const { service, httpMock } = setup();

    service.record('app.a', 1);
    httpMock
      .expectOne(EVENTS_URL)
      .flush({ received: 1, stored: 0, rejected: [{ index: 0, code: 'bad_data', message: 'data must be an object' }] });

    expect(warn).toHaveBeenCalledOnce();
    await vi.advanceTimersByTimeAsync(BATCH_WINDOW_MS);
    httpMock.expectNone(EVENTS_URL);
  });

  it('closes a chunk on a 404 too: a source the backend no longer serves must not keep the queue growing', async () => {
    vi.useFakeTimers();
    const { service, httpMock } = setup();

    service.record('app.a', 1);
    httpMock.expectOne(EVENTS_URL).flush(null, { status: 404, statusText: 'Not Found' });

    await vi.advanceTimersByTimeAsync(BATCH_WINDOW_MS);
    httpMock.expectNone(EVENTS_URL);
  });

  it('sends the same envelope with sendBeacon when the page is hidden for good', async () => {
    const sendBeacon = vi.fn().mockReturnValue(true);
    Object.defineProperty(navigator, 'sendBeacon', { value: sendBeacon, configurable: true });
    const { service, httpMock } = setup();

    service.record('app.beacon_probe', 1); // sent at once; its answer has not come yet
    window.dispatchEvent(new Event('pagehide'));

    const sent = sendBeacon.mock.calls.filter(([url]) => url === EVENTS_URL);
    expect(sent.length).toBeGreaterThan(0);
    const bodies = await Promise.all(sent.map(([, blob]) => readBlob(blob as Blob)));
    const mine = bodies
      .map((text) => JSON.parse(text) as RequestBody)
      .filter((body) => body.events.some((event) => event.data.operation === 'app.beacon_probe'));
    expect(mine).toHaveLength(1);
    expect(mine[0]?.events[0]).toMatchObject({ stream: 'app', data: { operation: 'app.beacon_probe' } });

    httpMock.expectOne(EVENTS_URL).flush(ANSWER_STORED_ALL);
    delete (navigator as { sendBeacon?: unknown }).sendBeacon;
  });
});

function readBlob(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error ?? new Error('Failed to read the blob'));
    reader.readAsText(blob);
  });
}

describe('TelemetryService — route attribution', () => {
  it('attributes an event to the path only, without the query or fragment', () => {
    const { service, httpMock } = setup(null, '/food?products=12,45#top');

    service.record('food.screen_ready', 1);

    const request = httpMock.expectOne(EVENTS_URL);
    expect((request.request.body as RequestBody).events[0]?.data['route']).toBe('/food');
    request.flush(ANSWER_STORED_ALL);
    httpMock.verify();
  });
});

describe('TelemetryService — queue limit', () => {
  it('keeps the newest 300 events and reports how many older ones were lost', () => {
    const queued = Array.from({ length: 300 }, (_, index) => ({
      eventId: `old-session:${index}`,
      timestampMs: 1_700_000_000_000,
      operation: 'app.queued',
    }));
    const { service, httpMock } = setup({ events: queued, dropped: 5, nextSequence: 1000 });

    service.record('app.newest', 1);

    const request = httpMock.expectOne(EVENTS_URL);
    const body = request.request.body as RequestBody;
    expect(body.events).toHaveLength(300);
    expect(body.events[0]?.id).toBe('old-session:1');
    expect(body.events.at(-1)?.data.operation).toBe('app.newest');
    expect(body.dropped).toBe(6);
    request.flush(ANSWER_STORED_ALL);
    httpMock.verify();
  });
});

describe('TelemetryService — measuring up to the paint', () => {
  function setVisibility(state: DocumentVisibilityState): void {
    vi.spyOn(document, 'visibilityState', 'get').mockReturnValue(state);
    document.dispatchEvent(new Event('visibilitychange'));
  }

  afterEach(() => vi.restoreAllMocks());

  it('records a measurement made while the tab stayed visible', async () => {
    vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('visible');
    const { service } = setup();
    const record = vi.spyOn(service, 'record').mockImplementation(() => undefined);

    await service.recordAfterPaint('app.a', performance.now());

    expect(record).toHaveBeenCalledOnce();
  });

  it('drops a measurement when the tab was hidden at any moment of it', async () => {
    vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('visible');
    const { service } = setup();
    const record = vi.spyOn(service, 'record').mockImplementation(() => undefined);
    const startedAt = performance.now() - 1;

    setVisibility('hidden');
    await service.recordAfterPaint('app.still_hidden', startedAt);
    setVisibility('visible');
    await service.recordAfterPaint('app.visible_again', startedAt);

    expect(record).not.toHaveBeenCalled();
  });
});

describe('TelemetryService — browser performance entries', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('records only noticeable stalls, and one event per click or key press', () => {
    let deliver: (entries: Partial<PerformanceEventTiming>[]) => void = () => undefined;
    vi.stubGlobal(
      'PerformanceObserver',
      class {
        public constructor(callback: (list: { getEntries: () => unknown[] }) => void) {
          deliver = (entries) => callback({ getEntries: () => entries });
        }
        public observe(): void {}
      },
    );
    const { service } = setup();
    const record = vi.spyOn(service, 'record').mockImplementation(() => undefined);
    // The observer starts after the first render.
    TestBed.tick();

    deliver([
      { entryType: 'longtask', duration: 199, startTime: 1 },
      { entryType: 'longtask', duration: 200, startTime: 2 },
      { entryType: 'event', name: 'pointerover', duration: 900, interactionId: 0 },
      { entryType: 'event', name: 'click', duration: 120, interactionId: 6 },
      { entryType: 'event', name: 'pointerup', duration: 300, interactionId: 7 },
      { entryType: 'event', name: 'click', duration: 300, interactionId: 7 },
      { entryType: 'event', name: 'keydown', duration: 250, interactionId: 8 },
    ]);

    expect(record.mock.calls).toEqual([
      ['app.long_task', 200, { startMs: 2 }],
      ['app.interaction_delay', 300, { name: 'pointerup' }],
      ['app.interaction_delay', 250, { name: 'keydown' }],
    ]);
  });
});

describe('TelemetryService — route timing', () => {
  it('times a navigation only when it changes the path', async () => {
    const { service, routerEvents } = setup();
    const record = vi.spyOn(service, 'record').mockImplementation(() => undefined);
    // The router subscription starts after the first render.
    TestBed.tick();

    const navigate = (id: number, url: string): void => {
      routerEvents.next(new NavigationStart(id, url));
      routerEvents.next(new NavigationEnd(id, url, url));
    };
    navigate(1, '/food');
    navigate(2, '/food?products=1,2');
    navigate(3, '/money');

    await vi.waitFor(() => {
      const timedRoutes = record.mock.calls
        .filter(([operation]) => operation === 'app.route_ready')
        .map(([, , attributes]) => attributes?.['route']);
      expect(timedRoutes).toEqual(['/food', '/money']);
    });
  });
});
