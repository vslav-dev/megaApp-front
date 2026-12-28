import {
  Component,
  ElementRef,
  computed,
  effect,
  inject,
  linkedSignal,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { MoneyFabLayer } from '@app/components/money/money-screen-mode';
import { injectRowActionButtonSize, injectRowScale } from '@app/components/money/money-sizes';
import { DeviceInfoService } from '@app/services/device-info.service';
import { I18nService } from '@app/services/i18n.service';
import { KeyboardService } from '@app/services/keyboard.service';
import { MoneyComputeService } from '@app/services/money-compute.service';
import {
  MAX_TRANSACTIONS_LIST_HEIGHT_PX,
  MIN_TRANSACTIONS_LIST_HEIGHT_PX,
  MoneyLayoutPrefsService,
} from '@app/services/money-layout-prefs.service';
import { MoneyService } from '@app/services/money.service';
import { BlockTitle } from '@app/shared/components/block-title/block-title';
import { DefaultModal } from '@app/shared/components/default-modal/default-modal';
import { Fab, FabTone } from '@app/shared/components/fab/fab';
import { FormModal } from '@app/shared/components/form-modal/form-modal';
import { SwipeRow } from '@app/shared/components/swipe-row/swipe-row';
import { sumDayTotals } from '@app/shared/day-totals';
import { isInMonthRange } from '@app/shared/money-chart-range';
import { SeriesChart, filterByEnabledSeries } from '@app/shared/money-series';
import { areArraysShallowEqual, convertAmount, parseTransactionDetails } from '@app/shared/money-utils';
import { groupNumberText } from '@app/shared/number-format';
import {
  AccountKind,
  Asset,
  Currency,
  Organization,
  SymbolPosition,
  Transaction,
  TransactionKind,
} from '@app/shared/types';
import { itemAt } from '@app/shared/utils';
import { VButton } from '@ui-kit/components/v-button/v-button';
import { VCard } from '@ui-kit/components/v-card/v-card';
import { IconName, VIcon } from '@ui-kit/components/v-icon/v-icon';
import { TransactionForm } from './transaction-form/transaction-form';

interface TransactionGroup {
  date: string;
  dateDisplay: string;
  transactions: Transaction[];
}

type AmountSign = '+' | '-' | '';

interface DayTotalsDisplay {
  income: string | null;
  expense: string | null;
}

interface GroupMeasurement {
  startY: number;
  height: number;
  group: TransactionGroup;
}

@Component({
  selector: 'transactions-list',
  templateUrl: './transactions-list.html',
  styleUrl: './transactions-list.scss',
  imports: [BlockTitle, DefaultModal, Fab, FormModal, SwipeRow, TransactionForm, VButton, VCard, VIcon],
  host: {
    '(window:scroll)': 'onWindowScroll()',
    '(window:resize)': 'onWindowScroll()',
  },
})
export class TransactionsList {
  protected readonly Icon = IconName;
  protected readonly FabTone = FabTone;
  // The first FAB above the navigation hamburger.
  protected readonly MoneyFabLayer = MoneyFabLayer;

  private readonly deviceInfoService = inject(DeviceInfoService);
  private readonly moneyService = inject(MoneyService);
  private readonly moneyComputeService = inject(MoneyComputeService);
  private readonly i18nService = inject(I18nService);
  protected readonly t$$ = this.i18nService.t$$;
  private readonly keyboardService = inject(KeyboardService);

  private readonly shortcutSubscription = this.keyboardService
    .shortcut$({
      code: 'KeyN',
      when: () => !this.showForm$$(),
    })
    .pipe(takeUntilDestroyed())
    .subscribe(() => {
      this.showNewTransactionForm();
    });

  private readonly currencies$$ = computed(() => this.moneyService.currencies$$());
  private readonly categories$$ = computed(() => this.moneyService.categories$$());
  private readonly accounts$$ = computed(() => this.moneyService.accounts$$());
  private readonly organizations$$ = computed(() => this.moneyService.organizations$$());
  private readonly assets$$ = computed(() => this.moneyService.assets$$());
  private readonly displayCurrency$$ = computed(() => this.moneyService.displayCurrency$$());
  private readonly displayCurrencyInfo$$ = computed(() =>
    this.currencies$$().find((currency) => currency.ticker === this.displayCurrency$$()),
  );
  private readonly currencyByAccountId$$ = computed(() => {
    const currencyById = new Map(this.currencies$$().map((currency) => [currency.id, currency]));
    const currencyByAccountId = new Map<number, Currency>();
    for (const account of this.accounts$$()) {
      const currency = currencyById.get(account.currencyId);
      if (account.id !== undefined && currency) currencyByAccountId.set(account.id, currency);
    }
    return currencyByAccountId;
  });
  protected readonly isRatesReady$$ = computed(() => this.moneyService.isDataReady$$());
  protected readonly convertToUnifiedCurrency$$ = this.moneyService.convertToUnifiedCurrency$$;

  // The compact layout has no charts, so there is nothing to follow: the setting (synced from a
  // desktop) does not filter the list there, and the chart models it would need are never built.
  protected readonly isLinkedToCharts$$ = computed(
    () => this.moneyService.linkTransactionsToCharts$$() && !this.deviceInfoService.isCompact$$(),
  );

  // With the "follow charts" mode on, only transactions feeding a checked chart series are listed —
  // the same series resolver the charts are built with. Off: the very same array, no copy.
  private readonly visibleTransactions$$ = computed(() => {
    const transactions = this.moneyService.transactions$$();
    if (!this.isLinkedToCharts$$()) return transactions;
    return filterByEnabledSeries(transactions, this.moneyComputeService.seriesResolver$$(), {
      [SeriesChart.EXPENSE]: this.moneyService.enabledExpenseSeriesIds$$(),
      [SeriesChart.INCOME]: this.moneyService.enabledIncomeSeriesIds$$(),
    });
  });

  // A shorter list can leave the scroll window past its end; start from the top after any filter change.
  private readonly scrollToTopOnFilterChange = effect(() => {
    if (!this.isLinkedToCharts$$()) return;
    this.moneyService.enabledExpenseSeriesIds$$();
    this.moneyService.enabledIncomeSeriesIds$$();
    this.moneyComputeService.seriesMonthRange$$();
    untracked(() => this.scrollContainerElem()?.nativeElement.scrollTo({ top: 0 }));
  });

  private readonly groupedTransactions$$ = computed(() => this.groupTransactionsByDate());

  // The "follow charts" mode also keeps only the period the charts show. Whole days are cut from the
  // groups built above, so dragging the range slider never filters or groups the transactions again.
  private readonly visibleGroups$$ = computed(() => {
    const groups = this.groupedTransactions$$();
    const range = this.isLinkedToCharts$$() ? this.moneyComputeService.seriesMonthRange$$() : null;
    return range ? groups.filter((group) => isInMonthRange(group.date, range)) : groups;
  });

  protected readonly isDeleteConfirmOpen$$ = signal(false);

  private readonly pendingDeleteId$$ = signal<number | null>(null);

  protected readonly showForm$$ = signal(false);
  protected readonly formDateISO$$ = signal<string | null>(null);
  protected readonly editingTransaction$$ = signal<Transaction | null>(null);

  private readonly scrollContainerElem = viewChild<ElementRef<HTMLDivElement>>('scrollContainer');

  private readonly HEADER_HEIGHT = 24;
  private readonly GROUP_BOTTOM_MARGIN = 16;
  private readonly BUFFER_PX = 1200;

  // Rows have fixed heights so the virtual window can be computed without measuring: 48px is a
  // comfortable finger target (Material 48dp, Apple 44pt), 32px keeps the mouse layout dense.
  protected readonly rowScale$$ = injectRowScale();
  protected readonly rowHeightPx$$ = computed(() => (this.deviceInfoService.isTouch$$() ? 48 : 32));
  protected readonly actionButton$$ = injectRowActionButtonSize();

  protected readonly savedHeightPx$$ = inject(MoneyLayoutPrefsService).transactionsListHeightPx$$;
  // The shown height: the saved one, or the one being tried in the block settings.
  protected readonly heightPx$$ = linkedSignal(() => this.savedHeightPx$$());
  protected readonly minHeightPx = MIN_TRANSACTIONS_LIST_HEIGHT_PX;
  protected readonly maxHeightPx = MAX_TRANSACTIONS_LIST_HEIGHT_PX;

  // Compact layout: the list has no box of its own and scrolls with the page (one scroll, no nested
  // one on a phone); the virtual window then follows the page scroll and the window height.
  protected readonly isPageScroll$$ = this.deviceInfoService.isCompact$$;
  private readonly windowHeightPx$$ = signal(window.innerHeight);
  private readonly viewportHeightPx$$ = computed(() =>
    this.isPageScroll$$() ? this.windowHeightPx$$() : this.heightPx$$(),
  );

  private readonly scrollTop$$ = signal(0);

  protected readonly isAtTop$$ = computed(() => this.scrollTop$$() === 0);

  // At most one row has its swipe actions open; any scroll closes it.
  protected readonly openRowId$$ = signal<number | null>(null);
  // Days whose totals a tap has revealed (touch screens; a mouse reveals them on hover).
  protected readonly revealedDayTotals$$ = signal<ReadonlySet<string>>(new Set());

  private readonly groupMeasurements$$ = computed<GroupMeasurement[]>(() => {
    const groups = this.visibleGroups$$();
    const rowHeight = this.rowHeightPx$$();
    let y = 0;
    return groups.map((group) => {
      const height = this.HEADER_HEIGHT + group.transactions.length * rowHeight + this.GROUP_BOTTOM_MARGIN;
      const measurement: GroupMeasurement = { startY: y, height, group };
      y += height;
      return measurement;
    });
  });

  protected readonly totalScrollHeight$$ = computed(() => {
    const measurements = this.groupMeasurements$$();
    const last = measurements.at(-1);
    if (!last) return 0;
    return last.startY + last.height;
  });

  // Scrolling inside the same set of groups yields an equal window, so nothing derived from it reruns.
  protected readonly visibleMeasurements$$ = computed(
    () => {
      const measurements = this.groupMeasurements$$();
      const scrollTop = this.scrollTop$$();
      const visibleBottom = scrollTop + this.viewportHeightPx$$();
      return measurements.filter(
        (m) => m.startY + m.height > scrollTop - this.BUFFER_PX && m.startY < visibleBottom + this.BUFFER_PX,
      );
    },
    { equal: areArraysShallowEqual },
  );

  // Sums for the rendered days only, of exactly the transactions listed for each (so the follow-charts
  // filter applies), always in the display currency: rows may show native amounts, but a day spans
  // several accounts. Rates are the last known ones on or before the day (see getRatesForDate).
  protected readonly dayTotalsByDate$$ = computed(() => {
    const totalsByDate = new Map<string, DayTotalsDisplay>();
    for (const { group } of this.visibleMeasurements$$()) {
      if (!this.hasUsefulTotals(group.transactions)) continue;
      const totals = sumDayTotals(group.transactions, (transaction) =>
        this.toDisplayAmount(transaction.accountId, transaction.amount, transaction.dateISO),
      );
      totalsByDate.set(group.date, {
        income: totals.income === null ? null : this.formatDisplayAmount(totals.income, '+'),
        expense: totals.expense === null ? null : this.formatDisplayAmount(totals.expense, '-'),
      });
    }
    return totalsByDate;
  });

  protected readonly paddingTop$$ = computed(() => {
    return this.visibleMeasurements$$()[0]?.startY ?? 0;
  });

  protected readonly paddingBottom$$ = computed(() => {
    const visible = this.visibleMeasurements$$();
    const total = this.totalScrollHeight$$();
    const last = visible.at(-1);
    if (!last) return total;
    return total - (last.startY + last.height);
  });

  protected onScroll(event: Event): void {
    if (this.isPageScroll$$()) return;
    this.openRowId$$.set(null);
    this.scrollTop$$.set((event.target as HTMLElement).scrollTop);
  }

  // Page scroll in the compact layout: how far the list's top has gone above the viewport.
  protected onWindowScroll(): void {
    const container = this.scrollContainerElem()?.nativeElement;
    if (!this.isPageScroll$$() || !container) return;
    this.openRowId$$.set(null);
    this.windowHeightPx$$.set(window.innerHeight);
    this.scrollTop$$.set(Math.max(0, -container.getBoundingClientRect().top));
  }

  protected toggleDayTotals(date: string): void {
    this.revealedDayTotals$$.update((dates) => {
      const next = new Set(dates);
      if (!next.delete(date)) next.add(date);
      return next;
    });
  }

  protected onRowOpenChange(transactionId: number, isOpen: boolean): void {
    if (isOpen) {
      this.openRowId$$.set(transactionId);
    } else if (this.openRowId$$() === transactionId) {
      this.openRowId$$.set(null);
    }
  }

  protected showNewTransactionForm(): void {
    this.formDateISO$$.set(this.getTodayDateISO());
    this.editingTransaction$$.set(null);
    this.showForm$$.set(true);
  }

  protected showEditTransactionForm(transaction: Transaction): void {
    this.editingTransaction$$.set(transaction);
    this.formDateISO$$.set(null);
    this.showForm$$.set(true);
  }

  protected hideForm(): void {
    this.showForm$$.set(false);
  }

  protected getKindDisplayName(kind: TransactionKind): string {
    return this.t$$().money.kinds[kind];
  }

  protected getPrimaryLine(transaction: Transaction): string {
    if (transaction.kind === TransactionKind.TRANSFER) {
      return this.getTransferAccountLine(transaction);
    }

    if (this.isInvestKind(transaction.kind)) {
      return `${this.getAccountTitle(transaction.accountId)} - ${this.getKindDisplayName(transaction.kind)}`;
    }

    return this.getAccountTitle(transaction.accountId);
  }

  protected getAccountKindIcon(accountId: number): IconName {
    const account = this.accounts$$().find((a) => a.id === accountId);
    if (!account) return IconName.AccountBalanceWallet;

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

  protected getAccountOrgLogoSrc(accountId: number): string | null {
    const account = this.accounts$$().find((a) => a.id === accountId);
    if (!account?.organizationId) return null;

    const org = this.organizations$$().find((o: Organization) => o.id === account.organizationId);
    if (!org?.logoBase64) return null;

    return `data:image/png;base64,${org.logoBase64}`;
  }

  protected getTransferOrgLogoSrc(transaction: Transaction): string | null {
    const twin = this.getTwinTransaction(transaction);
    if (!twin) return null;
    return this.getAccountOrgLogoSrc(twin.accountId);
  }

  protected getTransferAccountKindIcon(transaction: Transaction): IconName {
    const twin = this.getTwinTransaction(transaction);
    if (!twin) return IconName.AccountBalanceWallet;
    return this.getAccountKindIcon(twin.accountId);
  }

  protected getInvestSharesLine(transaction: Transaction): string | null {
    if (!this.isInvestKind(transaction.kind)) return null;

    const details = parseTransactionDetails(transaction.detailsJSON);
    const assetId = this.toPositiveNumber(details?.assetId);
    if (assetId == null) return null;

    const ticker = this.getAssetTicker(assetId);
    if (transaction.kind === TransactionKind.INVEST_DIVIDEND) {
      return ticker;
    }

    const quantity = this.toPositiveNumber(details?.quantity);
    if (quantity == null) return ticker;

    const sign = transaction.kind === TransactionKind.INVEST_BUY ? '+' : '-';
    return this.t$$().money.transactions.shares(`${sign}${this.formatSharesQuantity(quantity)}`, ticker);
  }

  protected getAccountTitle(accountId: number): string {
    const account = this.accounts$$().find((a) => a.id === accountId);
    return account ? account.title : this.t$$().money.accounts.unknown;
  }

  protected getTransferAccountLine(transaction: Transaction): string {
    const twin = this.getTwinTransaction(transaction);
    if (!twin) return this.getAccountTitle(transaction.accountId);
    return `${this.getAccountTitle(transaction.accountId)} → ${this.getAccountTitle(twin.accountId)}`;
  }

  protected getCategoryName(categoryId?: number | null): string | null {
    if (!categoryId) return null;
    const normalizedCategoryId = Number(categoryId);
    const category = this.categories$$().find((c) => Number(c.id) === normalizedCategoryId);
    if (!category) return this.t$$().money.categories.unknown;
    return category.name;
  }

  protected formatAmount(transaction: Transaction): string {
    const currency = this.currencyByAccountId$$().get(transaction.accountId);
    if (!currency) return transaction.amount.toString();

    const sign = this.getAmountSign(transaction.kind);
    if (!this.convertToUnifiedCurrency$$() || currency.ticker === this.displayCurrency$$()) {
      return this.formatWithCurrency(transaction.amount, currency, sign);
    }

    const converted = this.toDisplayAmount(transaction.accountId, transaction.amount, transaction.dateISO);
    return this.formatDisplayAmount(converted, sign);
  }

  protected toggleConvertToUnifiedCurrency(): void {
    this.moneyService.setConvertToUnifiedCurrency(!this.convertToUnifiedCurrency$$());
  }

  protected formatTransferAmounts(transaction: Transaction): string {
    const twin = this.getTwinTransaction(transaction);
    if (!twin) return this.formatAmount(transaction);

    if (!this.convertToUnifiedCurrency$$()) {
      return `${this.formatPlainAmount(transaction.accountId, transaction.amount)} → ${this.formatPlainAmount(twin.accountId, twin.amount)}`;
    }

    const fromConverted = this.toDisplayAmount(transaction.accountId, transaction.amount, transaction.dateISO);
    const toConverted = this.toDisplayAmount(twin.accountId, twin.amount, transaction.dateISO);
    return `≈ ${this.formatDisplayAmount((fromConverted + toConverted) / 2, '')}`;
  }

  protected transactionKindIsIncome(transaction: Transaction): boolean {
    return transaction.kind === TransactionKind.INCOME;
  }

  protected getAmountColor(transaction: Transaction): string | null {
    if (transaction.kind === TransactionKind.INCOME || transaction.kind === TransactionKind.INVEST_DIVIDEND)
      return 'var(--v-color-success)';
    if (transaction.kind === TransactionKind.EXPENSE) return 'var(--v-color-text-danger)';
    return null;
  }

  private isInvestKind(kind: TransactionKind): boolean {
    return (
      kind === TransactionKind.INVEST_BUY ||
      kind === TransactionKind.INVEST_SELL ||
      kind === TransactionKind.INVEST_DIVIDEND
    );
  }

  private getAssetTicker(assetId: number): string {
    const asset = this.assets$$().find((item: Asset) => item.id === assetId);
    return asset?.ticker ?? this.t$$().money.transactions.assetFallback(assetId);
  }

  private toPositiveNumber(value: unknown): number | null {
    const numberValue = Number(value);
    if (!Number.isFinite(numberValue) || numberValue <= 0) return null;
    return numberValue;
  }

  private formatSharesQuantity(quantity: number): string {
    return this.i18nService.formatNumber(quantity, { minimumFractionDigits: 0, maximumFractionDigits: 8 });
  }

  private getAmountSign(kind: TransactionKind): AmountSign {
    return kind === TransactionKind.INCOME ? '+' : kind === TransactionKind.EXPENSE ? '-' : '';
  }

  // A lone transaction already shown in the display currency would only be repeated by the day totals.
  private hasUsefulTotals(transactions: readonly Transaction[]): boolean {
    if (transactions.length > 1) return true;
    if (this.convertToUnifiedCurrency$$()) return false;
    const currency = this.currencyByAccountId$$().get(itemAt(transactions, 0).accountId);
    return currency !== undefined && currency.ticker !== this.displayCurrency$$();
  }

  // The amount in the display currency, at the rates last known on or before the date. An account
  // without a currency has nothing to convert from, so its amount stays as is.
  private toDisplayAmount(accountId: number, amount: number, dateISO: string): number {
    const currency = this.currencyByAccountId$$().get(accountId);
    if (!currency) return amount;
    const rates = this.moneyService.getRatesForDate(dateISO) ?? {};
    return convertAmount(amount, currency.ticker, this.displayCurrency$$(), rates);
  }

  private formatDisplayAmount(amount: number, sign: AmountSign): string {
    const currency = this.displayCurrencyInfo$$();
    return currency ? this.formatWithCurrency(amount, currency, sign) : this.formatNumber(amount);
  }

  private formatWithCurrency(
    amount: number,
    currency: { symbol: string; whitespace?: boolean | null; symbolPosEnum: SymbolPosition },
    sign: AmountSign,
  ): string {
    const whitespace = currency.whitespace ? ' ' : '';
    const formatted = this.formatNumber(amount);
    if (currency.symbolPosEnum === SymbolPosition.BEFORE) {
      return `${currency.symbol}${whitespace}${sign}${formatted}`;
    }
    return `${sign}${formatted}${whitespace}${currency.symbol}`;
  }

  private formatPlainAmount(accountId: number, amount: number): string {
    const currency = this.currencyByAccountId$$().get(accountId);
    if (!currency) return amount.toFixed(2);
    return this.formatWithCurrency(amount, currency, '');
  }

  private formatNumber(amount: number): string {
    return groupNumberText(amount.toFixed(2));
  }

  private getTwinTransaction(transaction: Transaction): Transaction | null {
    if (!transaction.twinId) return null;
    return this.moneyService.transactions$$().find((item) => item.id === transaction.twinId) ?? null;
  }

  private shouldDisplayTransaction(transaction: Transaction): boolean {
    if (transaction.kind !== TransactionKind.TRANSFER) return true;
    if (!transaction.twinId || !transaction.id) return true;
    return transaction.id < transaction.twinId;
  }

  protected deleteTransaction(id: number): void {
    this.openConfirmationModal(id);
  }

  private openConfirmationModal(id: number): void {
    this.pendingDeleteId$$.set(id);
    this.isDeleteConfirmOpen$$.set(true);
  }

  protected closeConfirmationModal(): void {
    this.isDeleteConfirmOpen$$.set(false);
    this.pendingDeleteId$$.set(null);
  }

  protected onDeleteConfirmed(): void {
    const id = this.pendingDeleteId$$();
    this.isDeleteConfirmOpen$$.set(false);
    this.pendingDeleteId$$.set(null);
    if (!id) return;
    this.moneyService.deleteTransaction(id);
  }

  private groupTransactionsByDate(): TransactionGroup[] {
    const transactions = this.visibleTransactions$$();
    const transactionsByDateMap = new Map<string, TransactionGroup>();

    transactions.forEach((transaction) => {
      if (!this.shouldDisplayTransaction(transaction)) return;
      const dateIsoKey = transaction.dateISO;

      if (!transactionsByDateMap.has(dateIsoKey)) {
        transactionsByDateMap.set(dateIsoKey, {
          date: dateIsoKey,
          dateDisplay: this.formatDate(transaction.dateISO),
          transactions: [],
        });
      }

      transactionsByDateMap.get(dateIsoKey)!.transactions.push(transaction);
    });

    const groupsSortedByDate = Array.from(transactionsByDateMap.values()).sort((a, b) => b.date.localeCompare(a.date));

    return groupsSortedByDate;
  }

  private formatDate(dateISO: string): string {
    const date = new Date(dateISO + 'T00:00:00');
    const currentYear = new Date().getFullYear();
    const options: Intl.DateTimeFormatOptions = {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
    };

    if (date.getFullYear() !== currentYear) {
      options.year = 'numeric';
    }

    return this.i18nService.formatDate(date, options);
  }

  private getTodayDateISO(): string {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }
}
