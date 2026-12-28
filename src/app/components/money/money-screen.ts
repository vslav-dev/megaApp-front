import { Component, OnInit, Signal, computed, inject, signal } from '@angular/core';
import { VButton } from '@ui-kit/components/v-button/v-button';
import { VCard } from '@ui-kit/components/v-card/v-card';
import { VExpand } from '@ui-kit/components/v-expand/v-expand';
import { IconName, VIcon } from '@ui-kit/components/v-icon/v-icon';
import { VSlider, VSliderRangeValue } from '@ui-kit/components/v-slider/v-slider';
import { VToggleItem } from '@ui-kit/components/v-toggle/v-toggle';
import { DeviceInfoService } from '@app/services/device-info.service';
import { I18nService } from '@app/services/i18n.service';
import { MoneyComputeService } from '@app/services/money-compute.service';
import { MoneyLayoutPrefsService } from '@app/services/money-layout-prefs.service';
import { MoneyService } from '@app/services/money.service';
import { Fab } from '@app/shared/components/fab/fab';
import { BottomSpacerDirective } from '@app/shared/directives/bottom-spacer.directive';
import { parseIsoParts } from '@app/shared/utils';
import { BalanceChartData } from '@app/shared/types';
import { AccountsBalance } from './accounts-balance/accounts-balance';
import { AccountsList } from './accounts-list/accounts-list';
import { AssetsList } from './assets-list/assets-list';
import { BalancesChart } from './balances-chart/balances-chart';
import { CategoriesList } from './categories-list/categories-list';
import { CurrenciesList } from './currencies-list/currencies-list';
import { ExpenseChart } from './expense-chart/expense-chart';
import { IncomeChart } from './income-chart/income-chart';
import { OrganizationsList } from './organizations-list/organizations-list';
import { TransactionsList } from './transactions-list/transactions-list';
import { MONEY_SETUP_TABS, MoneyFabLayer, MoneyTab } from './money-screen-mode';

@Component({
  selector: 'money-screen',
  templateUrl: './money-screen.html',
  imports: [
    CurrenciesList,
    CategoriesList,
    AccountsList,
    AccountsBalance,
    OrganizationsList,
    AssetsList,
    TransactionsList,
    BalancesChart,
    ExpenseChart,
    IncomeChart,
    VButton,
    VCard,
    VExpand,
    VIcon,
    VSlider,
    BottomSpacerDirective,
    Fab,
  ],
})
export class MoneyScreen implements OnInit {
  protected readonly Icon = IconName;
  protected readonly MoneyTab = MoneyTab;
  protected readonly MoneyFabLayer = MoneyFabLayer;
  protected readonly activeTab$$ = signal<MoneyTab>(MoneyTab.Transactions);
  // The setup tab the compact mode toggle returns to: the first one until another is picked.
  private lastSetupTab: MoneyTab = MoneyTab.Setup;

  private readonly moneyService = inject(MoneyService);
  private readonly moneyComputeService = inject(MoneyComputeService);
  private readonly i18nService = inject(I18nService);
  protected readonly t$$ = this.i18nService.t$$;

  protected readonly isDataReady$$ = this.moneyService.isDataReady$$;
  protected readonly isCompact$$ = inject(DeviceInfoService).isCompact$$;

  // Loading placeholders match each chart card's height: chart canvas + its title and legend.
  private readonly layoutPrefs = inject(MoneyLayoutPrefsService);
  protected readonly expensePlaceholderHeightPx$$ = computed(() => this.layoutPrefs.expenseChartHeightPx$$() + 100);
  protected readonly incomePlaceholderHeightPx$$ = computed(() => this.layoutPrefs.incomeChartHeightPx$$() + 96);
  protected readonly balancesPlaceholderHeightPx$$ = computed(() => this.layoutPrefs.balancesChartHeightPx$$() + 104);

  protected readonly displayCurrency$$ = computed(() => this.moneyService.displayCurrency$$());
  protected readonly displayCurrencySymbol$$ = computed(() => {
    const currency = this.moneyService.currencies$$().find((c) => c.ticker === this.displayCurrency$$());
    return currency?.symbol ?? '₽';
  });

  protected readonly convertToUnifiedCurrency$$ = computed(() => this.moneyService.convertToUnifiedCurrency$$());
  protected readonly linkTransactionsToCharts$$ = computed(() => this.moneyService.linkTransactionsToCharts$$());
  protected readonly isSingleCurrency$$ = this.moneyService.isSingleCurrency$$;
  // The settings block holds the currency choice and chart settings: with one currency on a phone,
  // both are hidden.
  protected readonly isSettingsVisible$$ = computed(() => !this.isSingleCurrency$$() || !this.isCompact$$());
  // Compact layout: the transactions screen has no tab bar, the setup screens share one without the
  // transactions tab; the mode toggle FAB moves between the two. Desktop: one bar with every tab.
  protected readonly isTabBarVisible$$ = computed(
    () => !this.isCompact$$() || this.activeTab$$() !== MoneyTab.Transactions,
  );
  // Shows the screen you'd switch TO, as the food mode toggle does.
  protected readonly modeToggleIcon$$ = computed(() =>
    this.activeTab$$() === MoneyTab.Transactions ? IconName.Settings : IconName.List,
  );

