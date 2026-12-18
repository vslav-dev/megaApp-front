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
  setSelectedDate: (date: string | null) => void;
  setTooltipsEnabled: (enabled: boolean) => void;
} {
  const charts = new Set<Chart>();
  let hoveredDate: unknown = null;
  let selectedDate: string | null = null;
  let frame: number | null = null;
  let tooltipsEnabled = true;

  function requestRedraw(): void {
    if (frame !== null) return;
    frame = requestAnimationFrame(() => {
      frame = null;
      for (const chart of charts) chart.draw();
    });
  }

  function setHoveredDate(next: unknown): void {
    if (hoveredDate === next) return;
    hoveredDate = next;
    requestRedraw();
  }

  function getIndex(chart: Chart): number {
    const date = hoveredDate ?? selectedDate;
    return date === null ? -1 : (chart.data.labels?.indexOf(date) ?? -1);
  }

  function outsidePointer(event: PointerEvent): void {
    if (![...charts].some((chart) => chart.canvas === event.target)) setHoveredDate(null);
  }

  return {
    setSelectedDate(date) {
      if (selectedDate === date) return;
      selectedDate = date;
      requestRedraw();
    },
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
        hoveredDate = null;
      },
      beforeEvent(chart, args) {
        if (args.replay) return;
        const native = args.event.native;
        if (native?.type === 'touchend') {
          setHoveredDate(null);
          return false;
        }
        // Touch events keep tracking the finger even when the browser cancels its pointer events.
        // Pointer hover is only for the mouse/pen, so synthetic mouse events after a tap cannot restore hover.
        if (native && 'pointerType' in native && native.pointerType === 'touch' && native.type !== 'click') return false;
        if (native?.type === 'touchmove' && !args.inChartArea) return false;
        if (args.event.type === 'mouseout' || !args.inChartArea) {
          setHoveredDate(null);
          return;
        }
        if (args.event.type !== 'mousemove' && args.event.type !== 'mousedown') return;
        if (args.event.x === null) return;

        const index = chart.scales['x']?.getValueForPixel(args.event.x);
        const labels = chart.data.labels ?? [];
        const snappedIndex = index === undefined ? -1 : Math.min(Math.max(index, 0), labels.length - 1);
        setHoveredDate(labels[snappedIndex] ?? null);
        // The group owns hover inside the plot. Legend events still go through Chart.js.
        return false;
      },
      beforeDraw(chart) {
        const index = getIndex(chart);
        const active: ActiveDataPoint[] = [];
        if (hoveredDate !== null && index >= 0 && (!hasValue || hasValue(chart, index))) {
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
