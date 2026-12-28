import { Service, Signal, computed, inject, signal } from '@angular/core';
import { I18nService } from '@app/services/i18n.service';
import { SeriesColor, SeriesColorInput, assignSeriesColors } from '@app/shared/categorical-palette';
import { MonthRange, clipExpenseChart, clipIncomeChart } from '@app/shared/money-chart-range';
import {
  EXPENSE_VIRTUAL_SERIES,
  INCOME_VIRTUAL_SERIES,
  incomeVirtualSeriesName,
  SeriesChart,
  SeriesResolver,
  createSeriesResolver,
  EXPENSE_SERIES_ORDER,
  INCOME_SERIES_ORDER,
  SeriesOrder,
  seriesOrderIndex,
} from '@app/shared/money-series';
import {
  areArraysShallowEqual,
  convertAmount,
  generateMonthRange,
  parseTransactionDetails,
  toPositiveNumber,
} from '@app/shared/money-utils';
import { buildPositionLots, buildTradeSeriesIndex } from '@app/shared/position-lots';
import {
  Account,
  Asset,
  BalanceChartAccountSeries,
  BalanceChartData,
  Category,
  CategoryType,
  Currency,
  ExpenseCategory,
  ExpenseChartData,
  IncomeChartCategorySeries,
  IncomeChartData,
  SeriesShare,
  Transaction,
  TransactionKind,
} from '@app/shared/types';
import { itemAt, parseIsoParts } from '@app/shared/utils';
import { MoneyService } from './money.service';

// Native-currency monthly sums. income/expense are keyed month → account → series id (see money-series.ts);
// dividends sit in the income buckets under their virtual series.
interface MonthlyBuckets {
  accountDelta: Record<string, Record<number, number>>;
  fxInvestDelta: Record<string, Record<number, number>>;
  brokerDelta: Record<string, Record<string, number>>;
  income: Record<string, Record<number, Record<number, number>>>;
  expense: Record<string, Record<number, Record<number, number>>>;
}

export interface CategoryColorDraft extends SeriesColorInput {
  categoryType: CategoryType;
}

// The colors preview shows the typical chart: an average over the last year.
const SHARE_WINDOW_MONTHS = 12;

// Series with a positive total, as shares of their sum, ordered like the chart stacks them (names
// not in `order` keep their relative order, after the listed ones).
function toSeriesShares(
  totals: ReadonlyMap<number, number>,
  names: ReadonlyMap<number, string>,
  order: SeriesOrder,
): SeriesShare[] {
  const positive = [...names].filter(([id]) => (totals.get(id) ?? 0) > 0);
  const grandTotal = positive.reduce((sum, [id]) => sum + totals.get(id)!, 0);
  return positive
    .sort(([aId, aName], [bId, bName]) => seriesOrderIndex(order, aId, aName) - seriesOrderIndex(order, bId, bName))
    .map(([id, name]) => ({ id, name, share: totals.get(id)! / grandTotal }));
}

@Service()
export class MoneyComputeService {
  private readonly t$$ = inject(I18nService).t$$;

  private readonly moneyService = inject(MoneyService);
  private readonly fxTickers = new Set(['USD', 'EUR']);

  private readonly accountTickers$$: Signal<Map<number, string>> = computed(() => {
    const currencyById = new Map(this.moneyService.currencies$$().map((c) => [c.id, c]));
    const tickers = new Map<number, string>();
    for (const account of this.moneyService.accounts$$()) {
      const currency = account.id ? currencyById.get(account.currencyId) : undefined;
      if (currency) tickers.set(account.id!, currency.ticker);
    }
    return tickers;
  });

  private readonly assetById$$ = computed(() => {
    const assetById = new Map<number, Asset>();
    for (const asset of this.moneyService.assets$$()) {
      if (asset.id !== undefined) assetById.set(asset.id, asset);
    }
    return assetById;
  });

  // Only buys/sells feed the position lots. Compared element by element, so editing an expense
  // (which keeps every other transaction object) does not recompute the lots.
  private readonly tradeTransactions$$ = computed(
    () =>
      this.moneyService
        .transactions$$()
        .filter((tx) => tx.kind === TransactionKind.INVEST_BUY || tx.kind === TransactionKind.INVEST_SELL),
    { equal: areArraysShallowEqual },
  );

