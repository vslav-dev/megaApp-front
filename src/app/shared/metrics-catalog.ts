import { Language } from '@app/shared/i18n/language';
import { MetricUnit, NAMED_METRIC_UNITS, NamedMetricUnit, unitFromName } from '@app/shared/metric-units';
import { METRIC_AGGREGATIONS, MetricAggregation } from '@app/shared/metrics-aggregation';
import { DEFAULT_METRIC_CHART_MODE, MetricChartMode } from '@app/shared/metrics-chart-mode';
import { metricCursorKey } from '@app/shared/metrics-history-range';
import { COMPOSITE_SERVICE_KEY } from '@app/shared/types';

// What the dashboard knows about metrics. All of it is written in Flatline (its catalog/ folder) and
// arrives as one JSON document: this app has no list of services or metrics of its own.

export type LocalizedText = Readonly<Record<Language, string>>;

// A number with a suffix, for measures the app has no unit for.
interface LocalizedCustomUnit {
  suffix: LocalizedText;
  decimals: number;
}

export interface MetricConfig {
  name: string;
  label: LocalizedText;
  // null: nobody has described the metric yet.
  description: LocalizedText | null;
  // How minutes become longer periods. Flatline does it for hours and days, the 5-minute card does it here.
  aggregation: MetricAggregation;
  // Raw values are always whole, so an average of them is shown rounded.
  integerValued: boolean;
  unit: NamedMetricUnit | LocalizedCustomUnit;
  color: string;
  // The view the chart opens in until the user switches it on the card.
  chartMode: MetricChartMode;
  // No longer sent. It stays described for its old points and is listed apart from the live metrics.
  removed: boolean;
  removedNote: LocalizedText | null;
}

interface MetricsGroupDefinition {
  id: string;
  label: LocalizedText;
  metrics: MetricConfig[];
}

interface MetricsServiceDefinition {
  // Service names, or prefixes ending in "*" for a family of services.
  keys: string[];
  hidden: boolean;
  groups: MetricsGroupDefinition[];
  metricsByName: ReadonlyMap<string, MetricConfig>;
}

export interface CompositeMetricSource {
  service: string;
  metricName: string;
}

// A card that sums its sources. They all measure the same thing, so the first one gives the
// card its unit, color and chart mode, and its label, unless the sum has a label of its own.
export interface CompositeMetricDefinition {
  id: string;
  label: LocalizedText | null;
  description: LocalizedText | null;
  sources: [CompositeMetricSource, ...CompositeMetricSource[]];
  // Money moved in or out of the account is not a trading result: from its moment on, `add` is
  // added to every bucket, so the sum reads as if the transfer never happened.
  adjustments: { sinceUnixSeconds: number; add: number }[];
}

const DEFAULT_METRIC_COLOR = '#578f92';
const HEX_COLOR = /^#[0-9a-f]{6}$/i;

// The default look: the technical name and a plain number on a line chart.
function undescribedMetric(name: string): MetricConfig {
  return {
    name,
    label: { [Language.En]: name, [Language.Ru]: name },
    description: null,
    aggregation: 'avg',
    integerValued: false,
    unit: unitFromName(name),
    color: DEFAULT_METRIC_COLOR,
    chartMode: DEFAULT_METRIC_CHART_MODE,
    removed: false,
    removedNote: null,
  };
}

// Immutable: a new document makes a new catalog. An empty one describes nothing, and every metric
// then has the default look.
export class MetricsCatalog {
  // Known before they send anything. A family has no service of its own to list.
  public readonly listedServices: string[];

  private readonly servicesByName = new Map<string, MetricsServiceDefinition>();
  private readonly servicesByPrefix: { prefix: string; definition: MetricsServiceDefinition }[] = [];

  public constructor(
    services: MetricsServiceDefinition[] = [],
    public readonly composites: CompositeMetricDefinition[] = [],
    private readonly recalculatedAtBySeries: ReadonlyMap<string, number> = new Map(),
  ) {
    this.listedServices = services
      .flatMap(({ keys: [service] }) => service ?? [])
      .filter((service) => !service.endsWith('*'));
    for (const definition of services) {
      for (const key of definition.keys) {
        if (key.endsWith('*')) {
          this.servicesByPrefix.push({ prefix: key.slice(0, -1), definition });
        } else {
          this.servicesByName.set(key, definition);
        }
      }
    }
    // The longest prefix is the most specific one.
    this.servicesByPrefix.sort((left, right) => right.prefix.length - left.prefix.length);
  }

