// The colors that differ between the dark and the light theme. On a light background everything is
// denser: white snow and wide soft lights would be lost there.
export interface NewYearPalette {
  lights: readonly [string, ...string[]];
  // How strong the light around a lamp is.
  glow: number;
  snow: string;
  snowOpacity: number;
}

const NIGHT: NewYearPalette = {
  lights: ['#ff5a52', '#ffc24a', '#4fd08a', '#5aa2ff', '#ff8f3f'],
  glow: 0.9,
  snow: '#ffffff',
  snowOpacity: 0.28,
};

const DAY: NewYearPalette = {
  lights: ['#e2353a', '#f0a312', '#1f9d5b', '#2f74e0', '#f0701c'],
  glow: 0.6,
  snow: '#7fa6d3',
  snowOpacity: 0.5,
};

export function newYearPalette(isDark: boolean): NewYearPalette {
  return isDark ? NIGHT : DAY;
}
