import { createCategorySyncCrosshair } from '@app/shared/category-sync-crosshair';
import { foodKcalsFraction } from '@app/shared/chart-config';
import { Chart } from 'chart.js';

function mockChart(labels: string[], series: number[][]) {
  const tooltip = vi.fn();
  const draw = vi.fn();
  const ctx = { save: vi.fn(), restore: vi.fn(), beginPath: vi.fn(), moveTo: vi.fn(), lineTo: vi.fn(), setLineDash: vi.fn(), stroke: vi.fn() };
  const chart = {
    canvas: document.createElement('canvas'),
    data: { labels, datasets: series.map((data) => ({ data })) },
    scales: { x: { getValueForPixel: (x: number) => x, getPixelForValue: (index: number) => index } },
    chartArea: { left: 0, right: labels.length, top: 5, bottom: 100 },
    ctx,
    isDatasetVisible: () => true,
    getDatasetMeta: (datasetIndex: number) => ({
      data: labels.map((_, index) => ({ x: index, y: datasetIndex * 10 + index })),
    }),
    setActiveElements: vi.fn(),
    tooltip: { setActiveElements: tooltip },
    draw,
  } as unknown as Chart;
  return { chart, tooltip, ctx, draw };
}

// Stands in for the owner, which keeps the hover and the selection and feeds the resulting state back.
function createOwnedCrosshair() {
  let hovered: string | null = null;
  let selected: string | null = null;
  let tooltipsEnabled = true;
  const crosshair = createCategorySyncCrosshair((label) => {
    hovered = label;
    sync();
  });

  function sync(): void {
    crosshair.update({ label: hovered ?? selected, isHovered: hovered !== null, tooltipsEnabled });
  }

  return {
    plugin: crosshair.plugin,
    setSelectedDate(date: string | null) {
      selected = date;
      sync();
    },
    setTooltipsEnabled(enabled: boolean) {
      tooltipsEnabled = enabled;
      sync();
    },
  };
}

