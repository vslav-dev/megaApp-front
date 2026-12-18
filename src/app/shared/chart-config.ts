import type { I18nService } from '@app/services/i18n.service';
import { bmiBandsPlugin } from '@app/shared/bmi-bands-plugin';
import { createCategoricalPalette, hueToColor, seriesColor } from '@app/shared/categorical-palette';
import { ChartColors } from '@app/shared/chart-colors';
import { DateTimeFormats } from '@app/shared/i18n/date-time';
import { Dictionary } from '@app/shared/i18n/en';
import { formatMetricUnitValue, MetricUnit, MetricUnitTexts } from '@app/shared/metric-units';
import { formatMetricTickLabel } from '@app/shared/metrics-series';
import { MetricGranularity } from '@app/shared/types';
import { Chart, ChartConfiguration, ChartType, Tooltip, TooltipItem, TooltipPositionerFunction } from 'chart.js';

declare module 'chart.js' {
  interface TooltipPositionerMap {
    sideOfCursor: TooltipPositionerFunction<ChartType>;
    dataAnchor: TooltipPositionerFunction<ChartType>;
  }
}

// Default Chart.js alignment falls back to a centered tooltip (top/bottom + center) once it doesn't
// fit horizontally, which covers the hovered column. This positioner pins the tooltip vertically
// centered on the cursor and always on one side of the hovered element (the side with more room),
// so the hovered spot is never covered. Chart.js clamps the final box into the canvas.
Tooltip.positioners.sideOfCursor = function (items, eventPosition) {
  const element = items[0]?.element;
  if (!element) return false;
  const halfWidth = ((element as { width?: number }).width ?? 0) / 2;
  const toTheRight = element.x <= this.chart.width / 2;
  return {
    x: element.x + (toTheRight ? halfWidth : -halfWidth),
    y: eventPosition.y,
    xAlign: toTheRight ? 'left' : 'right',
    yAlign: 'center',
  };
};

// The synchronized tooltip already receives its exact data-point coordinates.
Tooltip.positioners.dataAnchor = function (items, eventPosition) {
  return items.length ? eventPosition : false;
};

// A dataset can carry the real values next to the plotted (stacked) ones.
export interface DatasetWithRawValues {
  _rawValues?: number[];
}

export function tooltipValue(item: TooltipItem<'line'>): number {
  const raw = (item.dataset as DatasetWithRawValues)._rawValues;
  return raw?.[item.dataIndex] ?? item.parsed.y ?? 0;
}

type FoodChartTexts = Dictionary['food']['charts'];

// Positions of the datasets in the food charts' configs below; the crosshair and the calorie fraction rely on them.
export const WeightDataset = { Weight: 0, Average: 1 } as const;
export const KcalsDataset = { Selected: 0, Rest: 1, Target: 2 } as const;

// labels are ISO days; formatDay writes one for the tooltip title, by the user's date format.
export function createWeightChartConfig(
  colors: ChartColors,
  texts: FoodChartTexts,
  formatDay: (dateIso: string) => string,
): ChartConfiguration {
  return {
    type: 'line',
    data: {
      labels: [],
      datasets: [
        {
          label: texts.weight,
          data: [],
          order: 2,
          fill: false,
          borderColor: colors.main,
          backgroundColor: colors.main,
          pointRadius: 2,
          pointHitRadius: 20,
        },
        {
          label: texts.weightAverage,
          data: [],
          order: 1,
          borderColor: colors.secondary,
          backgroundColor: colors.secondary,
          pointRadius: 2,
          pointHitRadius: 20,
        },
      ],
    },
    plugins: [bmiBandsPlugin],
    options: {
      animation: false,
      elements: { line: { tension: 0.5 } },
      maintainAspectRatio: false,
      plugins: {
        legend: {
          labels: { color: colors.text },
        },
        tooltip: {
          position: 'dataAnchor',
          callbacks: { title: (items) => (items[0] ? formatDay(items[0].label) : '') },
        },
      },
      scales: {
        x: {
          ticks: { color: colors.text },
          grid: { color: colors.grid },
          border: { color: colors.grid },
        },
        y: {
          ticks: { color: colors.text, stepSize: 1 },
          grid: { color: colors.grid },
          border: { color: colors.grid },
        },
      },
    },
  };
}

