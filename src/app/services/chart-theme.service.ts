import { computed, inject, Service, Signal, signal } from '@angular/core';
import { DEFAULT_PALETTE_TUNING } from '@app/shared/categorical-palette';
import {
  CHART_COLORS_DARK,
  CHART_COLORS_LIGHT,
  ChartColors,
  FOOD_STATS_MONTH_LABELS_OPTIONS_DARK,
  FOOD_STATS_MONTH_LABELS_OPTIONS_LIGHT,
  MonthLabelsPluginOptions,
} from '@app/shared/chart-colors';
import { PaletteTuning } from '@app/shared/types';
import { SettingsService } from './settings.service';

// Single place every chart reads its theme from — replaces the darkTheme ternary that used to be
// duplicated independently in each chart component. Free of Chart.js: the category list and form use
// it for colors only. Every chart config sets its text and grid colors explicitly, so the Chart.js
// global defaults stay untouched.
@Service()
export class ChartThemeService {
  private readonly settingsService = inject(SettingsService);

  // An unsaved palette tuning shown live while the category form is open; nothing is stored until
  // the form saves it with setPaletteTuning.
  private readonly paletteDraft$$ = signal<PaletteTuning | null>(null);
  public readonly paletteDraftValue$$: Signal<PaletteTuning | null> = this.paletteDraft$$.asReadonly();

  // The tuning in effect for the current theme: the unsaved draft, else the user's override, else
  // the built-in default. Compared by content so unrelated settings changes don't hand every chart
  // a new colors object.
  public readonly paletteTuning$$ = computed<PaletteTuning>(
    () => {
      const settings = this.settingsService.settings$$();
      const override = this.settingsService.darkTheme$$() ? settings.chartPaletteDark : settings.chartPaletteLight;
      return this.paletteDraft$$() ?? override ?? DEFAULT_PALETTE_TUNING;
    },
    { equal: (a, b) => a.lightness === b.lightness && a.saturation === b.saturation },
  );

  public readonly colors$$ = computed<ChartColors>(() => {
    const base = this.settingsService.darkTheme$$() ? CHART_COLORS_DARK : CHART_COLORS_LIGHT;
    return { ...base, palette: this.paletteTuning$$() };
  });

  public readonly monthLabelsOptions$$ = computed<MonthLabelsPluginOptions>(() =>
    this.settingsService.darkTheme$$() ? FOOD_STATS_MONTH_LABELS_OPTIONS_DARK : FOOD_STATS_MONTH_LABELS_OPTIONS_LIGHT,
  );

  public setPaletteDraft(tuning: PaletteTuning | null): void {
    this.paletteDraft$$.set(tuning);
  }

  // Overrides the palette tuning of the current theme only; the other theme keeps its own.
  public setPaletteTuning(tuning: PaletteTuning): void {
    void this.settingsService.updateSetting(this.paletteSettingKey(), tuning);
  }

  public resetPaletteTuning(): void {
    void this.settingsService.updateSetting(this.paletteSettingKey(), null);
  }

  private paletteSettingKey(): 'chartPaletteLight' | 'chartPaletteDark' {
    return this.settingsService.darkTheme$$() ? 'chartPaletteDark' : 'chartPaletteLight';
  }
}