  protected readonly currencyToggleItems: VToggleItem[] = [
    { id: 'RUB', label: '₽' },
    { id: 'KZT', label: '₸' },
    { id: 'USD', label: '$' },
    { id: 'EUR', label: '€' },
  ];

  protected readonly incomeChartData$$ = this.moneyComputeService.visibleIncomeChartData$$;
  protected readonly expenseChartData$$ = this.moneyComputeService.visibleExpenseChartData$$;

  protected readonly chartMonths$$ = this.moneyComputeService.chartMonths$$;
  protected readonly sliderRange$$: Signal<VSliderRangeValue> = this.moneyComputeService.chartRangeIndexes$$;

  protected readonly chartRangeSliderMax$$ = computed(() => Math.max(0, this.chartMonths$$().length - 1));

  protected readonly chartRangeSliderValueList$$ = computed(() => this.chartMonths$$().map((_, i) => i));

  protected readonly sliderStartLabel$$ = computed((): string =>
    this.formatSliderMonth(this.chartMonths$$()[this.sliderRange$$()[0]]),
  );

  protected readonly sliderEndLabel$$ = computed((): string =>
    this.formatSliderMonth(this.chartMonths$$()[this.sliderRange$$()[1]]),
  );

  protected readonly sliderRangeLabel$$ = computed((): string => {
    const [startIdx, endIdx] = this.sliderRange$$();
    const total = endIdx - startIdx + 1;
    if (total <= 0) return '';
    const y = Math.floor(total / 12);
    const m = total % 12;
    const parts: string[] = [];
    const plurals = this.t$$().plurals;
    if (y > 0) parts.push(`${y} ${this.i18nService.plural(y, plurals.year)}`);
    if (m > 0) parts.push(`${m} ${this.i18nService.plural(m, plurals.month)}`);
    return parts.join(' ');
  });

  protected readonly balanceChartDataClipped$$ = computed((): BalanceChartData => {
    const data = this.moneyComputeService.balanceChartData$$();
    const range = this.moneyComputeService.chartMonthRange$$();
    if (!range) return data;
    const [start, end] = range;
    const i0 = data.dates.findIndex((d) => d.substring(0, 7) >= start);
    // Dates ascend, so the last one within the range sits right before the first one past it.
    const firstPastEnd = data.dates.findIndex((d) => d.substring(0, 7) > end);
    const i1 = firstPastEnd === -1 ? data.dates.length - 1 : firstPastEnd - 1;
    if (i0 < 0 || i1 < 0 || i0 > i1) return { dates: [], totals: [], accountSeries: [] };
    return {
      dates: data.dates.slice(i0, i1 + 1),
      totals: data.totals.slice(i0, i1 + 1),
      accountSeries: data.accountSeries.map((s) => ({
        ...s,
        values: s.values.slice(i0, i1 + 1),
        suspendedValues: s.suspendedValues.slice(i0, i1 + 1),
      })),
    };
  });

  protected onChartRangeChange(range: VSliderRangeValue): void {
    const months = this.chartMonths$$();
    const [startIdx, endIdx] = range;
    const maxIdx = months.length - 1;
    this.moneyService.setChartRange(
      startIdx <= 0 ? null : (months[startIdx] ?? null),
      endIdx >= maxIdx ? null : (months[endIdx] ?? null),
    );
  }

  protected setDisplayCurrency(id: string): void {
    if (!id || id === this.moneyService.displayCurrency$$()) return;
    this.moneyService.setDisplayCurrency(id);
  }

  protected toggleConvertToUnifiedCurrency(): void {
    this.moneyService.setConvertToUnifiedCurrency(!this.convertToUnifiedCurrency$$());
  }

  protected toggleLinkTransactionsToCharts(): void {
    this.moneyService.setLinkTransactionsToCharts(!this.linkTransactionsToCharts$$());
  }

  public ngOnInit(): void {
    this.moneyService.loadData();
  }

  protected setActiveTab(tab: MoneyTab): void {
    if (MONEY_SETUP_TABS.includes(tab)) this.lastSetupTab = tab;
    this.activeTab$$.set(tab);
  }

  // Compact layout: switches between the transactions and the setup screens.
  protected toggleMode(): void {
    this.setActiveTab(this.activeTab$$() === MoneyTab.Transactions ? this.lastSetupTab : MoneyTab.Transactions);
  }

  private formatSliderMonth(ym: string | undefined): string {
    if (!ym) return '';
    const [year, month] = parseIsoParts(ym);
    return this.i18nService.formatDate(new Date(year, month - 1, 1), { month: 'short', year: 'numeric' });
  }
}