// Color of the part of the calories bar eaten from the products tracked in the product history: a
// raspberry/magenta far from the chart's blue and outside the status bands (see
// STATUS_EXCLUDED_HUE_RANGES in categorical-palette.ts), so it reads as "highlighted", never as an
// error or a warning. The dark theme follows the user's palette tuning; the default palette is too
// loud on white, so the light theme has its own fixed lightness and saturation.
export function selectedProductsColor(colors: ChartColors): string {
  return colors.isDark ? hueToColor(330, colors) : seriesColor({ hue: 345, lightness: 44, saturation: 90 }, colors);
}

export function foodKcalsFraction(chart: Chart, index: number): number | null {
  const factual = (chart.data.datasets[KcalsDataset.Rest] as DatasetWithRawValues | undefined)?._rawValues?.[index];
  const target = chart.data.datasets[KcalsDataset.Target]?.data[index];
  if (typeof factual !== 'number' || !Number.isFinite(factual)) return null;
  if (typeof target !== 'number' || !Number.isFinite(target) || target <= 0) return null;
  return factual / target;
}

// The bar is a two-segment stack: the tracked products at the base (a shared baseline makes their
// height comparable from day to day), the rest of the day above. Their sum is the day's calories,
// so the bar height and the target line keep their meaning with or without a selection.
export function createKcalsChartConfig(
  colors: ChartColors,
  texts: FoodChartTexts,
  formatPercent: (value: number) => string,
): ChartConfiguration {
  return {
    type: 'bar',
    data: {
      labels: [],
      datasets: [
        {
          label: texts.selectedProducts,
          data: [],
          order: 2,
          stack: 'kcals',
          borderColor: selectedProductsColor(colors),
          backgroundColor: selectedProductsColor(colors),
          borderWidth: 1,
          barThickness: 'flex',
          maxBarThickness: 30,
        },
        {
          label: texts.kcalsPerDay,
          data: [],
          order: 2,
          stack: 'kcals',
          borderColor: colors.main,
          backgroundColor: colors.main,
          borderWidth: 1,
          barThickness: 'flex',
          maxBarThickness: 30,
        },
        {
          label: texts.target,
          data: [],
          order: 1,
          type: 'line',
          borderColor: colors.secondary,
          backgroundColor: colors.secondary,
          pointRadius: 2,
          pointHitRadius: 20,
        },
      ],
    },
    options: {
      animation: false,
      maintainAspectRatio: false,
      plugins: {
        tooltip: {
          position: 'dataAnchor',
          displayColors: false,
          filter: (item) => item.datasetIndex === KcalsDataset.Rest && foodKcalsFraction(item.chart, item.dataIndex) !== null,
          callbacks: {
            title: () => '',
            label: (item) => {
              const fraction = foodKcalsFraction(item.chart, item.dataIndex);
              return fraction === null ? '' : formatPercent(fraction);
            },
          },
        },
        legend: {
          display: false,
        },
      },
      scales: {
        x: {
          stacked: true,
          grid: { color: colors.grid },
          border: { color: colors.grid },
          ticks: { color: colors.text },
        },
        y: {
          stacked: true,
          ticks: {
            display: false,
            stepSize: 500,
          },
          grid: { display: false },
          border: { display: false },
        },
      },
    },
  };
}

export const FOOD_STATS_MONTH_LABELS_PADDING = 24;

// Same grid/border/ticks treatment as createWeightChartConfig (the reference look for the
// whole app): subtle grid.color/border.color, muted ticks.color, both from the same
// ChartColors the theme is currently resolved to. Money/metrics charts used to leave these
// unset and rely on Chart.defaults alone — harmless while nothing else changes them, but
// Chart.js caches a scale's resolved color internally and chart.update() alone doesn't
// reliably repaint it (see the recreate-on-color-change comment in food-stats-charts.ts),
// so a stale (often light-theme) color could stick after a theme toggle. Setting it
// explicitly at chart-(re)creation time, the same way the canonical chart always has,
// removes that ambiguity — see rebuildBalanceChart in balances-chart.ts for the recreation.
// How a money chart writes amounts: in full with the currency in the tooltip, compact on the y axis.
export interface MoneyChartFormat {
  amount: (value: number) => string;
  compact: (value: number) => string;
}

export function createMoneyChartFormat(i18n: I18nService, currencySymbol: () => string): MoneyChartFormat {
  return {
    amount: (value) => `${i18n.formatNumber(value, { maximumFractionDigits: 0 })} ${currencySymbol()}`,
    compact: (value) => i18n.formatNumber(value, { notation: 'compact', maximumFractionDigits: 1 }),
  };
}

