import { Component, computed, inject, signal } from '@angular/core';
import { DeviceInfoService } from '@app/services/device-info.service';
import { I18nService } from '@app/services/i18n.service';
import { MoneyLayoutPrefsService } from '@app/services/money-layout-prefs.service';
import { MoneyService } from '@app/services/money.service';
import { moveToAdjacentList, splitIntoLists } from '@app/shared/account-lists';
import { SwipeRow } from '@app/shared/components/swipe-row/swipe-row';
import { convertAmount, parseTransactionDetails } from '@app/shared/money-utils';
import { groupNumberText } from '@app/shared/number-format';
import {
  Account,
  AccountKind,
  Currency,
  Organization,
  SymbolPosition,
  Transaction,
  TransactionKind,
} from '@app/shared/types';
import { itemAt } from '@app/shared/utils';
import { VButton } from '@ui-kit/components/v-button/v-button';
import { VExpand } from '@ui-kit/components/v-expand/v-expand';
import { IconName, VIcon } from '@ui-kit/components/v-icon/v-icon';
import { injectRowActionButtonSize } from '@app/components/money/money-sizes';

interface BalanceList {
  accounts: Account[];
  total: string;
  isTotalVisible: boolean;
  canMoveUp: boolean;
  canMoveDown: boolean;
}

@Component({
  selector: 'accounts-balance',
  templateUrl: './accounts-balance.html',
  imports: [SwipeRow, VButton, VExpand, VIcon],
})
export class AccountsBalance {
  protected readonly Icon = IconName;
  protected readonly t$$ = inject(I18nService).t$$;

  // Edit this array to control the display order of accounts (by account ID).
  // Accounts not listed here will appear at the end in their default order.
  private readonly ACCOUNT_DISPLAY_ORDER: readonly number[] = [3, 15, 16, 1, 14];

  private readonly moneyService = inject(MoneyService);
  private readonly layoutPrefs = inject(MoneyLayoutPrefsService);

  // Folded or not is remembered in this browser only. Folded, the header line reads as the total.
  protected readonly isExpanded$$ = this.layoutPrefs.isBalancesExpanded$$.asReadonly();
  // The header is tapped to fold, so on a touch screen its line and the total go a size up.
  protected readonly isTouch$$ = inject(DeviceInfoService).isTouch$$;
  protected readonly actionButton$$ = injectRowActionButtonSize();
  protected readonly headerTitle$$ = computed(() =>
    this.isExpanded$$() ? this.t$$().money.balances.title : this.t$$().money.balances.total,
  );

  protected readonly convertToUnifiedCurrency$$ = computed(() => this.moneyService.convertToUnifiedCurrency$$());
  private readonly displayCurrency$$ = computed(() => this.moneyService.displayCurrency$$());
  private readonly today = new Date().toISOString().substring(0, 10);
  private readonly latestRates$$ = computed(() => this.moneyService.getRatesForDate(this.today) ?? {});

  private readonly accounts$$ = computed(() => this.moneyService.accounts$$());
  private readonly currencies$$ = computed(() => this.moneyService.currencies$$());
  private readonly organizations$$ = computed(() => this.moneyService.organizations$$());

  private readonly activeAccounts$$ = computed(() => {
    const accounts = this.accounts$$().filter((a) => !a.isArchived);
    if (!this.ACCOUNT_DISPLAY_ORDER.length) return accounts;
    const orderMap = new Map(this.ACCOUNT_DISPLAY_ORDER.map((id, idx) => [id, idx]));
    return [...accounts].sort((a, b) => {
      const ia = a.id != null ? (orderMap.get(a.id) ?? Infinity) : Infinity;
      const ib = b.id != null ? (orderMap.get(b.id) ?? Infinity) : Infinity;
      return ia - ib;
    });
  });

  private readonly balancesMap$$ = computed((): Map<number, number> => {
    const balances = new Map<number, number>();
    this.accounts$$().forEach((a) => {
      if (a.id) balances.set(a.id, 0);
    });
    for (const tx of this.moneyService.transactions$$()) {
      const delta = this.getTxDelta(tx);
      balances.set(tx.accountId, (balances.get(tx.accountId) ?? 0) + delta);
    }
    return balances;
  });

  private readonly displayCurrencyInfo$$ = computed(() =>
    this.currencies$$().find((c) => c.ticker === this.displayCurrency$$()),
  );

  protected readonly balanceLists$$ = computed((): BalanceList[] =>
    splitIntoLists(this.activeAccounts$$(), this.layoutPrefs.accountPlacement$$()).map((accounts, index, lists) => {
      const total = this.getTotal(accounts);
      return {
        accounts,
        total,
        // A lone account already shown in the display currency would only be repeated by the total.
        isTotalVisible: accounts.length > 1 || this.getBalance(itemAt(accounts, 0)) !== total,
        canMoveUp: index > 0,
        // A lone account of the last list would only move into a new list of its own.
        canMoveDown: index < lists.length - 1 || accounts.length > 1,
      };
    }),
  );