  private readonly positionLots$$ = computed(() =>
    buildPositionLots({
      transactions: this.tradeTransactions$$(),
      assetById: this.assetById$$(),
      accountTickers: this.accountTickers$$(),
      targetTicker: this.moneyService.displayCurrency$$(),
      getRatesForDate: (dateISO) => this.moneyService.getRatesForDate(dateISO),
      now: new Date(),
    }),
  );

  private readonly tradeSeriesIndex$$ = computed(() => buildTradeSeriesIndex(this.positionLots$$()));

  // Which chart series a transaction feeds. Depends on the categories only; the position lots behind
  // buy/sell series are read lazily, so charts resolving expenses/incomes never wait for them.
  public readonly seriesResolver$$: Signal<SeriesResolver> = computed(() =>
    createSeriesResolver(this.moneyService.categories$$(), () => this.tradeSeriesIndex$$()),
  );

  // A category color being edited in the category form, shown on the charts before it is saved.
  private readonly colorDraft$$ = signal<CategoryColorDraft | null>(null);

  public readonly expenseSeriesColors$$: Signal<Map<number, SeriesColor>> = computed(() =>
    this.buildSeriesColors(
      CategoryType.EXPENSE,
      Object.values(EXPENSE_VIRTUAL_SERIES),
      this.draftFor(CategoryType.EXPENSE),
    ),
  );

  public readonly incomeSeriesColors$$: Signal<Map<number, SeriesColor>> = computed(() =>
    this.buildSeriesColors(
      CategoryType.INCOME,
      Object.values(INCOME_VIRTUAL_SERIES),
      this.draftFor(CategoryType.INCOME),
    ),
  );

  public setColorDraft(draft: CategoryColorDraft | null): void {
    this.colorDraft$$.set(draft);
  }

  // How much of the last year's total each series is, in the order the chart stacks them.
  public readonly expenseSeriesShares$$: Signal<SeriesShare[]> = computed(() => this.buildExpenseSeriesShares());

  public readonly incomeSeriesShares$$: Signal<SeriesShare[]> = computed(() => this.buildIncomeSeriesShares());

  // The colors a chart would have if `draft` were saved as a category's color — the live preview in
  // the category form. The draft replaces the stored category with that id, or joins as a new one.
  public previewSeriesColors(categoryType: CategoryType, draft: SeriesColorInput): Map<number, SeriesColor> {
    const virtualSeriesIds =
      categoryType === CategoryType.EXPENSE
        ? Object.values(EXPENSE_VIRTUAL_SERIES)
        : Object.values(INCOME_VIRTUAL_SERIES);
    return this.buildSeriesColors(categoryType, virtualSeriesIds, draft);
  }

  private readonly monthlyBuckets$$: Signal<MonthlyBuckets> = computed(() =>
    this.buildBuckets(
      this.moneyService.transactions$$(),
      this.moneyService.accounts$$(),
      this.moneyService.currencies$$(),
      this.seriesResolver$$(),
    ),
  );

  public readonly balanceChartData$$: Signal<BalanceChartData> = computed(() => this.buildBalanceChartData());

  public readonly incomeChartData$$: Signal<IncomeChartData> = computed(() => this.buildIncomeChartData());

  public readonly expenseChartData$$: Signal<ExpenseChartData> = computed(() => this.buildExpenseChartData());

  // ── Chosen period ─────────────────────────────────────────────────────────

  // Every month any of the charts has data for: the scale of the range slider.
  public readonly chartMonths$$: Signal<string[]> = computed(() => {
    const months = new Set<string>();
    this.balanceChartData$$().dates.forEach((date) => months.add(date.substring(0, 7)));
    this.incomeChartData$$().months.forEach((month) => months.add(month.substring(0, 7)));
    this.expenseChartData$$().monthRows.forEach((row) => months.add(row.period));
    return Array.from(months).sort();
  });

  // The slider thumbs as positions in chartMonths$$. A thumb with no saved month, or with one that is
  // not there any more, stands at its edge.
  public readonly chartRangeIndexes$$: Signal<[number, number]> = computed(
    () => {
      const months = this.chartMonths$$();
      const startIdx = months.indexOf(this.moneyService.chartRangeStart$$() ?? '');
      const endIdx = months.indexOf(this.moneyService.chartRangeEnd$$() ?? '');
      return [Math.max(0, startIdx), endIdx === -1 ? Math.max(0, months.length - 1) : endIdx];
    },
    { equal: areArraysShallowEqual },
  );

