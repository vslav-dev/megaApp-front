import { Component, computed, DestroyRef, inject, signal } from '@angular/core';
import { ICON_BUTTON } from '@app/components/time/time.const';
import { I18nService } from '@app/services/i18n.service';
import { TimeActivityHighlightService } from '@app/services/time/time-activity-highlight.service';
import { TimeCatalogueService } from '@app/services/time/time-catalogue.service';
import { DefaultModal } from '@app/shared/components/default-modal/default-modal';
import { FormModal } from '@app/shared/components/form-modal/form-modal';
import { TimeActivity, TimeVariant } from '@app/shared/time-types';
import { VButton } from '@ui-kit/components/v-button/v-button';
import { VCard } from '@ui-kit/components/v-card/v-card';
import { IconName, VIcon } from '@ui-kit/components/v-icon/v-icon';
import { ActivityForm } from './activity-form/activity-form';
import { VariantForm } from './variant-form/variant-form';

// Activities with their variants folded under each; a click on an activity unfolds them.
@Component({
  selector: 'activities-list',
  templateUrl: './activities-list.html',
  styleUrl: './activities-list.scss',
  imports: [ActivityForm, DefaultModal, FormModal, VButton, VCard, VIcon, VariantForm],
})
export class ActivitiesList {
  protected readonly Icon = IconName;
  protected readonly iconButton = ICON_BUTTON;

  private readonly timeCatalogueService = inject(TimeCatalogueService);
  // Hovering an activity mutes every other one here and on the board.
  protected readonly timeActivityHighlightService = inject(TimeActivityHighlightService);
  protected readonly t$$ = inject(I18nService).t$$;

  public constructor() {
    // Folding the panel away under the pointer must not leave the board muted.
    inject(DestroyRef).onDestroy(() => this.timeActivityHighlightService.setHovered(null));
  }

  protected readonly activities$$ = computed(() =>
    [...this.timeCatalogueService.activities$$()].sort((a, b) => a.name.localeCompare(b.name)),
  );
  protected readonly expandedActivityId$$ = signal<number | null>(null);

  protected toggleExpanded(activityId: number): void {
    this.expandedActivityId$$.update((current) => (current === activityId ? null : activityId));
  }

  protected isExpanded(activityId: number): boolean {
    return this.expandedActivityId$$() === activityId;
  }

  protected activityOpacity(activityId: number): number | null {
    const highlight = this.timeActivityHighlightService;
    return highlight.isDimmed(activityId) ? highlight.dimOpacity : null;
  }

  // Active variants first, archived ones after them; alphabetical inside each part.
  protected variantsOf(activityId: number): TimeVariant[] {
    return [...(this.timeCatalogueService.variantsByActivityId$$().get(activityId) ?? [])].sort(
      (a, b) => Number(a.isArchived) - Number(b.isArchived) || a.name.localeCompare(b.name),
    );
  }

  protected activeVariantCount(activityId: number): number {
    return this.variantsOf(activityId).filter((variant) => !variant.isArchived).length;
  }

  // ---------- Activity form ----------

  protected readonly showActivityForm$$ = signal(false);
  protected readonly editingActivity$$ = signal<TimeActivity | null>(null);

  protected showCreateActivityForm(): void {
    this.editingActivity$$.set(null);
    this.showActivityForm$$.set(true);
  }

  protected editActivity(activity: TimeActivity): void {
    this.editingActivity$$.set(activity);
    this.showActivityForm$$.set(true);
  }

  protected closeActivityForm(): void {
    this.showActivityForm$$.set(false);
    this.editingActivity$$.set(null);
  }

  // ---------- Variant form ----------

  protected readonly showVariantForm$$ = signal(false);
  protected readonly editingVariant$$ = signal<TimeVariant | null>(null);
  protected readonly variantFormActivityId$$ = signal<number | null>(null);

  protected showCreateVariantForm(activityId: number): void {
    this.variantFormActivityId$$.set(activityId);
    this.editingVariant$$.set(null);
    this.showVariantForm$$.set(true);
  }

  protected editVariant(variant: TimeVariant): void {
    this.variantFormActivityId$$.set(variant.activityId);
    this.editingVariant$$.set(variant);
    this.showVariantForm$$.set(true);
  }

  protected closeVariantForm(): void {
    this.showVariantForm$$.set(false);
    this.editingVariant$$.set(null);
    this.variantFormActivityId$$.set(null);
  }

  // ---------- Variant delete ----------

  protected readonly isDeleteVariantConfirmOpen$$ = signal(false);

  private readonly pendingDeleteVariantId$$ = signal<number | null>(null);

  protected deleteVariant(variantId: number): void {
    this.pendingDeleteVariantId$$.set(variantId);
    this.isDeleteVariantConfirmOpen$$.set(true);
  }

  protected closeDeleteVariantConfirm(): void {
    this.isDeleteVariantConfirmOpen$$.set(false);
    this.pendingDeleteVariantId$$.set(null);
  }

  protected onDeleteVariantConfirmed(): void {
    const variantId = this.pendingDeleteVariantId$$();
    this.closeDeleteVariantConfirm();
    if (variantId === null) return;
    void this.timeCatalogueService.deleteVariant(variantId);
  }
}
