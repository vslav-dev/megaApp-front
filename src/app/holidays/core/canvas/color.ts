import { lerp } from '@app/holidays/core/canvas/motion';

// Colors are #rrggbb.
type Rgb = readonly [number, number, number];

function toRgb(hex: string): Rgb {
  const value = Number.parseInt(hex.slice(1), 16);
  return [(value >> 16) & 255, (value >> 8) & 255, value & 255];
}

// amount: 0 = from, 1 = to.
export function mixColors(from: string, to: string, amount: number): string {
  const [r1, g1, b1] = toRgb(from);
  const [r2, g2, b2] = toRgb(to);
  const channels = [lerp(r1, r2, amount), lerp(g1, g2, amount), lerp(b1, b2, amount)];
  return `#${channels.map((channel) => Math.round(channel).toString(16).padStart(2, '0')).join('')}`;
}

export function withAlpha(hex: string, alpha: number): string {
  return `rgba(${toRgb(hex).join(', ')}, ${alpha})`;
}

// A ready list of shades between two colors, for things that change their shade every frame.
export function colorRamp(from: string, to: string, count: number): string[] {
  return Array.from({ length: count }, (_, index) => mixColors(from, to, index / (count - 1)));
}