  // Null: every month is chosen. Compared by content, so a transaction edit that leaves the period
  // as it was does not look like a new choice.
  public readonly chartMonthRange$$: Signal<MonthRange | null> = computed(
    () => {
      const months = this.chartMonths$$();
      const [startIdx, endIdx] = this.chartRangeIndexes$$();
      const start = months[startIdx];
      const end = months[endIdx];
      if (start === undefined || end === undefined) return null;
      if (startIdx === 0 && endIdx === months.length - 1) return null;
      return [start, end];
    },
    { equal: (a, b) => a === b || (a !== null && b !== null && areArraysShallowEqual(a, b)) },
  );

  // The period of the expense and income charts, and of the transactions list following them: by
  // years they always show the whole history.
  public readonly seriesMonthRange$$: Signal<MonthRange | null> = computed(() =>
    this.moneyService.yearlyMode$$() ? null : this.chartMonthRange$$(),
  );

  public readonly visibleExpenseChartData$$: Signal<ExpenseChartData> = computed(() => {
    const range = this.seriesMonthRange$$();
    const data = this.expenseChartData$$();
    return range ? clipExpenseChart(data, range) : data;
  });

  public readonly visibleIncomeChartData$$: Signal<IncomeChartData> = computed(() => {
    const range = this.seriesMonthRange$$();
    const data = this.incomeChartData$$();
    return range ? clipIncomeChart(data, range) : data;
  });

  // ── Bucket builder ────────────────────────────────────────────────────────

  private buildBuckets(
    transactions: Transaction[],
    accounts: Account[],
    currencies: Currency[],
    resolveSeries: SeriesResolver,
  ): MonthlyBuckets {
    const buckets: MonthlyBuckets = {
      accountDelta: {},
      fxInvestDelta: {},
      brokerDelta: {},
      income: {},
      expense: {},
    };

    const currencyById = new Map(currencies.map((c) => [c.id, c]));
    const fxInvestAccountIds = new Set<number>();
    accounts.forEach((a) => {
      if (!a.id || a.kind !== 'cash' || !a.isInvest) return;
      const currency = currencyById.get(a.currencyId);
      if (currency && this.fxTickers.has(currency.ticker)) fxInvestAccountIds.add(a.id);
    });

    for (const tx of transactions) {
      const { accountId, amount, kind } = tx;
      // A zero income/expense (e.g. a refunded order) carries nothing: no balance delta, no phantom chart series.
      if (amount === 0 && (kind === TransactionKind.INCOME || kind === TransactionKind.EXPENSE)) continue;
      const month = tx.dateISO.substring(0, 7);

      const cashDelta = this.getTxCashDelta(tx);
      if (cashDelta !== 0) {
        buckets.accountDelta[month] ??= {};
        buckets.accountDelta[month][accountId] = (buckets.accountDelta[month][accountId] ?? 0) + cashDelta;
      }

      if (fxInvestAccountIds.has(accountId) && kind === TransactionKind.TRANSFER && cashDelta !== 0) {
        buckets.fxInvestDelta[month] ??= {};
        buckets.fxInvestDelta[month][accountId] = (buckets.fxInvestDelta[month][accountId] ?? 0) + cashDelta;
      }

      if (kind === TransactionKind.INVEST_BUY || kind === TransactionKind.INVEST_SELL) {
        const details = parseTransactionDetails(tx.detailsJSON);
        const assetId = toPositiveNumber(details?.assetId);
        const quantity = toPositiveNumber(details?.quantity);
        if (assetId != null && quantity != null) {
          const key = `${accountId}:${assetId}`;
          buckets.brokerDelta[month] ??= {};
          buckets.brokerDelta[month][key] =
            (buckets.brokerDelta[month][key] ?? 0) + (kind === TransactionKind.INVEST_BUY ? quantity : -quantity);
        }
      }

      // Only these kinds are summed per transaction; buy/sell results come from the position lots.
      if (
        kind !== TransactionKind.EXPENSE &&
        kind !== TransactionKind.INCOME &&
        kind !== TransactionKind.INVEST_DIVIDEND
      ) {
        continue;
      }

      for (const { chart, id } of resolveSeries(tx)) {
        const byMonth = chart === SeriesChart.EXPENSE ? buckets.expense : buckets.income;
        const byAccount = (byMonth[month] ??= {});
        const bySeries = (byAccount[accountId] ??= {});
        bySeries[id] = (bySeries[id] ?? 0) + amount;
      }
    }

    return buckets;
  }

