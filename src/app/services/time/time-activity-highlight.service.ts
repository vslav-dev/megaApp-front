import { Service, signal } from '@angular/core';
import { CATEGORY_DIM_ALPHA } from '@app/shared/categorical-palette';

// The activity under the pointer in the activities list or in the board's legend: it keeps its
// look everywhere, every other activity is muted — as a hovered category on the money charts,
// with the same alpha.
@Service()
export class TimeActivityHighlightService {
  public readonly dimOpacity = CATEGORY_DIM_ALPHA;

  private readonly hoveredActivityId$$ = signal<number | null>(null);

  public setHovered(activityId: number | null): void {
    this.hoveredActivityId$$.set(activityId);
  }

  // Muted: some other activity is hovered, and none of the given ones is it.
  public isDimmed(...activityIds: (number | null)[]): boolean {
    const hovered = this.hoveredActivityId$$();
    return hovered !== null && !activityIds.includes(hovered);
  }
}