describe('category sync crosshair', () => {
  it('reports the hovered label and redraws every chart of the group on a new state', () => {
    const onHover = vi.fn();
    const crosshair = createCategorySyncCrosshair(onHover);
    const plugin = crosshair.plugin({ datasets: [0], anchorDataset: 0 });
    const upper = mockChart(['2026-12-15', '2026-12-16'], [[80, 81]]);
    const lower = mockChart(['2026-12-15', '2026-12-16'], [[1000, 2000]]);
    plugin.afterInit!(upper.chart, {}, {});
    plugin.afterInit!(lower.chart, {}, {});

    plugin.beforeEvent!(
      upper.chart,
      { event: { type: 'mousemove', x: 1, y: 10, native: null }, replay: false, cancelable: true, inChartArea: true },
      {},
    );
    expect(onHover).toHaveBeenLastCalledWith('2026-12-16');
    expect(upper.draw).not.toHaveBeenCalled();

    crosshair.update({ label: '2026-12-16', isHovered: true, tooltipsEnabled: true });
    expect(upper.draw).toHaveBeenCalledTimes(1);
    expect(lower.draw).toHaveBeenCalledTimes(1);

    document.dispatchEvent(new Event('pointerdown'));
    expect(onHover).toHaveBeenLastCalledWith(null);

    onHover.mockClear();
    plugin.afterDestroy!(upper.chart, {}, {});
    expect(onHover).not.toHaveBeenCalled();
    plugin.afterDestroy!(lower.chart, {}, {});
    expect(onHover).toHaveBeenLastCalledWith(null);
  });

  it('draws the selected day without tooltips, prioritizes hover and restores the selection on exit', () => {
    const crosshair = createOwnedCrosshair();
    const plugin = crosshair.plugin({ datasets: [0], anchorDataset: 0 });
    const upper = mockChart(['2026-12-15', '2026-12-16', '2026-12-17'], [[80, 81, 82]]);
    const lower = mockChart(['2026-12-15', '2026-12-16', '2026-12-17'], [[1000, 2000, 3000]]);
    const render = (index: number | null, hasTooltip = false) => {
      for (const { chart, tooltip, ctx } of [upper, lower]) {
        ctx.moveTo.mockClear();
        plugin.beforeDraw!(chart, { cancelable: true }, {});
        plugin.afterDatasetsDraw!(chart, {}, {}, false);
        if (index === null) {
          expect(ctx.moveTo).not.toHaveBeenCalled();
        } else {
          expect(ctx.moveTo).toHaveBeenLastCalledWith(index, 5);
        }
        expect(tooltip).toHaveBeenLastCalledWith(
          hasTooltip ? [{ datasetIndex: 0, index }] : [],
          hasTooltip ? { x: index, y: index } : { x: 0, y: 0 },
        );
      }
    };
    plugin.afterInit!(upper.chart, {}, {});
    plugin.afterInit!(lower.chart, {}, {});

    try {
      crosshair.setSelectedDate('2026-12-16');
      render(1);
      crosshair.setSelectedDate('2026-12-17');
      render(2);

      const hover = {
        event: { type: 'mousemove' as const, x: 0, y: 10, native: null },
        replay: false,
        cancelable: true as const,
        inChartArea: true,
      };
      plugin.beforeEvent!(upper.chart, hover, {});
      render(0, true);
      crosshair.setTooltipsEnabled(false);
      render(0);
      crosshair.setSelectedDate('2026-12-15');
      crosshair.setSelectedDate('2026-12-16');
      render(0);

      plugin.beforeEvent!(upper.chart, { ...hover, inChartArea: false }, {});
      render(1);
      crosshair.setTooltipsEnabled(true);
      render(1);
      crosshair.setSelectedDate(null);
      render(null);

      crosshair.setSelectedDate('2026-12-14');
      render(null);
    } finally {
      plugin.afterDestroy!(upper.chart, {}, {});
      plugin.afterDestroy!(lower.chart, {}, {});
    }
  });

  it('tracks a continuous touch across both charts and resets only when the finger is lifted', () => {
    const crosshair = createOwnedCrosshair();
    const plugin = crosshair.plugin({ datasets: [0], anchorDataset: 0 });
    const labels = ['1', '2', '3', '4', '5', '6'];
    const upper = mockChart(labels, [[1, 2, 3, 4, 5, 6]]);
    const lower = mockChart(labels, [[6, 5, 4, 3, 2, 1]]);
    const event = (type: 'mousedown' | 'mousemove' | 'mouseup' | 'mouseout', native: Event, x: number, inChartArea = true) => ({
      event: { type, x, y: 10, native },
      replay: false,
      cancelable: true as const,
      inChartArea,
    });
    const render = (index: number | null, active = false) => {
      for (const { chart, ctx, tooltip } of [upper, lower]) {
        ctx.moveTo.mockClear();
        plugin.beforeDraw!(chart, { cancelable: true }, {});
        plugin.afterDatasetsDraw!(chart, {}, {}, false);
        if (index === null) expect(ctx.moveTo).not.toHaveBeenCalled();
        else expect(ctx.moveTo).toHaveBeenLastCalledWith(index, 5);
        expect(tooltip).toHaveBeenLastCalledWith(
          active ? [{ datasetIndex: 0, index }] : [],
          active ? { x: index, y: index } : { x: 0, y: 0 },
        );
      }
    };
    plugin.afterInit!(upper.chart, {}, {});
    plugin.afterInit!(lower.chart, {}, {});

    try {
      for (const selected of ['3', null]) {
        crosshair.setSelectedDate(selected);
        plugin.beforeEvent!(upper.chart, event('mousedown', new Event('touchstart'), 0), {});
        render(0, true);

        for (const x of [1, 2, 3, 4, 5, 4, 3, 2, 1, 0]) {
          plugin.beforeEvent!(upper.chart, event('mousemove', new Event('touchmove'), x), {});
          render(x, true);
          plugin.beforeEvent!(upper.chart, event('mouseout', Object.assign(new Event('pointerout'), { pointerType: 'touch' }), x, false), {});
          render(x, true);
          plugin.beforeEvent!(upper.chart, event('mousemove', new Event('touchmove'), x, false), {});
          render(x, true);
        }

        plugin.beforeEvent!(upper.chart, event('mouseup', new Event('touchend'), 0, false), {});
        render(selected === null ? null : 2);
      }
    } finally {
      plugin.afterDestroy!(upper.chart, {}, {});
      plugin.afterDestroy!(lower.chart, {}, {});
    }
  });

  it('selects matching dates in both directions, anchors to the preferred series and clears missing points', () => {
    const crosshair = createOwnedCrosshair();
    const weight = crosshair.plugin({ datasets: [0, 1], anchorDataset: 1 });
    const kcal = crosshair.plugin({ datasets: [1], anchorDataset: 1 });
    const upper = mockChart(['2026-12-16', '2026-12-17'], [[82, Number.NaN], [81, 81]]);
    const lower = mockChart(['2026-12-15', '2026-12-16', '2026-12-17'], [[0, 500, 0], [1000, 1500, Number.NaN]]);
    weight.afterInit!(upper.chart, {}, {});
    kcal.afterInit!(lower.chart, {}, {});

    try {
      const hover = (x: number) => ({
        event: { type: 'mousemove' as const, x, y: 10, native: null },
        replay: false,
        cancelable: true as const,
        inChartArea: true,
      });
      kcal.beforeEvent!(lower.chart, hover(1), {});
      weight.beforeDraw!(upper.chart, { cancelable: true }, {});
      weight.afterDatasetsDraw!(upper.chart, {}, {}, false);
      kcal.afterDatasetsDraw!(lower.chart, {}, {}, false);
      expect(upper.ctx.moveTo).toHaveBeenLastCalledWith(0, 5);
      expect(lower.ctx.moveTo).toHaveBeenLastCalledWith(1, 5);
      expect(upper.ctx.setLineDash).toHaveBeenLastCalledWith([4, 4]);
      expect(upper.tooltip).toHaveBeenLastCalledWith(
        [{ datasetIndex: 0, index: 0 }, { datasetIndex: 1, index: 0 }],
        { x: 0, y: 10 },
      );

      weight.beforeEvent!(upper.chart, hover(1), {});
      weight.beforeDraw!(upper.chart, { cancelable: true }, {});
      kcal.beforeDraw!(lower.chart, { cancelable: true }, {});
      expect(upper.tooltip).toHaveBeenLastCalledWith([{ datasetIndex: 1, index: 1 }], { x: 1, y: 11 });
      expect(lower.tooltip).toHaveBeenLastCalledWith([], { x: 0, y: 0 });

      weight.beforeEvent!(upper.chart, hover(0), {});
      kcal.beforeDraw!(lower.chart, { cancelable: true }, {});
      expect(lower.tooltip).toHaveBeenLastCalledWith([{ datasetIndex: 1, index: 1 }], { x: 1, y: 11 });

      crosshair.setTooltipsEnabled(false);
      weight.beforeDraw!(upper.chart, { cancelable: true }, {});
      kcal.beforeDraw!(lower.chart, { cancelable: true }, {});
      expect(upper.tooltip).toHaveBeenLastCalledWith([], { x: 0, y: 0 });
      expect(lower.tooltip).toHaveBeenLastCalledWith([], { x: 0, y: 0 });
      upper.ctx.moveTo.mockClear();
      weight.afterDatasetsDraw!(upper.chart, {}, {}, false);
      expect(upper.ctx.moveTo).toHaveBeenLastCalledWith(0, 5);

      crosshair.setTooltipsEnabled(true);
      kcal.beforeDraw!(lower.chart, { cancelable: true }, {});
      expect(lower.tooltip).toHaveBeenLastCalledWith([{ datasetIndex: 1, index: 1 }], { x: 1, y: 11 });

      weight.beforeEvent!(upper.chart, { ...hover(0), inChartArea: false }, {});
      weight.beforeDraw!(upper.chart, { cancelable: true }, {});
      kcal.beforeDraw!(lower.chart, { cancelable: true }, {});
      expect(upper.tooltip).toHaveBeenLastCalledWith([], { x: 0, y: 0 });
      expect(lower.tooltip).toHaveBeenLastCalledWith([], { x: 0, y: 0 });
    } finally {
      weight.afterDestroy!(upper.chart, {}, {});
      kcal.afterDestroy!(lower.chart, {}, {});
    }
  });
});

describe('food calorie fraction', () => {
  it('uses the entire consumed amount, including selected products, and rejects missing or zero targets', () => {
    const chart = {
      data: { datasets: [
        { data: [500, 500, 0, 0, 0] },
        { data: [1500, 1000, 0, 0, 0], _rawValues: [2000, 1500, 0, Number.NaN, 100] },
        { data: [1600, 0, 1600, 1600, Number.NaN] },
      ] },
    } as unknown as Chart;
    expect([0, 1, 2, 3, 4].map((index) => foodKcalsFraction(chart, index))).toEqual([1.25, null, 0, null, null]);
  });
});