  // ── Balance chart ─────────────────────────────────────────────────────────

  private buildBalanceChartData(): BalanceChartData {
    const buckets = this.monthlyBuckets$$();
    const accounts = this.moneyService.accounts$$();
    const assets = this.moneyService.assets$$();
    const currencies = this.moneyService.currencies$$();
    const targetTicker = this.moneyService.displayCurrency$$();

    if (!accounts.length) return { dates: [], totals: [], accountSeries: [] };

    const currencyById = new Map(currencies.map((c) => [c.id, c]));
    const accountCurrencyTicker = new Map<number, string>();
    const fxInvestAccountIds = new Set<number>();
    accounts.forEach((a) => {
      if (!a.id) return;
      const currency = currencyById.get(a.currencyId);
      if (currency) accountCurrencyTicker.set(a.id, currency.ticker);
      if (a.kind === 'cash' && a.isInvest && currency && this.fxTickers.has(currency.ticker)) {
        fxInvestAccountIds.add(a.id);
      }
    });

    const assetSuspendedSince = new Map<number, string>();
    const assetsById = new Map<number, string>();
    const suspendedAccountIds = new Set<number>();
    assets.forEach((asset) => {
      if (!asset.id) return;
      assetsById.set(asset.id, asset.ticker);
      if (asset.suspendedSince) {
        assetSuspendedSince.set(asset.id, asset.suspendedSince);
        asset.accountIds.forEach((id) => suspendedAccountIds.add(id));
      }
    });

    const allMonthsSet = new Set<string>([
      ...Object.keys(buckets.accountDelta),
      ...Object.keys(buckets.fxInvestDelta),
      ...Object.keys(buckets.brokerDelta),
    ]);
    const sortedMonths = Array.from(allMonthsSet).sort();
    const firstMonth = sortedMonths[0];
    const lastMonth = sortedMonths.at(-1);
    if (firstMonth === undefined || lastMonth === undefined) return { dates: [], totals: [], accountSeries: [] };

    const months = generateMonthRange(firstMonth, lastMonth);

    const cumulativeBalance = new Map<number, number>();
    const cumulativeFxInvest = new Map<number, number>();
    const cumulativeBrokerQty = new Map<string, number>();
    accounts.forEach((a) => {
      if (a.id) cumulativeBalance.set(a.id, 0);
    });

    const seriesMap = new Map<number, { values: number[]; suspendedValues: number[] }>();
    accounts.forEach((a) => {
      if (a.id) seriesMap.set(a.id, { values: [], suspendedValues: [] });
    });

    const dates: string[] = [];
    const totals: number[] = [];

    for (const monthKey of months) {
      const [yr, mo] = parseIsoParts(monthKey);
      const eomDay = new Date(yr, mo, 0).getDate();
      const eomISO = `${yr}-${String(mo).padStart(2, '0')}-${String(eomDay).padStart(2, '0')}`;

      for (const [idStr, delta] of Object.entries(buckets.accountDelta[monthKey] ?? {})) {
        const id = Number(idStr);
        cumulativeBalance.set(id, (cumulativeBalance.get(id) ?? 0) + delta);
      }
      for (const [idStr, delta] of Object.entries(buckets.fxInvestDelta[monthKey] ?? {})) {
        const id = Number(idStr);
        cumulativeFxInvest.set(id, (cumulativeFxInvest.get(id) ?? 0) + delta);
      }
      for (const [key, qty] of Object.entries(buckets.brokerDelta[monthKey] ?? {})) {
        cumulativeBrokerQty.set(key, (cumulativeBrokerQty.get(key) ?? 0) + qty);
      }

      const rates = this.moneyService.getRatesForDate(eomISO);
      let total = 0;

      for (const account of accounts) {
        if (!account.id) continue;
        const series = seriesMap.get(account.id)!;
        const currencyTicker = accountCurrencyTicker.get(account.id);

        if (fxInvestAccountIds.has(account.id)) {
          const nativeAmt = cumulativeFxInvest.get(account.id) ?? 0;
          const converted =
            currencyTicker && rates ? convertAmount(nativeAmt, currencyTicker, targetTicker, rates) : nativeAmt;
          series.values.push(converted);
          series.suspendedValues.push(0);
          total += converted;
          continue;
        }

        const isBroker = account.kind === 'brokerage' || account.kind === 'crypto';
        const cashBalance = cumulativeBalance.get(account.id) ?? 0;
        const convertedCash =
          currencyTicker && rates ? convertAmount(cashBalance, currencyTicker, targetTicker, rates) : cashBalance;
        total += convertedCash;

        if (isBroker) {
          const virtualValue = this.sumBrokerPositions(
            account.id,
            cumulativeBrokerQty,
            assetsById,
            targetTicker,
            rates,
            null,
            eomISO,
          );
          const suspendedValue = this.sumBrokerPositions(
            account.id,
            cumulativeBrokerQty,
            assetsById,
            targetTicker,
            rates,
            assetSuspendedSince,
            eomISO,
          );
          series.values.push(convertedCash + virtualValue);
          series.suspendedValues.push(suspendedValue);
          total += virtualValue;
        } else {
          series.values.push(convertedCash);
          series.suspendedValues.push(0);
        }
      }

      dates.push(eomISO);
      totals.push(total);
    }

    const accountSeries: BalanceChartAccountSeries[] = [];
    for (const account of accounts) {
      if (!account.id) continue;
      const series = seriesMap.get(account.id)!;
      if (!series.values.some((v) => v !== 0)) continue;
      accountSeries.push({
        accountId: account.id,
        accountTitle: account.title,
        values: series.values,
        suspendedValues: series.suspendedValues,
        isSuspended: suspendedAccountIds.has(account.id),
      });
    }

    return { dates, totals, accountSeries };
  }

