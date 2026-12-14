import { Component, computed, DestroyRef, inject } from '@angular/core';
import { TimeActivityHighlightService } from '@app/services/time/time-activity-highlight.service';
import { TimeCatalogueService } from '@app/services/time/time-catalogue.service';

// The activities' colors under the board, while the settings panel with its own list is folded
// away. Hovering one mutes every other activity, as in that list.
@Component({
  selector: 'activity-legend',
  templateUrl: './activity-legend.html',
})
export class ActivityLegend {
  private readonly timeCatalogueService = inject(TimeCatalogueService);
  protected readonly timeActivityHighlightService = inject(TimeActivityHighlightService);

  // In the list's order: by name; archived ones are no longer used.
  protected readonly activities$$ = computed(() =>
    this.timeCatalogueService
      .activities$$()
      .filter((activity) => !activity.isArchived)
      .sort((a, b) => a.name.localeCompare(b.name)),
  );

  public constructor() {
    // Unfolding the panel under the pointer must not leave the board muted.
    inject(DestroyRef).onDestroy(() => this.timeActivityHighlightService.setHovered(null));
  }

  protected activityOpacity(activityId: number): number | null {
    const highlight = this.timeActivityHighlightService;
    return highlight.isDimmed(activityId) ? highlight.dimOpacity : null;
  }
}
