import { Chart } from 'chart.js';

export function drawChartCrosshair(chart: Chart, x: number): void {
  const { left, right, top, bottom } = chart.chartArea;
  if (!Number.isFinite(x) || x < left || x > right) return;

  const ctx = chart.ctx;
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x, top);
  ctx.lineTo(x, bottom);
  ctx.lineWidth = 1;
  ctx.strokeStyle = 'rgba(239, 68, 68, 0.9)';
  ctx.setLineDash([4, 4]);
  ctx.stroke();
  ctx.restore();
}