  private sumBrokerPositions(
    accountId: number,
    cumulativeBrokerQty: Map<string, number>,
    assetsById: Map<number, string>,
    targetTicker: string,
    rates: Record<string, number> | null,
    suspendedSinceMap: Map<number, string> | null,
    currentDateISO: string,
  ): number {
    if (!rates) return 0;
    let total = 0;
    cumulativeBrokerQty.forEach((units, key) => {
      if (units <= 0) return;
      const colonIdx = key.indexOf(':');
      if (Number(key.substring(0, colonIdx)) !== accountId) return;
      const assetId = Number(key.substring(colonIdx + 1));
      if (suspendedSinceMap != null) {
        const suspendedSince = suspendedSinceMap.get(assetId);
        if (!suspendedSince || currentDateISO < suspendedSince) return;
      }
      const ticker = assetsById.get(assetId);
      if (!ticker) return;
      const quoteUsd = rates[ticker];
      if (typeof quoteUsd !== 'number' || quoteUsd <= 0) return;
      total += convertAmount(units * quoteUsd, 'USD', targetTicker, rates);
    });
    return total;
  }

  // ── Income chart ──────────────────────────────────────────────────────────

  private buildIncomeChartData(): IncomeChartData {
    const buckets = this.monthlyBuckets$$();
    const lots = this.positionLots$$();
    const accountTickers = this.accountTickers$$();
    const targetTicker = this.moneyService.displayCurrency$$();

    const now = new Date();
    const currentMonthISO = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;

    const allMonthsSet = new Set<string>(Object.keys(buckets.income));
    lots.forEach((lot) => lot.openMonths.forEach((m) => allMonthsSet.add(m)));
    if (lots.some((lot) => lot.status === 'open')) allMonthsSet.add(currentMonthISO);

    if (!allMonthsSet.size) return { months: [], categorySeries: [] };

    const sortedMonths = Array.from(allMonthsSet).sort();
    const months = this.generateEomDates(itemAt(sortedMonths, 0), itemAt(sortedMonths, sortedMonths.length - 1));
    const monthIndexMap = new Map<string, number>(months.map((m, i) => [m.substring(0, 7), i]));

    // Monthly values per income series id: categories and dividends from the buckets, ЦБ/Крипта from the lots.
    const seriesValues = new Map<number, number[]>();
    const valuesOf = (seriesId: number): number[] => {
      let values = seriesValues.get(seriesId);
      if (!values) {
        values = new Array(months.length).fill(0);
        seriesValues.set(seriesId, values);
      }
      return values;
    };

    for (const [monthKey, accountMap] of Object.entries(buckets.income)) {
      const monthIdx = monthIndexMap.get(monthKey);
      if (monthIdx === undefined) continue;
      const rates = this.moneyService.getRatesForDate(itemAt(months, monthIdx));

      for (const [accountIdStr, seriesMap] of Object.entries(accountMap)) {
        const currencyTicker = accountTickers.get(Number(accountIdStr));

        for (const [seriesIdStr, nativeAmt] of Object.entries(seriesMap)) {
          const converted =
            currencyTicker && rates ? convertAmount(nativeAmt, currencyTicker, targetTicker, rates) : nativeAmt;
          const values = valuesOf(Number(seriesIdStr));
          values[monthIdx] = (values[monthIdx] ?? 0) + converted;
        }
      }
    }

    for (const lot of lots) {
      if (lot.pnl === null) continue;
      const values = valuesOf(lot.seriesId);
      const perMonth = lot.pnl / lot.openMonths.length;
      for (const monthKey of lot.openMonths) {
        const idx = monthIndexMap.get(monthKey);
        if (idx !== undefined) values[idx] = (values[idx] ?? 0) + perMonth;
      }
    }

    const categoryNames = new Map(this.moneyService.categories$$().map((c) => [c.id, c.name]));
    const seriesTexts = this.t$$().money.series;
    const categorySeries: IncomeChartCategorySeries[] = [];
    for (const [seriesId, values] of seriesValues) {
      if (!values.some((v) => v !== 0)) continue;
      categorySeries.push({
        categoryId: seriesId,
        categoryName:
          incomeVirtualSeriesName(seriesId, seriesTexts) ?? categoryNames.get(seriesId) ?? seriesTexts.other,
        values,
      });
    }
    categorySeries.sort(
      (a, b) =>
        seriesOrderIndex(INCOME_SERIES_ORDER, a.categoryId, a.categoryName) -
        seriesOrderIndex(INCOME_SERIES_ORDER, b.categoryId, b.categoryName),
    );

    return { months, categorySeries };
  }

