import { Component, effect, inject, input, output, signal } from '@angular/core';
import { I18nService } from '@app/services/i18n.service';
import { TimeCatalogueService } from '@app/services/time/time-catalogue.service';
import { TimeVariant, TimeVariantInput } from '@app/shared/time-types';
import { VButton } from '@ui-kit/components/v-button/v-button';
import { VCheckbox } from '@ui-kit/components/v-checkbox/v-checkbox';
import { VInput } from '@ui-kit/components/v-input/v-input';

@Component({
  selector: 'variant-form',
  templateUrl: './variant-form.html',
  imports: [VButton, VCheckbox, VInput],
})
export class VariantForm {
  public readonly variantInput = input<TimeVariant | null>(null);
  public readonly activityIdInput = input.required<number>();

  public readonly savedOutput = output<void>();
  public readonly cancelledOutput = output<void>();

  private readonly timeCatalogueService = inject(TimeCatalogueService);
  protected readonly t$$ = inject(I18nService).t$$;

  protected readonly name$$ = signal('');
  protected readonly isBackground$$ = signal(false);
  protected readonly isArchived$$ = signal(false);

  public constructor() {
    effect(() => {
      const variant = this.variantInput();
      this.name$$.set(variant?.name ?? '');
      this.isBackground$$.set(variant?.isBackground ?? false);
      this.isArchived$$.set(variant?.isArchived ?? false);
    });
  }

  protected async save(): Promise<void> {
    if (!this.name$$()) return;
    const input: TimeVariantInput = {
      activityId: this.activityIdInput(),
      name: this.name$$(),
      isBackground: this.isBackground$$(),
      isArchived: this.isArchived$$(),
    };

    const current = this.variantInput();
    const isSaved = current
      ? await this.timeCatalogueService.updateVariant(current.id, input)
      : await this.timeCatalogueService.createVariant(input);
    if (isSaved) {
      this.savedOutput.emit();
    }
  }

  protected cancel(): void {
    this.cancelledOutput.emit();
  }

  protected isEditing(): boolean {
    return Boolean(this.variantInput());
  }
}
