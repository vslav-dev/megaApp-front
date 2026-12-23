import { Language } from '@app/shared/i18n/language';
import { MetricColor } from '@app/shared/metric-colors';
import { MetricUnit } from '@app/shared/metric-units';
import { MetricAggregation } from '@app/shared/metrics-aggregation';
import { DEFAULT_METRIC_CHART_MODE, MetricChartMode } from '@app/shared/metrics-chart-mode';

// A catalog text in every interface language. It stays next to the metric it describes instead of
// going to the dictionaries: the catalog is long, and a description makes sense only beside its metric.
export type LocalizedText = Readonly<Record<Language, string>>;

export interface MetricConfig {
  name: string;
  label: LocalizedText;
  description: LocalizedText;
  aggregation: MetricAggregation;
  // Сырые значения метрики всегда целые (счётчики событий/снэпшотов), в отличие от
  // непрерывных величин (ratio/durationMs/money/load average). Единственное место,
  // где это имеет значение — усреднение: 5-минутное схлопывание карточек усредняет
  // вообще все метрики (см. metrics-dashboard.ts, collapsedDisplayAggregation), и
  // для целой по природе метрики результат обязан остаться целым, иначе на графике
  // появляется значение вроде "70.2 репрайса", которого на самом деле не бывает.
  integerValued: boolean;
  unit: MetricUnit;
  color: MetricColor;
  // The view the chart opens in until the user switches it on the card.
  chartMode: MetricChartMode;
  // Метрика когда-то собиралась под этим именем, бэк её больше не шлёт. Запись
  // остаётся в каталоге (не удаляется), чтобы её label/description продолжали
  // резолвиться для любых точек, оставшихся в ретеншене, и рендерится в
  // отдельной синтетической группе Removed вместо своей штатной группы.
  removed: boolean;
  // Свободная подсказка "теперь смотри X" / "замены нет" для тултипа в Removed.
  removedNote?: LocalizedText | undefined;
}

export interface MetricsGroupDefinition {
  id: string;
  label: LocalizedText;
  metrics: MetricConfig[];
}

export interface MetricsServiceDefinition {
  service: string;
  groups: MetricsGroupDefinition[];
}

interface MetricOptions {
  aggregation: MetricAggregation;
  description: LocalizedText;
  label?: LocalizedText;
  // Default false — most metrics either aren't averaged at all (max/sum/last keep
  // integer-ness on their own) or are genuinely continuous. Set true only for
  // metrics whose raw samples are always whole numbers.
  integerValued?: boolean;
  unit?: MetricUnit;
  color?: MetricColor;
  // Default is the line. Set 'bar' for rare events with no point in most minutes: a line
  // through isolated points is barely visible.
  chartMode?: MetricChartMode;
  removed?: boolean;
  removedNote?: LocalizedText;
}

export const DEFAULT_METRIC_COLOR: MetricColor = MetricColor.Default;

// The unit is read from the name: <what>_<unit>[_avg|_max|_n]. A name without a unit suffix is a
// plain number, so a value measured in anything must say so in its name or in `unit`.
const UNIT_SUFFIXES: readonly (readonly [RegExp, MetricUnit])[] = [
  [/_ratio(_avg|_max)?$/, 'ratio'], // share 0..1
  [/_bytes(_avg|_max|_n)?$/, 'bytes'],
  [/_ms(_avg|_max)?$/, 'durationMs'],
  [/_(s|seconds)(_avg|_max)?$/, 'durationSeconds'],
  [/_usd(_avg|_max|_n)?$/, 'money'],
];

export function inferUnitFromSuffix(name: string): MetricUnit {
  return UNIT_SUFFIXES.find(([suffix]) => suffix.test(name))?.[1] ?? 'count';
}

export function metric(name: string, options: MetricOptions): MetricConfig {
  return {
    name,
    label: options.label ?? { [Language.En]: name, [Language.Ru]: name },
    description: options.description,
    aggregation: options.aggregation,
    integerValued: options.integerValued ?? false,
    unit: options.unit ?? inferUnitFromSuffix(name),
    color: options.color ?? DEFAULT_METRIC_COLOR,
    chartMode: options.chartMode ?? DEFAULT_METRIC_CHART_MODE,
    removed: options.removed ?? false,
    removedNote: options.removedNote,
  };
}
