import { DEFAULT_PALETTE_TUNING } from '@app/shared/categorical-palette';
import type { PaletteTuning } from '@app/shared/types';

// The charts' theme colors, free of Chart.js: screens that only show category colors (the category
// list and form) and the theme service read them without pulling Chart.js in.
export interface ChartColors {
  main: string;
  mainAlpha: string;
  secondary: string;
  secondaryAlpha: string;
  text: string;
  grid: string;
  isDark: boolean;
  // How vivid/light category colors are (see hueToColor); the user's override of the default.
  palette: PaletteTuning;
}

export interface MonthLabelsPluginOptions {
  lineColor: string;
  lineWidth: number;
  segmentColor: string;
  segmentWidth: number;
  separatorColorChart: string;
  separatorColorLegend: string;
  separatorWidth: number;
  separatorHeight: number;
  labelColor: string;
  labelFont: string;
  labelPadding: number;
  lineOffset: number;
  labelOffset: number;
  shortMonthSwitchMonths: number;
  yearSwitchMonths: number;
}

// Previous palette (cool teal, ~183°), kept in case we go back to it:
// export const CHART_COLORS_LIGHT: ChartColors = {
//   main: '#578f92',
//   mainAlpha: '#578f9250',
//   secondary: '#345b5b',
//   secondaryAlpha: '#345b5b50',
//   virtual: '#9fc9cb',
//   virtualAlpha: '#9fc9cb80',
// };
//
// export const CHART_COLORS_DARK: ChartColors = {
//   main: '#5a8487',
//   mainAlpha: '#5a848750',
//   secondary: '#89b1b3',
//   secondaryAlpha: '#89b1b350',
//   virtual: '#496365',
//   virtualAlpha: '#49636580',
// };

// Same blue hue (~225°, matching --v-color-primary) in both palettes, but lightness ranking
// is flipped: on a white surface a darker tone reads as the more prominent one, so light mode
// goes secondary(darkest) > main; on a dark surface it's the opposite — a
// lighter tone pops more — so dark mode goes secondary(lightest) > main,
// keeping the same relative emphasis order in both themes instead of reusing light values as-is.
// text/grid match --v-color-text-muted / --v-color-border-subtle from flat-blue.css, so
// axis labels and gridlines read like the rest of the app's chrome instead of Chart.js's
// own default gray.
export const CHART_COLORS_LIGHT: ChartColors = {
  main: '#6278bc',
  mainAlpha: '#6278bc50',
  secondary: '#2d3f76',
  secondaryAlpha: '#2d3f7650',
  text: '#64748b',
  grid: '#e2e8f0',
  isDark: false,
  palette: DEFAULT_PALETTE_TUNING,
};

export const CHART_COLORS_DARK: ChartColors = {
  main: '#545f83',
  mainAlpha: '#545f8350',
  secondary: '#8d98b9',
  secondaryAlpha: '#8d98b950',
  text: '#94a3b8',
  grid: '#334155',
  isDark: true,
  palette: DEFAULT_PALETTE_TUNING,
};


export const FOOD_STATS_MONTH_LABELS_OPTIONS_LIGHT: MonthLabelsPluginOptions = {
  lineColor: 'rgba(0, 0, 0, 0.2)',
  lineWidth: 1,
  segmentColor: 'rgba(0, 0, 0, 0.35)',
  segmentWidth: 2,
  separatorColorChart: 'rgba(0, 0, 0, 0.1)',
  separatorColorLegend: 'rgba(0, 0, 0, 0.45)',
  separatorWidth: 1,
  separatorHeight: 10,
  labelColor: '#3f4a5a',
  labelFont: '12px system-ui, -apple-system, sans-serif',
  labelPadding: 8,
  lineOffset: 26,
  labelOffset: 3,
  shortMonthSwitchMonths: 6,
  yearSwitchMonths: 8,
};

// Same structure as the light variant, but every color anchors to white instead
// of black — on a dark surface, black-based rgba lines/labels just read as a
// dirty smudge instead of a clean divider, so opacity blends toward white and
// labelColor moves to --v-color-text-muted (dark) from flat-blue.css.
export const FOOD_STATS_MONTH_LABELS_OPTIONS_DARK: MonthLabelsPluginOptions = {
  ...FOOD_STATS_MONTH_LABELS_OPTIONS_LIGHT,
  lineColor: 'rgba(255, 255, 255, 0.2)',
  segmentColor: 'rgba(255, 255, 255, 0.35)',
  separatorColorChart: 'rgba(255, 255, 255, 0.12)',
  separatorColorLegend: 'rgba(255, 255, 255, 0.45)',
  labelColor: '#94a3b8',
};