  public service(service: string): MetricsServiceDefinition | null {
    const family = () => this.servicesByPrefix.find(({ prefix }) => service.startsWith(prefix));
    return this.servicesByName.get(service) ?? family()?.definition ?? null;
  }

  public isHidden(service: string): boolean {
    return this.service(service)?.hidden ?? false;
  }

  // Never fails: a metric nobody has described has the default look.
  public metric(service: string, name: string): MetricConfig {
    if (service === COMPOSITE_SERVICE_KEY) return this.compositeMetric(name);
    return this.service(service)?.metricsByName.get(name) ?? undescribedMetric(name);
  }

  public composite(id: string): CompositeMetricDefinition | null {
    return this.composites.find((composite) => composite.id === id) ?? null;
  }

  // When Flatline last recalculated the stored hours and days of the series by a new rule.
  public recalculatedAt(service: string, name: string): number | undefined {
    return this.recalculatedAtBySeries.get(metricCursorKey(service, name));
  }

  private compositeMetric(id: string): MetricConfig {
    const composite = this.composite(id);
    if (!composite) return undescribedMetric(id);
    const [{ service, metricName }] = composite.sources;
    const source = this.metric(service, metricName);
    return {
      ...source,
      name: id,
      label: composite.label ?? source.label,
      description: composite.description,
      removed: false,
      removedNote: null,
    };
  }
}

interface MetricDocument {
  name: string;
  label: LocalizedText;
  description: LocalizedText;
  rollup: string;
  unit?: string;
  customUnit?: LocalizedCustomUnit;
  color?: string;
  chart?: string;
  integer?: boolean;
  removed?: boolean;
  removedNote?: LocalizedText;
}

interface CatalogDocument {
  services: {
    service: string;
    variants?: string[];
    hidden?: boolean;
    groups: { id: string; label: LocalizedText; metrics: MetricDocument[] }[];
  }[];
  composites: {
    id: string;
    label?: LocalizedText;
    description?: LocalizedText;
    sources: { service: string; metric: string }[];
    adjustments?: { since: number; add: number }[];
  }[];
  recalculated: { service: string; metric: string; at: number }[] | null;
}

// Throws on a document that is not a catalog. A color, unit, chart or rollup this version of the app
// does not know gives the default instead: an old open tab must survive any change of the catalog.
export function parseMetricsCatalog(text: string): MetricsCatalog {
  const document = JSON.parse(text) as CatalogDocument;
  return new MetricsCatalog(
    document.services.map(({ service, variants = [], hidden = false, groups: groupDocuments }) => {
      const groups = groupDocuments.map(({ id, label, metrics }) => ({ id, label, metrics: metrics.map(parseMetric) }));
      const metricsByName = new Map(groups.flatMap(({ metrics }) => metrics.map((metric) => [metric.name, metric])));
      return { keys: [service, ...variants], hidden, groups, metricsByName };
    }),
    document.composites.flatMap(({ id, label = null, description = null, sources, adjustments = [] }) => {
      const [first, ...rest] = sources.map(({ service, metric }) => ({ service, metricName: metric }));
      if (!first) return [];
      return {
        id,
        label,
        description,
        sources: [first, ...rest],
        adjustments: adjustments.map(({ since, add }) => ({ sinceUnixSeconds: since, add })),
      };
    }),
    new Map((document.recalculated ?? []).map(({ service, metric, at }) => [metricCursorKey(service, metric), at])),
  );
}

function parseMetric(document: MetricDocument): MetricConfig {
  const defaults = undescribedMetric(document.name);
  return {
    name: document.name,
    label: document.label,
    description: document.description,
    aggregation: METRIC_AGGREGATIONS.find((known) => known === document.rollup) ?? defaults.aggregation,
    integerValued: document.integer ?? false,
    unit: document.customUnit ?? NAMED_METRIC_UNITS.find((known) => known === document.unit) ?? defaults.unit,
    color: document.color && HEX_COLOR.test(document.color) ? document.color : defaults.color,
    chartMode: document.chart === 'bar' ? 'bar' : defaults.chartMode,
    removed: document.removed ?? false,
    removedNote: document.removedNote ?? null,
  };
}

export function metricUnitIn(language: Language, { unit }: MetricConfig): MetricUnit {
  return typeof unit === 'string' ? unit : { suffix: unit.suffix[language], decimals: unit.decimals };
}
