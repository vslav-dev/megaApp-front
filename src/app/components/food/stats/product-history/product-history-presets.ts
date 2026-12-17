import { Component, computed, inject, signal } from '@angular/core';
import { FoodProductHistoryStateService, isSameIdList } from '@app/services/food/food-product-history-state.service';
import { FoodSettingsService, ProductHistoryPreset } from '@app/services/food/food-settings.service';
import { I18nService } from '@app/services/i18n.service';
import { randomUuid } from '@app/shared/uuid';
import { VButton } from '@ui-kit/components/v-button/v-button';
import { VButtonGroup } from '@ui-kit/components/v-button-group/v-button-group';
import { VExpand } from '@ui-kit/components/v-expand/v-expand';
import { IconName, VIcon } from '@ui-kit/components/v-icon/v-icon';
import { VModal } from '@ui-kit/components/v-modal/v-modal';

@Component({
  selector: 'food-product-history-presets',
  templateUrl: './product-history-presets.html',
  imports: [VButton, VButtonGroup, VExpand, VIcon, VModal],
})
export class ProductHistoryPresets {
  protected readonly Icon = IconName;
  private readonly settings = inject(FoodSettingsService);
  protected readonly state = inject(FoodProductHistoryStateService);
  protected readonly t$$ = inject(I18nService).t$$;
  protected readonly presets$$ = this.settings.productHistoryPresets$$;
  protected readonly isReady$$ = signal(false);
  protected readonly isSaveAsOpen$$ = signal(false);
  protected readonly deleteCandidateId$$ = signal<string | null>(null);
  protected readonly name$$ = signal('');
  protected readonly trimmedName$$ = computed(() => this.name$$().trim());
  protected readonly isDuplicateName$$ = computed(() =>
    this.presets$$().some((preset) => preset.name.toLowerCase() === this.trimmedName$$().toLowerCase()),
  );
  protected readonly activePreset$$ = computed(() =>
    this.presets$$().find((preset) => preset.id === this.state.activePresetId$$()),
  );
  protected readonly hasChanges$$ = computed(() => {
    const preset = this.activePreset$$();
    return !!preset && !isSameIdList(preset.products, this.state.selectedIds$$());
  });

  public constructor() {
    void this.settings.ready().then(() => this.isReady$$.set(true));
  }

  protected openSaveAs(): void {
    this.name$$.set('');
    this.isSaveAsOpen$$.set(true);
  }

  protected saveAs(event: Event): void {
    event.preventDefault();
    if (!this.isReady$$() || !this.state.hasSelection$$() || !this.trimmedName$$() || this.isDuplicateName$$()) return;

    const preset: ProductHistoryPreset = {
      id: randomUuid(),
      name: this.trimmedName$$(),
      products: this.state.selectedIds$$(),
    };
    this.settings.setProductHistoryPresets([...this.presets$$(), preset]);
    this.load(preset);
    this.isSaveAsOpen$$.set(false);
  }

  protected save(): void {
    const activePreset = this.activePreset$$();
    if (!this.isReady$$() || !activePreset || !this.state.hasSelection$$() || !this.hasChanges$$()) return;

    this.settings.setProductHistoryPresets(
      this.presets$$().map((preset) =>
        preset.id === activePreset.id ? { ...preset, products: this.state.selectedIds$$() } : preset,
      ),
    );
  }

  protected onSavedSetsOpened(event: CustomEvent<boolean>): void {
    if (!event.detail) this.deleteCandidateId$$.set(null);
  }

  protected load(preset: ProductHistoryPreset): void {
    this.state.selectProducts(preset.products, preset.id);
    this.deleteCandidateId$$.set(null);
  }

  protected deletePreset(): void {
    const id = this.deleteCandidateId$$();
    if (id === null) return;
    this.settings.setProductHistoryPresets(this.presets$$().filter((preset) => preset.id !== id));
    this.deleteCandidateId$$.set(null);
  }
}
