import { computed, Service, Signal } from '@angular/core';
import { FoodStatsBlock, getFoodStatsBlockOrder } from '@app/components/food/stats/food-stats-block';
import { persistedSignal } from '@app/services/settings/persisted-signal';
import { NamespaceSettingsStore } from '@app/services/settings/namespace-settings-store';

export const TopProductsMetric = {
  Kcal: 'kcal',
  Weight: 'weight',
} as const;
export type TopProductsMetric = (typeof TopProductsMetric)[keyof typeof TopProductsMetric];

export interface SavedDateRange {
  start: string;
  end: string;
}

export interface ProductHistoryPreset {
  readonly id: string;
  readonly name: string;
  readonly products: readonly number[];
}

interface FoodSettings {
  height: number | null;
  statsDateRange: SavedDateRange | null;
  statsTopProductsMetric: TopProductsMetric;
  statsAccordionOpenBlocks: FoodStatsBlock[];
  statsWeightBmiBands: boolean;
  productHistoryPresets: readonly ProductHistoryPreset[];
}

const DEFAULT_FOOD_SETTINGS: FoodSettings = {
  height: null,
  statsDateRange: null,
  statsTopProductsMetric: TopProductsMetric.Kcal,
  statsAccordionOpenBlocks: getFoodStatsBlockOrder(),
  statsWeightBmiBands: true,
  productHistoryPresets: [],
};

// Sole owner of the `food` namespace store — every food-domain server setting (diary height,
// stats range/metric/accordion state) reads and writes through here, never through a second
// NamespaceSettingsStore('food', ...) instance.
@Service()
export class FoodSettingsService {
  private readonly settingsStore = new NamespaceSettingsStore<FoodSettings>('food', DEFAULT_FOOD_SETTINGS);

  public readonly chartTooltipsEnabled$$ = persistedSignal('food_chart_tooltips', true);
  public readonly height$$: Signal<number | null> = computed(() => this.settingsStore.value$$().height);
  public readonly statsDateRange$$: Signal<SavedDateRange | null> = computed(
    () => this.settingsStore.value$$().statsDateRange,
  );
  public readonly statsTopProductsMetric$$: Signal<TopProductsMetric> = computed(
    () => this.settingsStore.value$$().statsTopProductsMetric,
  );
  public readonly statsAccordionOpenBlocks$$: Signal<FoodStatsBlock[]> = computed(
    () => this.settingsStore.value$$().statsAccordionOpenBlocks,
  );
  public readonly statsWeightBmiBands$$: Signal<boolean> = computed(
    () => this.settingsStore.value$$().statsWeightBmiBands,
  );
  public readonly productHistoryPresets$$: Signal<readonly ProductHistoryPreset[]> = computed(
    () => this.settingsStore.value$$().productHistoryPresets,
  );

  public ready(): Promise<void> {
    return this.settingsStore.ready();
  }

  public setHeight(height: number | null): void {
    this.settingsStore.set('height', height);
  }

  public setStatsDateRange(range: SavedDateRange | null): void {
    this.settingsStore.set('statsDateRange', range);
  }

  public setStatsTopProductsMetric(metric: TopProductsMetric): void {
    this.settingsStore.set('statsTopProductsMetric', metric);
  }

  public setStatsAccordionOpenBlocks(blocks: FoodStatsBlock[]): void {
    this.settingsStore.set('statsAccordionOpenBlocks', blocks);
  }

  public setStatsWeightBmiBands(isEnabled: boolean): void {
    this.settingsStore.set('statsWeightBmiBands', isEnabled);
  }

  public setProductHistoryPresets(presets: readonly ProductHistoryPreset[]): void {
    this.settingsStore.set('productHistoryPresets', presets);
  }

  public reset(): void {
    this.settingsStore.reset();
  }
}
