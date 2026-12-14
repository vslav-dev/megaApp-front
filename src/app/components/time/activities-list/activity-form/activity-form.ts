import { Component, effect, inject, input, output, signal } from '@angular/core';
import { I18nService } from '@app/services/i18n.service';
import { TimeCatalogueService } from '@app/services/time/time-catalogue.service';
import { TimeActivity, TimeActivityInput } from '@app/shared/time-types';
import { VButton } from '@ui-kit/components/v-button/v-button';
import { VCheckbox } from '@ui-kit/components/v-checkbox/v-checkbox';
import { VColorPicker } from '@ui-kit/components/v-color-picker/v-color-picker';
import { VInput } from '@ui-kit/components/v-input/v-input';

const DEFAULT_COLOR = '#868E96';

@Component({
  selector: 'activity-form',
  templateUrl: './activity-form.html',
  imports: [VButton, VCheckbox, VColorPicker, VInput],
})
export class ActivityForm {
  public readonly activityInput = input<TimeActivity | null>(null);

  public readonly savedOutput = output<void>();
  public readonly cancelledOutput = output<void>();

  private readonly timeCatalogueService = inject(TimeCatalogueService);
  protected readonly t$$ = inject(I18nService).t$$;

  protected readonly name$$ = signal('');
  protected readonly color$$ = signal<string | null>(DEFAULT_COLOR);
  protected readonly isArchived$$ = signal(false);

  public constructor() {
    effect(() => {
      const activity = this.activityInput();
      this.name$$.set(activity?.name ?? '');
      this.color$$.set(activity?.color ?? DEFAULT_COLOR);
      this.isArchived$$.set(activity?.isArchived ?? false);
    });
  }

  protected async save(): Promise<void> {
    if (!this.name$$()) return;
    const input: TimeActivityInput = {
      name: this.name$$(),
      color: this.color$$() ?? DEFAULT_COLOR,
      isArchived: this.isArchived$$(),
    };

    const current = this.activityInput();
    const isSaved = current
      ? await this.timeCatalogueService.updateActivity(current.id, input)
      : await this.timeCatalogueService.createActivity(input);
    if (isSaved) {
      this.savedOutput.emit();
    }
  }

  protected cancel(): void {
    this.cancelledOutput.emit();
  }

  protected isEditing(): boolean {
    return Boolean(this.activityInput());
  }
}
