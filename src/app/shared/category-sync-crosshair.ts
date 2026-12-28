import { drawChartCrosshair } from '@app/shared/chart-crosshair';
import { ActiveDataPoint, Chart, Plugin } from 'chart.js';

interface CrosshairTooltip {
  datasets: number[];
  anchorDataset: number;
  hasValue?: (chart: Chart, index: number) => boolean;
}

export interface CrosshairState {
  label: string | null;
  // Data points and tooltips are shown for a hovered label only, not for a merely selected one.
  isHovered: boolean;
  tooltipsEnabled: boolean;
}

// Each instance owns one group of charts with matching category labels. It draws the state it is given
// and reports the label under the pointer; which label to show is up to the owner.
export function createCategorySyncCrosshair(onHover: (label: string | null) => void): {
  plugin: (tooltip: CrosshairTooltip) => Plugin;
  update: (state: CrosshairState) => void;
} {
  const charts = new Set<Chart>();
  let state: CrosshairState = { label: null, isHovered: false, tooltipsEnabled: true };

  function getIndex(chart: Chart): number {
    return state.label === null ? -1 : (chart.data.labels?.indexOf(state.label) ?? -1);
  }

  function outsidePointer(event: PointerEvent): void {
    if (![...charts].some((chart) => chart.canvas === event.target)) onHover(null);
  }

  return {
    update(next) {
      state = next;
      for (const chart of charts) chart.draw();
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
        onHover(null);
      },
      beforeEvent(chart, args) {
        if (args.replay) return;
        const native = args.event.native;
        if (native?.type === 'touchend') {
          onHover(null);
          return false;
        }
        // Touch events keep tracking the finger even when the browser cancels its pointer events.
        // Pointer hover is only for the mouse/pen, so synthetic mouse events after a tap cannot restore hover.
        if (native && 'pointerType' in native && native.pointerType === 'touch' && native.type !== 'click') return false;
        if (native?.type === 'touchmove' && !args.inChartArea) return false;
        if (args.event.type === 'mouseout' || !args.inChartArea) {
          onHover(null);
          return;
        }
        if (args.event.type !== 'mousemove' && args.event.type !== 'mousedown') return;
        if (args.event.x === null) return;

        const index = chart.scales['x']?.getValueForPixel(args.event.x);
        const labels = chart.data.labels ?? [];
        const snappedIndex = index === undefined ? -1 : Math.min(Math.max(index, 0), labels.length - 1);
        const label = labels[snappedIndex];
        onHover(typeof label === 'string' ? label : null);
        // The group owns hover inside the plot. Legend events still go through Chart.js.
        return false;
      },
      beforeDraw(chart) {
        const index = getIndex(chart);
        const active: ActiveDataPoint[] = [];
        if (state.isHovered && index >= 0 && (!hasValue || hasValue(chart, index))) {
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
          state.tooltipsEnabled ? active : [],
          state.tooltipsEnabled && element ? { x: element.x, y: element.y } : { x: 0, y: 0 },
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
