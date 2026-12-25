import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { signal, WritableSignal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { AuthService, AuthSessionState } from '@app/services/auth.service';
import { DeviceInfoService } from '@app/services/device-info.service';
import { I18nService } from '@app/services/i18n.service';
import { LocalStorageService } from '@app/services/local-storage.service';
import { MetricCardExpansionService } from '@app/services/metric-card-expansion.service';
import { MetricsCatalogService } from '@app/services/metrics-catalog.service';
import { MetricsHealthService } from '@app/services/metrics-health.service';
import { MetricsSettingsService } from '@app/services/metrics-settings.service';
import { MetricsService } from '@app/services/metrics.service';
import { NetworkService } from '@app/services/network.service';
import { NotificationService } from '@app/services/notification.service';
import { SyncEngineService } from '@app/services/sync-engine.service';
import { DICTIONARIES } from '@app/shared/i18n/dictionaries';
import { Language } from '@app/shared/i18n/language';
import { MetricsCatalog } from '@app/shared/metrics-catalog';
import { COMPOSITE_SERVICE_KEY, MetricPoint, MetricsScopeEntry } from '@app/shared/types';
import { catalogFixture, createMetricsCatalogFake, EN_RU, metricFixture } from '@app/testing/metrics-catalog.fake';
import { Subject } from 'rxjs';
import { MetricsDashboard } from './metrics-dashboard';

const NOW_ISO = '2026-01-10T12:30:30.000Z';
const NOW_MINUTE = Date.parse('2026-01-10T12:30:00.000Z') / 1000;

interface SetupOptions {
  catalog?: MetricsCatalog;
  selection?: Record<string, Record<string, number>>;
}

function setup({ catalog, selection = {} }: SetupOptions = {}) {
  const setScope = vi.fn<(scope: MetricsScopeEntry[]) => void>();
  const catalogFake = createMetricsCatalogFake(catalog);
  const live$$ = signal<Record<string, string[]>>({});
  const language$$ = signal<Language>(Language.En);
  const series = new Map<string, WritableSignal<MetricPoint[]>>();
  const seriesFor = (service: string, name: string, granularity: string) => {
    const key = `${granularity}:${service}:${name}`;
    let points$$ = series.get(key);
    if (!points$$) {
      points$$ = signal<MetricPoint[]>([]);
      series.set(key, points$$);
    }
    return points$$;
  };
  TestBed.configureTestingModule({
    providers: [
      provideHttpClient(),
      provideHttpClientTesting(),
      { provide: I18nService, useValue: { t$$: signal(DICTIONARIES[Language.En]), language$$ } },
      { provide: DeviceInfoService, useValue: { isCompact$$: signal(false) } },
      { provide: MetricCardExpansionService, useValue: {} },
      { provide: MetricsCatalogService, useValue: catalogFake },
      {
        provide: MetricsHealthService,
        useValue: {
          services$$: () => Object.keys(live$$()).map((service) => ({ service, severity: 'ok' })),
          liveMetricNames: (service: string) => live$$()[service] ?? [],
        },
      },
      {
        provide: MetricsService,
        useValue: {
          isRefreshing$$: signal(false),
          knownServices$$: signal(new Set()),
          seriesFor,
          setScope,
          unsubscribe: vi.fn(),
          clearCache: vi.fn(),
        },
      },
      // The settings service is real: what the cards write is what the Save button sends.
      {
        provide: LocalStorageService,
        useValue: {
          get: () => null,
          set: vi.fn(),
          getUserScoped: (key: string) =>
            key === 'settings_metrics'
              ? {
                  dashboardSelection: selection,
                  dashboardServiceSelection: Object.fromEntries(Object.keys(selection).map((service) => [service, 1])),
                }
              : null,
          setUserScoped: vi.fn(),
        },
      },
      { provide: NetworkService, useValue: { wsMessages$: new Subject() } },
      { provide: NotificationService, useValue: { showSyncError: vi.fn() } },
      { provide: SyncEngineService, useValue: { addOperation: vi.fn() } },
      {
        provide: AuthService,
        useValue: { sessionState$$: signal(AuthSessionState.Unknown), sessionGeneration$$: signal(0) },
      },
    ],
  });
  // Only the class is under test here: the template pulls in the charts and half of the ui-kit.
  TestBed.overrideComponent(MetricsDashboard, { set: { template: '', imports: [] } });
  const fixture = TestBed.createComponent(MetricsDashboard);
  fixture.detectChanges();
  const dashboard = fixture.componentInstance;

  const dashboardCards = () => dashboard['dashboardRows$$']().flatMap(({ cards }) => cards);
  return {
    dashboard,
    catalogFake,
    live$$,
    language$$,
    settings: TestBed.inject(MetricsSettingsService),
    httpMock: TestBed.inject(HttpTestingController),
    addPoint: (service: string, name: string, bucket: number, value: number) =>
      seriesFor(service, name, 'minute').update((points) => [
        ...points,
        { service, name, granularity: 'minute', bucket, value },
      ]),
    openPanel: (panel: string) => {
      dashboard['expandedPanel$$'].set(panel);
      fixture.detectChanges();
    },
    dashboardCards,
    shownNames: () => dashboardCards().map((card) => card.technicalName),
    shownGroups: () =>
      dashboard['expandedServiceGroups$$']().map(({ label, cards }) => [label, cards.map((card) => card.technicalName)]),
    // How many different scopes have been asked for, and the last one.
    requested: () => {
      fixture.detectChanges();
      return { times: setScope.mock.calls.length, scope: setScope.mock.lastCall?.[0] };
    },
  };
}

function firstCard(cards: ReturnType<ReturnType<typeof setup>['dashboardCards']>) {
  const [card] = cards;
  if (!card) throw new Error('no card');
  return card;
}

const TWO_SUMS = catalogFixture({
  services: [
    { service: 'v1', metrics: [metricFixture('cash', { unit: 'money' })] },
    { service: 'v2', metrics: [metricFixture('cash', { unit: 'money' }), metricFixture('orders')] },
  ],
  composites: [
    {
      id: 'all_cash',
      sources: [
        { service: 'v1', metric: 'cash' },
        { service: 'v2', metric: 'cash' },
      ],
      adjustments: [{ since: NOW_MINUTE - 90, add: 500 }],
    },
    { id: 'all_orders', label: EN_RU('All orders'), sources: [{ service: 'v2', metric: 'orders' }] },
  ],
});

describe('MetricsDashboard', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(NOW_ISO));
  });
  afterEach(() => vi.useRealTimers());

  describe('composite cards', () => {
    it('shows only the selected sums, in their order, and loads only their metrics', () => {
      const { shownNames, requested } = setup({
        catalog: TWO_SUMS,
        selection: { [COMPOSITE_SERVICE_KEY]: { all_cash: 2, all_orders: 1 } },
      });

      expect(shownNames()).toEqual(['all_orders', 'all_cash']);
      expect(requested().scope).toEqual([
        { service: 'v1', metricNames: ['cash'] },
        { service: 'v2', metricNames: ['cash', 'orders'] },
      ]);
    });

    it('takes an unchecked sum off the dashboard and sends the new selection on save', async () => {
      const { dashboard, settings, httpMock, shownNames, requested } = setup({
        catalog: TWO_SUMS,
        selection: { [COMPOSITE_SERVICE_KEY]: { all_cash: 1, all_orders: 2 } },
      });
      expect(settings.isDirty$$()).toBe(false);

      dashboard['toggleDashboardMetric'](COMPOSITE_SERVICE_KEY, 'all_cash', false);

      expect(shownNames()).toEqual(['all_orders']);
      expect(requested().scope).toEqual([{ service: 'v2', metricNames: ['orders'] }]);
      expect(settings.isDirty$$()).toBe(true);

      const saved = settings.saveNow();
      const request = httpMock.expectOne('/api/settings/metrics');
      expect(request.request.body.dashboardSelection).toEqual({ [COMPOSITE_SERVICE_KEY]: { all_orders: 2 } });
      request.flush(null);
      await saved;
      expect(settings.isDirty$$()).toBe(false);
    });

    it('offers every sum on its own panel, checked only if selected', () => {
      const { dashboard, openPanel } = setup({
        catalog: TWO_SUMS,
        selection: { [COMPOSITE_SERVICE_KEY]: { all_orders: 1 } },
      });
      openPanel(COMPOSITE_SERVICE_KEY);

      const cards = dashboard['compositeGroups$$']().flatMap((group) => group.cards);

      expect(cards.map(({ technicalName, isDashboardEnabled }) => [technicalName, isDashboardEnabled])).toEqual([
        ['all_cash', false],
        ['all_orders', true],
      ]);
      expect(cards.map(({ label }) => label)).toEqual(['Σ Label cash', 'Σ All orders']);
      expect(cards[0]?.description).toContain('v1 + v2');
    });

    it('ignores a saved sum that is no longer in the catalog, but keeps its place until there is one', () => {
      const { catalogFake, shownNames } = setup({
        selection: { [COMPOSITE_SERVICE_KEY]: { gone: 1, all_orders: 2 } },
      });
      expect(shownNames()).toEqual(['gone', 'all_orders']);

      catalogFake.catalog$$.set(TWO_SUMS);
      expect(shownNames()).toEqual(['all_orders']);
    });

    it('counts a source without data as 0 and adds an adjustment from its moment on', () => {
      const { dashboardCards, addPoint } = setup({
        catalog: TWO_SUMS,
        selection: { [COMPOSITE_SERVICE_KEY]: { all_cash: 1 } },
      });
      addPoint('v1', 'cash', NOW_MINUTE - 180, 10);
      addPoint('v2', 'cash', NOW_MINUTE - 180, 5);
      addPoint('v2', 'cash', NOW_MINUTE - 120, 7);
      addPoint('v2', 'cash', NOW_MINUTE - 60, 8);

      const card = firstCard(dashboardCards());
      expect(card.fullWidthDisplay().scalePoints.map(({ value }) => value)).toEqual([15, 507, 508]);
    });

    it('get their sources when the catalog arrives after the card was made', () => {
      const { catalogFake, dashboardCards, addPoint, requested } = setup({
        selection: { [COMPOSITE_SERVICE_KEY]: { all_orders: 1 } },
      });
      addPoint('v2', 'orders', NOW_MINUTE - 60, 3);
      const before = firstCard(dashboardCards());
      expect(before.display().series).toEqual([]);
      expect(requested().scope).toEqual([]);

      catalogFake.catalog$$.set(TWO_SUMS);

      expect(before.value()).toBe(3);
      expect(requested().scope).toEqual([{ service: 'v2', metricNames: ['orders'] }]);
    });

    it('switch between a line and bars on their own', () => {
      const { dashboard, dashboardCards } = setup({
        catalog: TWO_SUMS,
        selection: { [COMPOSITE_SERVICE_KEY]: { all_orders: 1 } },
      });
      const card = firstCard(dashboardCards());

      dashboard['setMetricChartMode'](COMPOSITE_SERVICE_KEY, 'all_orders', 'bar');
      expect(card.chartMode()).toBe('bar');
      dashboard['setMetricChartMode'](COMPOSITE_SERVICE_KEY, 'all_orders', 'sparse-line');
      expect(card.chartMode()).toBe('sparse-line');
    });
  });

  describe('a card and the catalog', () => {
    const selection = { bot: { wait: 1 } };
    const described = (overrides: Record<string, unknown> = {}) =>
      catalogFixture({
        services: [
          {
            service: 'bot',
            metrics: [metricFixture('wait', { unit: 'durationMs', rollup: 'max', color: '#dc2626', ...overrides })],
          },
        ],
      });

    it('is drawn from the choice of the user before the catalog and the data arrive', () => {
      const { dashboardCards, requested } = setup({ selection });

      const card = firstCard(dashboardCards());
      expect(card).toMatchObject({ label: 'wait', color: '#578f92' });
      expect(card.description).toContain('not described');
      expect(card.display().series).toEqual([]);
      expect(requested().scope).toEqual([{ service: 'bot', metricNames: ['wait'] }]);
    });

    it('has its texts and an empty chart when there is a description but no data', () => {
      const { dashboardCards } = setup({ catalog: described(), selection });

      const card = firstCard(dashboardCards());
      expect(card).toMatchObject({ label: 'Label wait', description: 'About wait', color: '#dc2626' });
      expect(card.displayValue()).toBe('0 ms');
      expect(card.display().series).toEqual([]);
    });

    it('draws data without a description, and takes the description the moment it arrives', () => {
      const { catalogFake, dashboardCards, addPoint, requested } = setup({ selection });
      addPoint('bot', 'wait', NOW_MINUTE - 300, 0.2);
      addPoint('bot', 'wait', NOW_MINUTE - 240, 0.4);
      const before = firstCard(dashboardCards());
      expect(before.displayValue()).toBe('0.4');
      // The 5-minute card averages by default and does not round what may be a fraction.
      expect(before.display().series.map(({ value }) => value)).toEqual([expect.closeTo(0.3)]);
      const requestsBefore = requested().times;

      catalogFake.catalog$$.set(described({ chart: 'bar' }));

      // The same live signals the chart on the screen already listens to.
      expect(before.displayValue()).toBe('0 ms');
      expect(before.chartMode()).toBe('bar');
      expect(before.display().series.map(({ value }) => value)).toEqual([0.4]);
      expect(firstCard(dashboardCards())).toMatchObject({ label: 'Label wait', unit: 'durationMs', color: '#dc2626' });
      // Only the look has changed: the data is not asked for again.
      expect(requested().times).toBe(requestsBefore);
    });

    it('does not recalculate the chart when only a text has changed', () => {
      const { catalogFake, dashboardCards, addPoint } = setup({ catalog: described(), selection });
      addPoint('bot', 'wait', NOW_MINUTE - 60, 1);
      const card = firstCard(dashboardCards());
      const drawn = card.display();

      catalogFake.catalog$$.set(described({ label: EN_RU('Better name') }));

      expect(firstCard(dashboardCards()).label).toBe('Better name');
      expect(card.display()).toBe(drawn);
    });

    it('keeps the choice of the user over the catalog', () => {
      const { dashboard, catalogFake, dashboardCards } = setup({ catalog: described(), selection });
      dashboard['setMetricChartMode']('bot', 'wait', 'bar');

      catalogFake.catalog$$.set(described({ label: EN_RU('Better name') }));
      expect(firstCard(dashboardCards()).chartMode()).toBe('bar');
    });

    it('changes the language of its texts and of its own unit', () => {
      const customUnit = { suffix: { en: 'pcs', ru: 'шт' }, decimals: 1 };
      const { language$$, dashboardCards } = setup({
        catalog: described({ unit: undefined, customUnit }),
        selection,
      });
      const card = firstCard(dashboardCards());
      expect(card.displayValue()).toBe('0.0 pcs');

      language$$.set(Language.Ru);
      expect(card.displayValue()).toBe('0.0 шт');
      expect(firstCard(dashboardCards()).label).toBe('Label wait (ru)');
    });
  });

  describe('the tab of a service', () => {
    const catalog = catalogFixture({
      services: [
        {
          service: 'bot',
          metrics: [metricFixture('orders'), metricFixture('old', { removed: true }), metricFixture('errors')],
        },
      ],
    });

    it('is there before the service sends anything', () => {
      const { dashboard, openPanel, shownGroups, requested } = setup({ catalog });
      expect(dashboard['serviceOptions$$']()).toEqual([{ service: 'bot' }]);

      openPanel('bot');
      expect(shownGroups()).toEqual([
        ['Main', ['orders', 'errors']],
        ['Removed', ['old']],
      ]);
      expect(requested().scope).toEqual([{ service: 'bot', metricNames: ['orders', 'old', 'errors'] }]);
    });

    it('shows and loads live metrics without a description, and asks once however often they come', () => {
      const { live$$, openPanel, shownGroups, requested } = setup({ catalog });
      openPanel('bot');
      live$$.set({ bot: ['orders', 'new_b', 'new_a'] });

      expect(shownGroups()).toEqual([
        ['Main', ['orders', 'errors']],
        ['Without a description', ['new_a', 'new_b']],
        ['Removed', ['old']],
      ]);
      const first = requested();
      expect(first.scope?.[0]?.metricNames).toEqual(['orders', 'old', 'errors', 'new_a', 'new_b']);

      live$$.set({ bot: ['new_a', 'orders', 'new_b'] });
      expect(requested().times).toBe(first.times);
    });

    it('is built from live names while there is no catalog, and is regrouped when it arrives', () => {
      const { live$$, catalogFake, openPanel, shownGroups, requested } = setup();
      live$$.set({ bot: ['orders', 'extra'] });
      openPanel('bot');
      expect(shownGroups()).toEqual([['Without a description', ['extra', 'orders']]]);
      expect(requested().scope).toEqual([{ service: 'bot', metricNames: ['extra', 'orders'] }]);

      catalogFake.catalog$$.set(catalog);
      expect(shownGroups()).toEqual([
        ['Main', ['orders', 'errors']],
        ['Without a description', ['extra']],
        ['Removed', ['old']],
      ]);
    });

    it('closes when the service becomes hidden, and nothing of it is loaded or listed', () => {
      const { dashboard, live$$, catalogFake, openPanel, dashboardCards, requested } = setup({
        catalog,
        selection: { bot: { orders: 1 }, other: { a: 1 } },
      });
      live$$.set({ bot: ['orders'] });
      openPanel('bot');

      catalogFake.catalog$$.set(
        catalogFixture({ services: [{ service: 'bot', hidden: true, metrics: [metricFixture('orders')] }] }),
      );

      expect(dashboard['isServiceExpanded'](dashboard['dashboardPanelKey'])).toBe(true);
      expect(dashboard['serviceOptions$$']()).toEqual([{ service: 'other' }]);
      expect(dashboardCards().map(({ technicalName }) => technicalName)).toEqual(['a']);
      expect(requested().scope).toEqual([{ service: 'other', metricNames: ['a'] }]);
    });
  });

  it('asks for a new catalog together with clearing the cache', () => {
    const { dashboard, catalogFake } = setup();
    dashboard['clearMetricsCache']();
    expect(catalogFake.refresh).toHaveBeenCalledOnce();
  });
});
