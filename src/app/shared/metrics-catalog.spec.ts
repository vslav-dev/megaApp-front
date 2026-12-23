import { metricsServiceDefinition, metricsServiceDefinitions } from '@app/shared/metrics-catalog';
import { inferUnitFromSuffix, MetricConfig } from '@app/shared/metrics-catalog-metric';
import { MetricUnit } from '@app/shared/metric-units';

// One service of every prefix family; the paper one is of an unknown kind, so it has all the filters.
const PREFIX_FAMILY_SAMPLES = ['hardware:127.0.0.1', 'paper:any-kind'];

const definitions = [
  ...metricsServiceDefinitions(),
  ...PREFIX_FAMILY_SAMPLES.map((service) => metricsServiceDefinition(service)).filter((item) => item !== null),
];

const catalog: { service: string; config: MetricConfig }[] = definitions.flatMap(({ service, groups }) =>
  groups.flatMap(({ metrics }) => metrics.map((config) => ({ service, config }))),
);

// A unit word anywhere in the name, not only at the end, obliges the metric to be shown in that unit.
const UNIT_WORDS: readonly (readonly [RegExp, readonly MetricUnit[]])[] = [
  [/(^|_)bytes(_|$)/, ['bytes']],
  [/(^|_)ms(_|$)/, ['durationMs']],
  [/_(s|seconds)(_avg|_max)?$/, ['durationSeconds', 'humanDuration']],
  [/(^|_)usd(_|$)/, ['money']],
  [/(^|_)ratio(_avg|_max)?$/, ['ratio']],
];

describe('metrics catalog', () => {
  it('covers every catalogued service', () => {
    expect(catalog.length).toBeGreaterThan(800);
  });

  it('shows every metric in the unit its name promises', () => {
    const wrong = catalog.flatMap(({ service, config }) =>
      UNIT_WORDS.filter(([word, units]) => word.test(config.name) && !units.includes(config.unit)).map(
        ([, units]) => `${service} ${config.name}: ${config.unit}, want ${units.join(' or ')}`,
      ),
    );
    expect(wrong).toEqual([]);
  });

  it('gives every metric a label and a description in both languages', () => {
    const wrong = catalog
      .filter(({ config: { name, label, description } }) =>
        [label.en, label.ru, description.en, description.ru].some((text) => !text.trim() || text === name),
      )
      .map(({ service, config }) => `${service} ${config.name}`);
    expect(wrong).toEqual([]);
  });
});

describe('inferUnitFromSuffix', () => {
  it.each<[string, MetricUnit]>([
    ['process_rss_bytes', 'bytes'],
    ['process_rss_bytes_max', 'bytes'],
    ['paper_journal_bytes_n', 'bytes'],
    ['tick_ms', 'durationMs'],
    ['tick_ms_avg', 'durationMs'],
    ['books_age_s_max', 'durationSeconds'],
    ['staleness_seconds', 'durationSeconds'],
    ['paper_equity_usd', 'money'],
    ['cpu_ratio_max', 'ratio'],
    ['orders', 'count'],
    ['stream_errors', 'count'],
    ['paper_reject_cash_n', 'count'],
  ])('%s -> %s', (name, unit) => {
    expect(inferUnitFromSuffix(name)).toBe(unit);
  });
});