  // ── Expense chart ─────────────────────────────────────────────────────────

  private buildExpenseChartData(): ExpenseChartData {
    const buckets = this.monthlyBuckets$$();
    const accountTickers = this.accountTickers$$();
    const targetTicker = this.moneyService.displayCurrency$$();

    if (!Object.keys(buckets.expense).length) return { categories: [], monthRows: [] };

    const categoryMap = new Map<number, Category>();
    this.moneyService.categories$$().forEach((c) => {
      if (c.id != null) categoryMap.set(c.id, c);
    });

    const uniqueDisplayCategoryIds = new Set<number>();
    const monthAmounts = new Map<string, Map<number, number>>();
    const monthUncategorized = new Map<string, number>();

    for (const [monthKey, accountMap] of Object.entries(buckets.expense)) {
      const rates = this.moneyService.getRatesForDate(this.toEomISO(monthKey));

      for (const [accountIdStr, seriesMap] of Object.entries(accountMap)) {
        const currencyTicker = accountTickers.get(Number(accountIdStr));

        for (const [seriesIdStr, nativeAmt] of Object.entries(seriesMap)) {
          const catId = Number(seriesIdStr);
          const converted =
            currencyTicker && rates ? convertAmount(nativeAmt, currencyTicker, targetTicker, rates) : nativeAmt;

          if (catId === EXPENSE_VIRTUAL_SERIES.UNCATEGORIZED) {
            monthUncategorized.set(monthKey, (monthUncategorized.get(monthKey) ?? 0) + converted);
            continue;
          }

          uniqueDisplayCategoryIds.add(catId);
          if (!monthAmounts.has(monthKey)) monthAmounts.set(monthKey, new Map());
          const monthCats = monthAmounts.get(monthKey)!;
          monthCats.set(catId, (monthCats.get(catId) ?? 0) + converted);
        }
      }
    }

    const expenseCategories: ExpenseCategory[] = Array.from(uniqueDisplayCategoryIds)
      .map((id) => ({ id, name: categoryMap.get(id)?.name ?? this.t$$().money.series.other }))
      .sort((a, b) => a.name.localeCompare(b.name));

    const allMonths = new Set([...monthAmounts.keys(), ...monthUncategorized.keys()]);
    const monthRows = Array.from(allMonths)
      .sort()
      .map((period) => {
        const catsMap = monthAmounts.get(period);
        const categoryAmounts: Record<number, number> = {};
        let total = 0;
        catsMap?.forEach((amount, catId) => {
          categoryAmounts[catId] = amount;
          total += amount;
        });
        const uncategorizedAmount = monthUncategorized.get(period) ?? 0;
        total += uncategorizedAmount;
        return { period, categoryAmounts, total, uncategorizedAmount };
      });

    return { categories: expenseCategories, monthRows };
  }

