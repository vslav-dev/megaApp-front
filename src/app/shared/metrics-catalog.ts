import { DICTIONARIES } from '@app/shared/i18n/dictionaries';
import { Language } from '@app/shared/i18n/language';
import { MetricUnit } from '@app/shared/metric-units';
import { MetricAggregation } from '@app/shared/metrics-aggregation';
import { DEFAULT_METRIC_COLOR, MetricConfig, MetricsServiceDefinition } from '@app/shared/metrics-catalog-metric';
import { CYCLE_BOOKS_FETCHER_BOT_METRICS_DEFINITION } from '@app/shared/metrics-catalog.cycle-books-fetcher-bot';
import { HARDWARE_METRICS_DEFINITION } from '@app/shared/metrics-catalog.hardware';
import { KALSHI_SCANNER_METRICS_DEFINITION } from '@app/shared/metrics-catalog.kalshi-scanner';
import { LIVE_BOOKS_FETCHER_BOT_METRICS_DEFINITION } from '@app/shared/metrics-catalog.live-books-fetcher-bot';
import { MEGAAPP_METRICS_DEFINITION } from '@app/shared/metrics-catalog.megaapp';
import { MM_BOT_METRICS_DEFINITION } from '@app/shared/metrics-catalog.mm-bot';
import { PAPER_SERVICE_PREFIX, paperInstanceDefinition, paperInstanceKind } from '@app/shared/metrics-catalog.paper';
import { POLYPRICES_PAPER_BOT_METRICS_DEFINITION } from '@app/shared/metrics-catalog.polyprices-paper-bot';
import { POLYPRICES_PAPER_BOT_V2_METRICS_DEFINITION } from '@app/shared/metrics-catalog.polyprices-paper-bot-v2';
import { SOZVON_KONSPEKT_METRICS_DEFINITION } from '@app/shared/metrics-catalog.sozvon-konspekt';
import { SPREAD_CAPTURE_BOT_METRICS_DEFINITION } from '@app/shared/metrics-catalog.spread-capture-bot';
import { SPREAD_CAPTURE_BOT_V4_METRICS_DEFINITION } from '@app/shared/metrics-catalog.spread-capture-bot-v4';
import { SPREAD_CAPTURE_BOT_V4K_METRICS_DEFINITION } from '@app/shared/metrics-catalog.spread-capture-bot-v4k';
import { TG_TRANSCRIBER_BOT_METRICS_DEFINITION } from '@app/shared/metrics-catalog.tg-transcriber-bot';
import { DEFAULT_METRIC_CHART_MODE, MetricChartMode } from '@app/shared/metrics-chart-mode';

export type { MetricsGroupDefinition, MetricsServiceDefinition } from '@app/shared/metrics-catalog-metric';

const UNCATALOGUED_DEFAULTS = {
  aggregation: 'avg' as MetricAggregation,
  integerValued: true,
  unit: 'count' as MetricUnit,
  color: DEFAULT_METRIC_COLOR,
  chartMode: DEFAULT_METRIC_CHART_MODE,
};

interface ResolvedCatalog {
  definition: MetricsServiceDefinition;
  byName: ReadonlyMap<string, MetricConfig>;
}

function buildCatalog(definition: MetricsServiceDefinition): ResolvedCatalog {
  const byName = new Map<string, MetricConfig>();
  for (const group of definition.groups) {
    for (const config of group.metrics) {
      if (byName.has(config.name)) {
        throw new Error(`Duplicate metric name "${config.name}" in service "${definition.service}"`);
      }
      byName.set(config.name, config);
    }
  }
  return { definition, byName };
}

const STATIC_CATALOGS: ResolvedCatalog[] = [
  buildCatalog(SPREAD_CAPTURE_BOT_METRICS_DEFINITION),
  buildCatalog(SPREAD_CAPTURE_BOT_V4_METRICS_DEFINITION),
  buildCatalog(SPREAD_CAPTURE_BOT_V4K_METRICS_DEFINITION),
  buildCatalog(KALSHI_SCANNER_METRICS_DEFINITION),
  buildCatalog(MM_BOT_METRICS_DEFINITION),
  buildCatalog(MEGAAPP_METRICS_DEFINITION),
  buildCatalog(SOZVON_KONSPEKT_METRICS_DEFINITION),
  buildCatalog(CYCLE_BOOKS_FETCHER_BOT_METRICS_DEFINITION),
  buildCatalog(LIVE_BOOKS_FETCHER_BOT_METRICS_DEFINITION),
  buildCatalog(TG_TRANSCRIBER_BOT_METRICS_DEFINITION),
  buildCatalog(POLYPRICES_PAPER_BOT_METRICS_DEFINITION),
  buildCatalog(POLYPRICES_PAPER_BOT_V2_METRICS_DEFINITION),
];