  // The first list is the main one: the lists below it are set apart and stay out of the folded total.
  protected readonly mainTotal$$ = computed(() => this.balanceLists$$()[0]?.total);

  // The one row swiped open to its move buttons (touch screens).
  protected readonly openRowId$$ = signal<number | null>(null);

  protected onOpened(event: CustomEvent<boolean>): void {
    this.layoutPrefs.isBalancesExpanded$$.set(event.detail);
  }

  protected onRowOpenChange(accountId: number, isOpen: boolean): void {
    if (isOpen) {
      this.openRowId$$.set(accountId);
    } else if (this.openRowId$$() === accountId) {
      this.openRowId$$.set(null);
    }
  }

  protected moveAccount(account: Account, step: -1 | 1): void {
    this.layoutPrefs.accountPlacement$$.update((placement) =>
      moveToAdjacentList(this.accounts$$(), placement, account, step),
    );
  }

  protected getKindIcon(account: Account): IconName {
    switch (account.kind) {
      case AccountKind.CASH:
        return IconName.UniversalCurrencyAlt;
      case AccountKind.CARD:
        return IconName.CreditCard;
      case AccountKind.CHECKING:
        return IconName.AccountBalance;
      case AccountKind.DEPOSIT:
        return IconName.Savings;
      case AccountKind.BROKERAGE:
        return IconName.CandlestickChart;
      case AccountKind.CRYPTO:
        return IconName.CurrencyBitcoin;
      default:
        return IconName.AccountBalanceWallet;
    }
  }

  protected getOrgLogoSrc(account: Account): string | null {
    if (!account.organizationId) return null;
    const org = this.organizations$$().find((o: Organization) => o.id === account.organizationId);
    if (!org?.logoBase64) return null;
    return `data:image/png;base64,${org.logoBase64}`;
  }

  protected getBalance(account: Account): string {
    if (!account.id) return '';
    const balance = this.balancesMap$$().get(account.id) ?? 0;
    const currency = this.getCurrency(account);
    if (!currency) return this.formatNumber(balance);

    if (!this.convertToUnifiedCurrency$$() || currency.ticker === this.displayCurrency$$()) {
      return this.formatWithCurrency(balance, currency);
    }
    return this.formatDisplayAmount(this.toDisplayAmount(balance, currency));
  }

  // Sum of the accounts, always in the display currency at the latest rates: rows may show native
  // amounts, but the accounts span several currencies.
  private getTotal(accounts: readonly Account[]): string {
    let total = 0;
    for (const account of accounts) {
      if (!account.id) continue;
      const balance = this.balancesMap$$().get(account.id) ?? 0;
      total += this.toDisplayAmount(balance, this.getCurrency(account));
    }
    return this.formatDisplayAmount(total);
  }

  private getCurrency(account: Account): Currency | undefined {
    return this.currencies$$().find((c) => c.id === account.currencyId);
  }

  // An account without a currency has nothing to convert from, so its amount stays as is.
  private toDisplayAmount(amount: number, currency: Currency | undefined): number {
    if (!currency) return amount;
    return convertAmount(amount, currency.ticker, this.displayCurrency$$(), this.latestRates$$());
  }

  private formatDisplayAmount(amount: number): string {
    const currency = this.displayCurrencyInfo$$();
    return currency ? this.formatWithCurrency(amount, currency) : this.formatNumber(amount);
  }

  private formatWithCurrency(amount: number, currency: Currency): string {
    const ws = currency.whitespace ? ' ' : '';
    const formatted = this.formatNumber(amount);
    if (currency.symbolPosEnum === SymbolPosition.BEFORE) return `${currency.symbol}${ws}${formatted}`;
    return `${formatted}${ws}${currency.symbol}`;
  }

  private formatNumber(amount: number): string {
    return groupNumberText(amount.toFixed(2));
  }

  private getTxDelta(tx: Transaction): number {
    if (tx.kind === TransactionKind.INCOME) return tx.amount;
    if (tx.kind === TransactionKind.EXPENSE) return -tx.amount;
    if (tx.kind === TransactionKind.INVEST_BUY) return -tx.amount;
    if (tx.kind === TransactionKind.INVEST_SELL || tx.kind === TransactionKind.INVEST_DIVIDEND) return tx.amount;
    if (tx.kind !== TransactionKind.TRANSFER) return 0;
    const details = parseTransactionDetails(tx.detailsJSON);
    if (details?.direction === 'out') return -tx.amount;
    if (details?.direction === 'in') return tx.amount;
    return 0;
  }
}
