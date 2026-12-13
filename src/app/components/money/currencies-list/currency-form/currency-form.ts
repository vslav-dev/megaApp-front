import { Component, effect, inject, input, output, signal } from '@angular/core';
import { DeviceInfoService } from '@app/services/device-info.service';
import { I18nService } from '@app/services/i18n.service';
import { MoneyService } from '@app/services/money.service';
import { FormActions } from '@app/shared/components/form-actions/form-actions';
import { Currency, SymbolPosition } from '@app/shared/types';
import { VCheckbox } from '@ui-kit/components/v-checkbox/v-checkbox';
import { VChipSelect } from '@ui-kit/components/v-chip-select/v-chip-select';
import { DropdownItem, VDropdown } from '@ui-kit/components/v-dropdown/v-dropdown';
import { VInput } from '@ui-kit/components/v-input/v-input';

@Component({
  selector: 'currency-form',
  templateUrl: './currency-form.html',
  imports: [FormActions, VChipSelect, VDropdown, VCheckbox, VInput],
})
export class CurrencyForm {
  public readonly currencyInput = input<Currency | null>(null);

  public readonly savedOutput = output<void>();
  public readonly cancelledOutput = output<void>();

  protected readonly t$$ = inject(I18nService).t$$;
  private readonly moneyService = inject(MoneyService);

  // Compact layout: one field per line, the symbol position as chips.
  protected readonly isCompact$$ = inject(DeviceInfoService).isCompact$$;
  protected readonly title$$ = signal('');
  protected readonly ticker$$ = signal('');
  protected readonly symbol$$ = signal('');
  protected readonly symbolPosEnum$$ = signal<SymbolPosition | null>(SymbolPosition.BEFORE);
  protected readonly whitespace$$ = signal(false);

  public constructor() {
    effect(() => {
      const currentCurrency = this.currencyInput();
      if (currentCurrency) {
        this.fillForm(currentCurrency);
      } else {
        this.resetForm();
      }
    });
  }

  private fillForm(currency: Currency): void {
    this.title$$.set(currency.title);
    this.ticker$$.set(currency.ticker);
    this.symbol$$.set(currency.symbol);
    this.symbolPosEnum$$.set(currency.symbolPosEnum);
    this.whitespace$$.set(Boolean(currency.whitespace));
  }

  protected async save(): Promise<void> {
    const symbolPosEnum = this.symbolPosEnum$$();
    if (!this.isFormValid() || !symbolPosEnum) return;

    const currencyData: Currency = {
      title: this.title$$(),
      ticker: this.ticker$$(),
      symbol: this.symbol$$(),
      symbolPosEnum,
      whitespace: Boolean(this.whitespace$$()),
    };

    const currentCurrency = this.currencyInput();
    if (currentCurrency?.id) {
      currencyData.id = currentCurrency.id;
      if (await this.moneyService.updateCurrency(currencyData)) {
        this.savedOutput.emit();
      }
    } else {
      if (await this.moneyService.createCurrency(currencyData)) {
        this.savedOutput.emit();
      }
    }
  }

  protected cancel(): void {
    this.cancelledOutput.emit();
  }

  protected isFormValid(): boolean {
    return Boolean(this.title$$() && this.ticker$$() && this.symbol$$() && this.symbolPosEnum$$());
  }

  protected isEditing(): boolean {
    return Boolean(this.currencyInput()?.id);
  }

  protected symbolPositionItems(): DropdownItem[] {
    return [
      { value: SymbolPosition.BEFORE, label: this.t$$().money.currencies.before },
      { value: SymbolPosition.AFTER, label: this.t$$().money.currencies.after },
    ];
  }

  private resetForm(): void {
    this.title$$.set('');
    this.ticker$$.set('');
    this.symbol$$.set('');
    this.symbolPosEnum$$.set(SymbolPosition.BEFORE);
    this.whitespace$$.set(false);
  }
}
