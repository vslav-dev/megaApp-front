import { NgTemplateOutlet } from '@angular/common';
import { Component, inject, input, output } from '@angular/core';
import { DeviceInfoService } from '@app/services/device-info.service';
import { I18nService } from '@app/services/i18n.service';
import { VButton } from '@ui-kit/components/v-button/v-button';

// The submit and cancel buttons closing a form. On a desktop the submit comes first; in the compact
// layout cancel goes left and submit right, under the thumb of the right hand.
// Extra buttons (such as "duplicate") are projected before them.
@Component({
  selector: 'form-actions',
  templateUrl: './form-actions.html',
  host: {
    class: 'flex justify-end gap-2',
  },
  imports: [NgTemplateOutlet, VButton],
})
export class FormActions {
  public readonly submitLabelInput = input.required<string>();
  public readonly isSubmitDisabledInput = input<boolean>(false);

  public readonly submitOutput = output<void>();
  public readonly cancelOutput = output<void>();

  protected readonly isCompact$$ = inject(DeviceInfoService).isCompact$$;
  protected readonly t$$ = inject(I18nService).t$$;
}