export function createBalanceChartConfig(colors: ChartColors, format: MoneyChartFormat): ChartConfiguration<'line'> {
  return {
    type: 'line',
    data: { labels: [], datasets: [] },
    options: {
      animation: false,
      elements: { line: { tension: 0.3 }, point: { radius: 0, hitRadius: 20 } },
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: {
          position: 'sideOfCursor',
          mode: 'index',
          intersect: false,
          footerAlign: 'right',
          filter: (item) => Math.abs(tooltipValue(item)) >= 1,
          callbacks: {
            label: (ctx) => ` ${ctx.dataset.label}: ${format.amount(tooltipValue(ctx))}`,
            footer: (items) => {
              if (items.length < 2) return [];
              return format.amount(items.reduce((acc, item) => acc + tooltipValue(item), 0));
            },
          },
        },
      },
      scales: {
        x: {
          grid: { display: false, color: colors.grid },
          border: { color: colors.grid },
          ticks: { color: colors.text, maxRotation: 0, autoSkip: true, maxTicksLimit: 12, callback: () => '' },
        },
        y: {
          min: 0,
          grid: { color: colors.grid },
          border: { color: colors.grid },
          ticks: {
            color: colors.text,
            callback: (value) => format.compact(value as number),
          },
        },
      },
    },
  };
}

// Same explicit-color rationale as createBalanceChartConfig above.
export function createIncomeChartConfig(colors: ChartColors, format: MoneyChartFormat): ChartConfiguration<'bar'> {
  return {
    type: 'bar',
    data: { labels: [], datasets: [] },
    options: {
      animation: false,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: {
          position: 'sideOfCursor',
          mode: 'index',
          intersect: false,
          footerAlign: 'right',
          callbacks: {
            label: (ctx) => (ctx.parsed.y ? ` ${ctx.dataset.label}: ${format.amount(ctx.parsed.y)}` : ''),
            footer: (items) => {
              if (items.length < 2) return [];
              return format.amount(items.reduce((acc, item) => acc + (item.parsed.y ?? 0), 0));
            },
          },
        },
      },
      scales: {
        x: {
          stacked: true,
          grid: { display: false, color: colors.grid },
          border: { color: colors.grid },
          ticks: { color: colors.text, maxRotation: 0, autoSkip: true, maxTicksLimit: 12 },
        },
        y: {
          stacked: true,
          grid: { color: colors.grid },
          border: { color: colors.grid },
          ticks: {
            color: colors.text,
            callback: (value) => format.compact(value as number),
          },
        },
      },
    },
  };
}

// Legend and stack order of the expense and income series; a series that is not listed goes last.
export const balanceCategoricalPalette = createCategoricalPalette();

export function rgbToRgba(rgb: string, alpha: number): string {
  return rgb.replace('rgb(', 'rgba(').replace(')', `, ${alpha})`);
}

export function formatMonthYearLabel(dateISO: string, i18n: I18nService): string {
  const date = new Date(dateISO + 'T00:00:00');
  return `${i18n.formatDate(date, { month: 'long' })} ${date.getFullYear()}`;
}

// Same explicit-color rationale as createBalanceChartConfig above.
export function createExpenseChartConfig(colors: ChartColors, format: MoneyChartFormat): ChartConfiguration<'bar'> {
  return {
    type: 'bar',
    data: { labels: [], datasets: [] },
    options: {
      animation: false,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: {
          position: 'sideOfCursor',
          itemSort: (a, b) => b.datasetIndex - a.datasetIndex,
          mode: 'index',
          intersect: false,
          footerAlign: 'right',
          callbacks: {
            label: (ctx) => (ctx.parsed.y ? ` ${ctx.dataset.label}: ${format.amount(ctx.parsed.y)}` : ''),
            footer: (items) => {
              if (items.length < 2) return [];
              return format.amount(items.reduce((acc, item) => acc + (item.parsed.y ?? 0), 0));
            },
          },
        },
      },
      scales: {
        x: {
          stacked: true,
          grid: { display: false, color: colors.grid },
          border: { color: colors.grid },
          ticks: { color: colors.text, maxRotation: 0, autoSkip: true, maxTicksLimit: 12 },
        },
        y: {
          stacked: true,
          grid: { color: colors.grid },
          border: { color: colors.grid },
          ticks: {
            color: colors.text,
            callback: (value) => format.compact(value as number),
          },
        },
      },
    },
  };
}