  // ── Helpers ───────────────────────────────────────────────────────────────

  private getTxCashDelta(tx: Transaction): number {
    const { kind, amount } = tx;
    if (kind === TransactionKind.INCOME) return amount;
    if (kind === TransactionKind.EXPENSE) return -amount;
    if (kind === TransactionKind.INVEST_BUY) return -amount;
    if (kind === TransactionKind.INVEST_SELL || kind === TransactionKind.INVEST_DIVIDEND) return amount;
    if (kind !== TransactionKind.TRANSFER) return 0;

    const details = parseTransactionDetails(tx.detailsJSON);
    const direction = details?.direction;
    if (direction === 'out') return -amount;
    if (direction === 'in') return amount;
    return 0;
  }

  private toEomISO(monthKey: string): string {
    const [yr, mo] = parseIsoParts(monthKey);
    const eomDay = new Date(yr, mo, 0).getDate();
    return `${yr}-${String(mo).padStart(2, '0')}-${String(eomDay).padStart(2, '0')}`;
  }

  private generateEomDates(firstMonthISO: string, lastMonthISO: string): string[] {
    return generateMonthRange(firstMonthISO, lastMonthISO).map((month) => this.toEomISO(month));
  }

  private draftFor(categoryType: CategoryType): SeriesColorInput | undefined {
    const draft = this.colorDraft$$();
    return draft?.categoryType === categoryType ? draft : undefined;
  }

  private buildSeriesColors(
    categoryType: CategoryType,
    virtualSeriesIds: number[],
    draft?: SeriesColorInput,
  ): Map<number, SeriesColor> {
    const categorySeries: SeriesColorInput[] = this.moneyService
      .categories$$()
      .filter((category) => category.id !== undefined && category.categoryType === categoryType)
      .map((category) => ({
        id: category.id!,
        hue: category.hue ?? null,
        lightness: category.lightness ?? null,
        saturation: category.saturation ?? null,
      }));
    const virtualSeries: SeriesColorInput[] = virtualSeriesIds.map((id) => ({
      id,
      hue: null,
      lightness: null,
      saturation: null,
    }));
    const stored = [...categorySeries, ...virtualSeries].filter((series) => series.id !== draft?.id);
    return assignSeriesColors(draft ? [...stored, draft] : stored);
  }

  private buildExpenseSeriesShares(): SeriesShare[] {
    const { categories, monthRows } = this.expenseChartData$$();
    const names = new Map<number, string>(categories.map((category) => [category.id, category.name]));
    names.set(EXPENSE_VIRTUAL_SERIES.UNCATEGORIZED, this.t$$().money.series.uncategorized);

    const totals = new Map<number, number>();
    const addToTotal = (seriesId: number, amount: number): void => {
      totals.set(seriesId, (totals.get(seriesId) ?? 0) + amount);
    };
    // Rows exist only for months with expenses, so the window is counted in calendar months from the
    // latest one, not in rows.
    const monthNumber = (period: string): number => {
      const [year, month] = parseIsoParts(period);
      return year * 12 + month;
    };
    const latestRow = monthRows.at(-1);
    const latestMonth = latestRow ? monthNumber(latestRow.period) : 0;
    for (const row of monthRows.filter((item) => monthNumber(item.period) > latestMonth - SHARE_WINDOW_MONTHS)) {
      for (const [seriesId, amount] of Object.entries(row.categoryAmounts)) addToTotal(Number(seriesId), amount);
      addToTotal(EXPENSE_VIRTUAL_SERIES.UNCATEGORIZED, row.uncategorizedAmount);
    }
    return toSeriesShares(totals, names, EXPENSE_SERIES_ORDER);
  }

  private buildIncomeSeriesShares(): SeriesShare[] {
    const { categorySeries } = this.incomeChartData$$();
    const names = new Map<number, string>(categorySeries.map((series) => [series.categoryId, series.categoryName]));

    const totals = new Map<number, number>();
    for (const series of categorySeries) {
      totals.set(
        series.categoryId,
        series.values.slice(-SHARE_WINDOW_MONTHS).reduce((sum, value) => sum + Math.max(0, value), 0),
      );
    }
    return toSeriesShares(totals, names, INCOME_SERIES_ORDER);
  }
}
