import { Component, effect, inject, input, output, signal } from '@angular/core';
import { DeviceInfoService } from '@app/services/device-info.service';
import { I18nService } from '@app/services/i18n.service';
import { MoneyService } from '@app/services/money.service';
import { FormActions } from '@app/shared/components/form-actions/form-actions';
import { Account, AccountKind, Currency, Organization } from '@app/shared/types';
import { VCheckbox } from '@ui-kit/components/v-checkbox/v-checkbox';
import { VChipSelect } from '@ui-kit/components/v-chip-select/v-chip-select';
import { DropdownItem, VDropdown } from '@ui-kit/components/v-dropdown/v-dropdown';
import { VInput } from '@ui-kit/components/v-input/v-input';

@Component({
  selector: 'account-form',
  templateUrl: './account-form.html',
  imports: [FormActions, VChipSelect, VDropdown, VCheckbox, VInput],
})
export class AccountForm {
  public readonly accountInput = input<Account | null>(null);
  public readonly currenciesInput = input<Currency[]>([]);
  public readonly organizationsInput = input<Organization[]>([]);

  public readonly savedOutput = output<void>();
  public readonly cancelledOutput = output<void>();

  protected readonly t$$ = inject(I18nService).t$$;
  // Compact layout: one field per line, choices as chips.
  protected readonly isCompact$$ = inject(DeviceInfoService).isCompact$$;
  private readonly moneyService = inject(MoneyService);

  protected readonly title$$ = signal('');
  protected readonly currencyId$$ = signal<string | null>(null);
  protected readonly isInvest$$ = signal(false);
  protected readonly isArchived$$ = signal(false);
  protected readonly kind$$ = signal<AccountKind | null>(null);
  protected readonly organizationId$$ = signal<string | null>(null);

  public constructor() {
    effect(() => {
      const currentAccount = this.accountInput();
      if (currentAccount) {
        this.fillForm(currentAccount);
      } else {
        this.resetForm();
      }
    });
  }

  protected async save(): Promise<void> {
    if (!this.isFormValid()) return;

    const accountData: Account = {
      title: this.title$$(),
      currencyId: Number(this.currencyId$$()),
      isInvest: this.isInvest$$(),
      isArchived: this.isArchived$$(),
      kind: this.kind$$() as AccountKind,
      organizationId: this.organizationId$$() ? Number(this.organizationId$$()) : null,
    };

    const currentAccount = this.accountInput();
    if (currentAccount?.id) {
      accountData.id = currentAccount.id;
      if (await this.moneyService.updateAccount(accountData)) {
        this.savedOutput.emit();
      }
    } else {
      if (await this.moneyService.createAccount(accountData)) {
        this.savedOutput.emit();
      }
    }
  }

  protected cancel(): void {
    this.cancelledOutput.emit();
  }

  protected isEditing(): boolean {
    return Boolean(this.accountInput()?.id);
  }

  protected isFormValid(): boolean {
    return Boolean(this.title$$() && this.currencyId$$() && this.kind$$());
  }

  protected currencyItems(): DropdownItem[] {
    return this.currenciesInput().map((currency) => ({
      value: String(currency.id),
      label: `${currency.title} (${currency.ticker})`,
    }));
  }

  // The chips have no "none" item: no chosen chip is no organization.
  protected organizationOptions(): DropdownItem[] {
    return this.organizationsInput().map((org) => ({
      value: String(org.id),
      label: org.title,
    }));
  }

  protected organizationItems(): DropdownItem[] {
    return [{ value: '', label: this.t$$().money.none }, ...this.organizationOptions()];
  }

  protected kindItems(): DropdownItem[] {
    return this.getKindValues().map((kind) => ({
      value: kind,
      label: this.getKindDisplayName(kind),
    }));
  }

  private getKindValues(): AccountKind[] {
    return Object.values(AccountKind);
  }

  private getKindDisplayName(kind: AccountKind): string {
    return this.t$$().money.accountKinds[kind];
  }

  private fillForm(account: Account): void {
    this.title$$.set(account.title);
    this.currencyId$$.set(String(account.currencyId));
    this.isInvest$$.set(account.isInvest);
    this.isArchived$$.set(account.isArchived);
    this.kind$$.set(account.kind);
    this.organizationId$$.set(account.organizationId ? String(account.organizationId) : null);
  }

  private resetForm(): void {
    this.title$$.set('');
    this.currencyId$$.set(null);
    this.isInvest$$.set(false);
    this.isArchived$$.set(false);
    this.kind$$.set(null);
    this.organizationId$$.set(null);
  }
}