export function createMetricSparklineConfig(color: string, colors: ChartColors): ChartConfiguration<'line'> {
  return {
    type: 'line',
    data: {
      labels: [],
      datasets: [
        {
          data: [],
          borderColor: color,
          backgroundColor: rgbToRgba(color, 0.15),
          borderWidth: 1.5,
          fill: true,
          pointRadius: 0,
          pointHitRadius: 12,
        },
      ],
    },
    options: {
      animation: false,
      maintainAspectRatio: false,
      elements: { line: { tension: 0.3 } },
      plugins: {
        legend: { display: false },
        tooltip: { position: 'sideOfCursor', mode: 'nearest', intersect: false },
      },
      scales: {
        x: {
          grid: { color: colors.grid },
          border: { color: colors.grid },
          ticks: { color: colors.text, maxRotation: 0, autoSkip: false },
        },
        y: {
          min: 0,
          display: false,
          ticks: { precision: 0 },
        },
      },
    },
  };
}

// 'nearest' picks the point closest to the cursor by raw pixel distance (x and y both
// count), so on a spiky line it can snap to a point noticeably left/right of the cursor
// just because it's vertically close. 'index' ignores y entirely and always picks the
// point whose x sits exactly under the cursor — same interaction mode the money charts
// already use for their (multi-series) tooltips.
export type MetricTooltipInteractionMode = 'nearest' | 'index';

// The header value in metric-chart-card already shows the hovered value and time,
// so the chart's own popup tooltip is redundant and just disabled here.
function metricSparseTooltipOptions() {
  return { enabled: false };
}

export function createMetricSparseLineConfig(
  color: string,
  unit: MetricUnit,
  units: MetricUnitTexts,
  granularity: MetricGranularity,
  formats: DateTimeFormats,
  tooltipMode: MetricTooltipInteractionMode,
  colors: ChartColors,
): ChartConfiguration<'line'> {
  return {
    type: 'line',
    data: {
      labels: [],
      datasets: [
        {
          data: [],
          borderColor: color,
          backgroundColor: rgbToRgba(color, 0.15),
          borderWidth: 1.5,
          fill: false,
          spanGaps: false,
          pointRadius: 0,
          // Nearest mode jumps between samples, so a marker on the active one is useful;
          // Vertical mode already tracks the cursor continuously via the crosshair line.
          pointHoverRadius: tooltipMode === 'nearest' ? 4 : 0,
          pointHitRadius: 12,
        },
      ],
    },
    options: {
      animation: false,
      maintainAspectRatio: false,
      interaction: { mode: tooltipMode, intersect: false },
      elements: { line: { tension: 0.3 } },
      plugins: {
        legend: { display: false },
        tooltip: metricSparseTooltipOptions(),
      },
      scales: {
        x: {
          type: 'linear',
          grid: { color: colors.grid },
          border: { color: colors.grid },
          ticks: {
            color: colors.text,
            maxRotation: 0,
            autoSkip: false,
            callback: (value) => formatMetricTickLabel(value as number, granularity, formats),
          },
        },
        y: {
          display: true,
          grid: { color: colors.grid },
          border: { color: colors.grid },
          ticks: { color: colors.text, callback: (value) => formatMetricUnitValue(unit, value as number, units) },
        },
      },
    },
  };
}

export function createMetricBarConfig(
  color: string,
  unit: MetricUnit,
  units: MetricUnitTexts,
  granularity: MetricGranularity,
  formats: DateTimeFormats,
  tooltipMode: MetricTooltipInteractionMode,
  colors: ChartColors,
): ChartConfiguration<'bar'> {
  return {
    type: 'bar',
    data: {
      labels: [],
      datasets: [
        {
          data: [],
          backgroundColor: color,
          borderWidth: 0,
          barThickness: 1,
        },
      ],
    },
    options: {
      animation: false,
      maintainAspectRatio: false,
      interaction: { mode: tooltipMode, intersect: false },
      plugins: {
        legend: { display: false },
        tooltip: metricSparseTooltipOptions(),
      },
      scales: {
        x: {
          type: 'linear',
          // BarController defaults offset/grid.offset to true (for category axes),
          // which on a linear scale pads _startValue/_endValue by half a tick
          // spacing — shifting the whole plot away from the sparse-line chart's
          // edge-to-edge range. Disable both so the two share the same canvas.
          offset: false,
          grid: { offset: false, color: colors.grid },
          border: { color: colors.grid },
          ticks: {
            color: colors.text,
            maxRotation: 0,
            autoSkip: false,
            callback: (value) => formatMetricTickLabel(value as number, granularity, formats),
          },
        },
        y: {
          min: 0,
          display: true,
          grid: { color: colors.grid },
          border: { color: colors.grid },
          ticks: { color: colors.text, callback: (value) => formatMetricUnitValue(unit, value as number, units) },
        },
      },
    },
  };
}