const STATIC_CATALOG_BY_SERVICE = new Map<string, ResolvedCatalog>(
  STATIC_CATALOGS.map((catalog) => [catalog.definition.service, catalog]),
);

const HARDWARE_CATALOG = buildCatalog(HARDWARE_METRICS_DEFINITION);
const HARDWARE_SERVICE_PREFIX = 'hardware:';

const METRICS_SERVICE_VARIANTS: Record<string, { baseService: string }> = {
  'megaapp-test': { baseService: 'megaapp' },
};

function isHardwareService(service: string): boolean {
  return service.startsWith(HARDWARE_SERVICE_PREFIX);
}

// One catalog per strategy kind of the paper bot (paper:<instance ID>), built on first use.
const PAPER_CATALOG_BY_KIND = new Map<string, ResolvedCatalog>();

function paperCatalog(service: string): ResolvedCatalog {
  const kind = paperInstanceKind(service);
  let catalog = PAPER_CATALOG_BY_KIND.get(kind);
  if (!catalog) {
    catalog = buildCatalog(paperInstanceDefinition(kind));
    PAPER_CATALOG_BY_KIND.set(kind, catalog);
  }
  return catalog;
}

function resolveCatalog(service: string): ResolvedCatalog | null {
  const direct = STATIC_CATALOG_BY_SERVICE.get(service);
  if (direct) return direct;
  if (isHardwareService(service)) return HARDWARE_CATALOG;
  if (service.startsWith(PAPER_SERVICE_PREFIX)) return paperCatalog(service);

  const variant = METRICS_SERVICE_VARIANTS[service];
  if (variant) return STATIC_CATALOG_BY_SERVICE.get(variant.baseService) ?? null;

  return null;
}

export function metricsServiceDefinition(service: string | null | undefined): MetricsServiceDefinition | null {
  if (!service) return null;
  const catalog = resolveCatalog(service);
  if (!catalog) return null;
  if (service === catalog.definition.service) return catalog.definition;
  // Динамический hardware-хост, экземпляр paper-бота или megaapp-test-вариант — те же группы/метрики, другой service.
  return { ...catalog.definition, service };
}

export function metricsServiceDefinitions(): MetricsServiceDefinition[] {
  return STATIC_CATALOGS.map((catalog) => catalog.definition);
}

export function metricsCatalogKnownNames(service: string): ReadonlySet<string> {
  const catalog = resolveCatalog(service);
  return catalog ? new Set(catalog.byName.keys()) : new Set();
}

function lookupMetric(service: string, name: string): MetricConfig | null {
  return resolveCatalog(service)?.byName.get(name) ?? null;
}

export function metricLabel(service: string, name: string, language: Language): string {
  return lookupMetric(service, name)?.label[language] ?? name;
}

export function metricDescription(service: string, name: string, language: Language): string {
  const config = lookupMetric(service, name);
  const texts = DICTIONARIES[language].metrics;
  if (!config) return texts.uncatalogued;
  const description = config.description[language];
  if (!config.removed) return description;
  const note = config.removedNote?.[language] ?? texts.noReplacement;
  return `${description}\n\n${texts.removed(note)}`;
}

export function metricAggregation(service: string, name: string): MetricAggregation {
  return lookupMetric(service, name)?.aggregation ?? UNCATALOGUED_DEFAULTS.aggregation;
}

export function metricIntegerValued(service: string, name: string): boolean {
  return lookupMetric(service, name)?.integerValued ?? UNCATALOGUED_DEFAULTS.integerValued;
}

export function metricUnit(service: string, name: string): MetricUnit {
  return lookupMetric(service, name)?.unit ?? UNCATALOGUED_DEFAULTS.unit;
}

export function metricColor(service: string, name: string): string {
  return lookupMetric(service, name)?.color ?? UNCATALOGUED_DEFAULTS.color;
}

export function metricDefaultChartMode(service: string, name: string): MetricChartMode {
  return lookupMetric(service, name)?.chartMode ?? UNCATALOGUED_DEFAULTS.chartMode;
}
