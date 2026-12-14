import { computed, inject, Service } from '@angular/core';
import { TimeCatalogueService } from '@app/services/time/time-catalogue.service';
import { TimeEntriesService } from '@app/services/time/time-entries.service';

// What a ranked item was chosen as: an activity, a variant (as the entry itself), or a variant
// running in the background. Each keeps its own usage: Youtube as a background is ranked by how
// often it was a background, not by how often it was watched on its own.
export const ChoiceKind = {
  Activity: 'a',
  Variant: 'v',
  Background: 'b',
} as const;

export type ChoiceKind = (typeof ChoiceKind)[keyof typeof ChoiceKind];

const HOURS_PER_DAY = 24;
const MS_PER_DAY = 86_400_000;
// Picked on the real history (every entry of a year, ranked from the entries before it): a week's
// half-life plus a ±2 h time-of-day window gave the best mean reciprocal rank in all three columns
// — e.g. variants 0.86 against 0.76 for all-time counts, activities 0.63 against 0.56.
const HALF_LIFE_DAYS = 7;
const HOUR_WINDOW_SIGMA = 2;
const DECAY_TIME_CONSTANT_MS = (HALF_LIFE_DAYS * MS_PER_DAY) / Math.LN2;
// Weight of a use made `d` hours of the day away from the slot being filled (circular: 23 and 1
// are 2 hours apart).
const HOUR_WINDOW = Array.from({ length: HOURS_PER_DAY }, (_, distance) => {
  const hours = Math.min(distance, HOURS_PER_DAY - distance);
  return Math.exp(-(hours * hours) / (2 * HOUR_WINDOW_SIGMA * HOUR_WINDOW_SIGMA));
});

// Orders the picker's columns by frecency in context: each use counts with a weight halving every
// week, and uses made near the slot's hour of day count most. The history is folded once per
// change of the entries into 24 hourly sums per item; ranking a column then costs 24 operations
// per item, whatever the history's length.
@Service()
export class TimeChoiceRankingService {
  private readonly timeEntriesService = inject(TimeEntriesService);
  private readonly timeCatalogueService = inject(TimeCatalogueService);

  // Decay is measured from the newest entry, not from now: scaling every weight by the same factor
  // never changes the order, and this keeps the result stable while the screen stays open.
  private readonly hourlyUsage$$ = computed(() => {
    const entries = this.timeEntriesService.entries$$();
    const variantById = this.timeCatalogueService.variantById$$();
    const newestMs = entries.reduce((newest, entry) => Math.max(newest, Date.parse(entry.startAt)), 0);

    const usage = new Map<string, Float64Array>();
    const add = (key: string, hour: number, weight: number) => {
      let sums = usage.get(key);
      if (!sums) {
        sums = new Float64Array(HOURS_PER_DAY);
        usage.set(key, sums);
      }
      sums[hour] = (sums[hour] ?? 0) + weight;
    };

    for (const entry of entries) {
      const weight = Math.exp((Date.parse(entry.startAt) - newestMs) / DECAY_TIME_CONSTANT_MS);
      const hour = Number(entry.startAt.slice(11, 13));
      const activityId = variantById.get(entry.variantId)?.activityId;
      if (activityId !== undefined) add(`${ChoiceKind.Activity}${activityId}`, hour, weight);
      add(`${ChoiceKind.Variant}${entry.variantId}`, hour, weight);
      if (entry.backgroundVariantId !== null) add(`${ChoiceKind.Background}${entry.backgroundVariantId}`, hour, weight);
    }
    return usage;
  });

  // The items, most likely choice for a slot starting at `hour` first; never-used ones last, by name.
  public rank<T extends { id: number; name: string }>(items: T[], kind: ChoiceKind, hour: number): T[] {
    const usage = this.hourlyUsage$$();
    const score = (item: T) => {
      const sums = usage.get(`${kind}${item.id}`);
      if (!sums) return 0;
      let total = 0;
      sums.forEach((sum, usedHour) => {
        total += sum * (HOUR_WINDOW[(usedHour - hour + HOURS_PER_DAY) % HOURS_PER_DAY] ?? 0);
      });
      return total;
    };
    return items
      .map((item) => ({ item, score: score(item) }))
      .sort((a, b) => b.score - a.score || a.item.name.localeCompare(b.item.name))
      .map(({ item }) => item);
  }
}
