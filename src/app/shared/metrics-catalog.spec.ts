import { Language } from '@app/shared/i18n/language';
import { MetricsCatalog, metricUnitIn, parseMetricsCatalog } from '@app/shared/metrics-catalog';
import { COMPOSITE_SERVICE_KEY } from '@app/shared/types';
import { catalogFixture, EN_RU, metricFixture } from '@app/testing/metrics-catalog.fake';

describe('MetricsCatalog — a metric', () => {
  it('has everything the document says about it', () => {
    const catalog = catalogFixture({
      services: [
        {
          service: 'bot',
          metrics: [
            metricFixture('orders', { rollup: 'sum', color: '#2563eb', chart: 'bar', integer: true }),
            metricFixture('old', { removed: true, removedNote: EN_RU('See orders') }),
          ],
        },
      ],
    });

    expect(catalog.metric('bot', 'orders')).toEqual({
      name: 'orders',
      label: EN_RU('Label orders'),
      description: EN_RU('About orders'),
      aggregation: 'sum',
      integerValued: true,
      unit: 'count',
      color: '#2563eb',
      chartMode: 'bar',
      removed: false,
      removedNote: null,
    });
    expect(catalog.metric('bot', 'old')).toMatchObject({ removed: true, removedNote: EN_RU('See orders') });
  });

  it('has the default look when nobody described it, or while there is no catalog', () => {
    const described = catalogFixture({ services: [{ service: 'bot', metrics: [metricFixture('orders')] }] });

    for (const metric of [described.metric('bot', 'new_bytes'), new MetricsCatalog().metric('bot', 'new_bytes')]) {
      expect(metric).toEqual({
        name: 'new_bytes',
        label: { en: 'new_bytes', ru: 'new_bytes' },
        description: null,
        aggregation: 'avg',
        integerValued: false,
        unit: 'bytes',
        color: '#578f92',
        chartMode: 'sparse-line',
        removed: false,
        removedNote: null,
      });
    }
  });

  it('takes defaults for a color, unit, chart and rollup this version does not know', () => {
    const unknown = { color: 'url(evil)', unit: 'parsecs', chart: 'pie', rollup: 'median', someNewField: 1 };
    const catalog = catalogFixture({ services: [{ service: 'bot', metrics: [metricFixture('tick_ms', unknown)] }] });

    expect(catalog.metric('bot', 'tick_ms')).toMatchObject({
      label: EN_RU('Label tick_ms'),
      color: '#578f92',
      unit: 'durationMs',
      chartMode: 'sparse-line',
      aggregation: 'avg',
    });
  });

  it('gives a custom unit in the language of the interface', () => {
    const customUnit = { suffix: { en: 'pcs', ru: 'шт' }, decimals: 2 };
    const catalog = catalogFixture({
      services: [{ service: 'bot', metrics: [metricFixture('boxes', { unit: undefined, customUnit })] }],
    });

    expect(metricUnitIn(Language.Ru, catalog.metric('bot', 'boxes'))).toEqual({ suffix: 'шт', decimals: 2 });
    expect(metricUnitIn(Language.En, catalog.metric('bot', 'boxes'))).toEqual({ suffix: 'pcs', decimals: 2 });
  });
});

describe('MetricsCatalog — services', () => {
  const catalog = catalogFixture({
    services: [
      { service: 'app', variants: ['app-test'], metrics: [metricFixture('from_app')] },
      { service: 'host:*', metrics: [metricFixture('from_family')] },
      { service: 'host:db-*', metrics: [metricFixture('from_narrow_family')] },
      { service: 'host:main', metrics: [metricFixture('from_exact')] },
      { service: 'retired', hidden: true, metrics: [metricFixture('from_retired')] },
    ],
  });

  it.each([
    ['app', 'from_app'],
    ['app-test', 'from_app'],
    ['host:web', 'from_family'],
    ['host:db-1', 'from_narrow_family'],
    ['host:main', 'from_exact'],
  ])('%s is described by its name, variant or longest prefix', (service, metric) => {
    expect([...(catalog.service(service)?.metricsByName.keys() ?? [])]).toEqual([metric]);
  });

  it('describes nothing for an unknown service', () => {
    expect(catalog.service('application')).toBeNull();
    expect(catalog.isHidden('application')).toBe(false);
  });

  it('lists services in advance, but not their variants or families', () => {
    expect(catalog.listedServices).toEqual(['app', 'host:main', 'retired']);
    expect(catalog.isHidden('retired')).toBe(true);
  });
});

describe('MetricsCatalog — composites', () => {
  const services = [
    { service: 'v1', metrics: [metricFixture('cash', { unit: 'money', color: '#16a34a', removed: true })] },
    { service: 'v2', metrics: [metricFixture('cash')] },
  ];
  const sources = [
    { service: 'v1', metric: 'cash' },
    { service: 'v2', metric: 'cash' },
  ];

  it('look like their first source, but are not removed with it', () => {
    const catalog = catalogFixture({ services, composites: [{ id: 'all_cash', sources }] });

    expect(catalog.metric(COMPOSITE_SERVICE_KEY, 'all_cash')).toMatchObject({
      name: 'all_cash',
      label: EN_RU('Label cash'),
      description: null,
      unit: 'money',
      color: '#16a34a',
      removed: false,
    });
  });

  it('can have their own texts and adjustments', () => {
    const adjustments = [{ since: 100, add: 5 }];
    const composite = { id: 'all_cash', label: EN_RU('All'), description: EN_RU('Both'), sources, adjustments };
    const catalog = catalogFixture({ services, composites: [composite] });

    expect(catalog.metric(COMPOSITE_SERVICE_KEY, 'all_cash')).toMatchObject({
      label: EN_RU('All'),
      description: EN_RU('Both'),
    });
    expect(catalog.composite('all_cash')).toMatchObject({
      sources: [
        { service: 'v1', metricName: 'cash' },
        { service: 'v2', metricName: 'cash' },
      ],
      adjustments: [{ sinceUnixSeconds: 100, add: 5 }],
    });
    expect(catalog.composite('gone')).toBeNull();
  });
});

describe('parseMetricsCatalog', () => {
  it('keeps the recalculation marks by series', () => {
    const catalog = catalogFixture({ recalculated: [{ service: 'bot', metric: 'orders', at: 100 }] });

    expect(catalog.recalculatedAt('bot', 'orders')).toBe(100);
    expect(catalog.recalculatedAt('bot', 'errors')).toBeUndefined();
    expect(catalogFixture({ recalculated: null }).recalculatedAt('bot', 'orders')).toBeUndefined();
  });

  it.each(['', '<!doctype html>', '{}', 'null', '{"services":[{"service":"bot"}],"composites":[]}'])(
    'refuses what is not a catalog: %s',
    (text) => {
      expect(() => parseMetricsCatalog(text)).toThrow();
    },
  );
});
