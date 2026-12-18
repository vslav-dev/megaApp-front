import { drawChartCrosshair } from '@app/shared/chart-crosshair';
import { ActiveDataPoint, Chart, Plugin } from 'chart.js';

interface CrosshairTooltip {
  datasets: number[];
  anchorDataset: number;
  hasValue?: (chart: Chart, index: number) => boolean;
}

// Each instance owns one group of charts with matching category labels.
export function createCategorySyncCrosshair(): {
  plugin: (tooltip: CrosshairTooltip) => Plugin;
  clear: () => void;
  setTooltipsEnabled: (enabled: boolean) => void;
} {
  const charts = new Set<Chart>();
  let date: unknown = null;
  let frame: number | null = null;
  let tooltipsEnabled = true;

  function requestRedraw(): void {
    if (frame !== null) return;
    frame = requestAnimationFrame(() => {
      frame = null;
      for (const chart of charts) chart.draw();
    });
  }

  function setDate(next: unknown): void {
    if (date === next) return;
    date = next;
    requestRedraw();
  }

  function getIndex(chart: Chart): number {
    return date === null ? -1 : (chart.data.labels?.indexOf(date) ?? -1);
  }

  function outsidePointer(event: PointerEvent): void {
    if (![...charts].some((chart) => chart.canvas === event.target)) setDate(null);
  }

  return {
    clear: () => setDate(null),
    setTooltipsEnabled(enabled) {
      if (tooltipsEnabled === enabled) return;
      tooltipsEnabled = enabled;
      requestRedraw();
    },
    plugin: ({ datasets, anchorDataset, hasValue }) => ({
      id: 'categorySyncCrosshair',
      afterInit(chart) {
        if (charts.size === 0) document.addEventListener('pointerdown', outsidePointer);
        charts.add(chart);
      },
      afterDestroy(chart) {
        charts.delete(chart);
        if (charts.size > 0) return;
        document.removeEventListener('pointerdown', outsidePointer);
        if (frame !== null) cancelAnimationFrame(frame);
        frame = null;
        date = null;
      },
      beforeEvent(chart, args) {
        if (args.replay) return;
        if (args.event.type === 'mouseout' || !args.inChartArea) {
          setDate(null);
          return;
        }
        if (args.event.type !== 'mousemove' && args.event.type !== 'mousedown') return;
        if (args.event.x === null) return;

        const index = chart.scales['x']?.getValueForPixel(args.event.x);
        const labels = chart.data.labels ?? [];
        const snappedIndex = index === undefined ? -1 : Math.min(Math.max(index, 0), labels.length - 1);
        setDate(labels[snappedIndex] ?? null);
        // The group owns hover inside the plot. Legend events still go through Chart.js.
        return false;
      },
      beforeDraw(chart) {
        const index = getIndex(chart);
        const active: ActiveDataPoint[] = [];
        if (index >= 0 && (!hasValue || hasValue(chart, index))) {
          for (const datasetIndex of datasets) {
            const value = chart.data.datasets[datasetIndex]?.data[index];
            if (typeof value === 'number' && Number.isFinite(value) && chart.isDatasetVisible(datasetIndex)) {
              active.push({ datasetIndex, index });
            }
          }
        }

        const anchor = active.find((point) => point.datasetIndex === anchorDataset) ?? active[0];
        const element = anchor && chart.getDatasetMeta(anchor.datasetIndex).data[index];
        chart.setActiveElements(active);
        chart.tooltip?.setActiveElements(
          tooltipsEnabled ? active : [],
          tooltipsEnabled && element ? { x: element.x, y: element.y } : { x: 0, y: 0 },
        );
      },
      afterDatasetsDraw(chart) {
        const index = getIndex(chart);
        const xScale = chart.scales['x'];
        if (index >= 0 && xScale) drawChartCrosshair(chart, xScale.getPixelForValue(index));
      },
    }),
  };
}
