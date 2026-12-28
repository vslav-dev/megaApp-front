import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { DeviceInfoService } from '@app/services/device-info.service';
import { I18nService } from '@app/services/i18n.service';
import { KeyboardService } from '@app/services/keyboard.service';
import { MoneyLayoutPrefsService } from '@app/services/money-layout-prefs.service';
import { MoneyService } from '@app/services/money.service';
import {
  Account,
  AccountKind,
  Category,
  CategoryType,
  Currency,
  SymbolPosition,
  Transaction,
  TransactionKind,
} from '@app/shared/types';
import { createI18nFake } from '@app/testing/i18n.fake';
import { EMPTY } from 'rxjs';
import { TransactionsList } from './transactions-list';

const RUB: Currency = {
  id: 1,
  title: 'Ruble',
  ticker: 'RUB',
  symbol: 'R',
  symbolPosEnum: SymbolPosition.AFTER,
  whitespace: false,
};
const CARD: Account = {
  id: 1,
  title: 'Card',
  currencyId: 1,
  isInvest: false,
  isArchived: false,
  kind: AccountKind.CARD,
};
const USD: Currency = { ...RUB, id: 2, title: 'Dollar', ticker: 'USD', symbol: 'U' };
const USD_CARD: Account = { ...CARD, id: 2, title: 'USD card', currencyId: 2 };
const FOOD: Category = { id: 1, name: 'Food', categoryType: CategoryType.EXPENSE };
const RENT: Category = { id: 2, name: 'Rent', categoryType: CategoryType.EXPENSE };

function expense(id: number, dateISO: string, categoryId: number): Transaction {
  return {
    id,
    dateISO,
    accountId: 1,
    amount: 10,
    categoryId,
    kind: TransactionKind.EXPENSE,
    isGift: false,
    notes: `note-${id}`,
  };
}

const TRANSACTIONS = [
  expense(1, '2025-12-31', 1),
  expense(2, '2026-01-01', 1),
  expense(3, '2026-01-15', 2),
  expense(4, '2026-02-28', 1),
  expense(5, '2026-03-01', 1),
  expense(6, '2026-04-10', 2),
];

interface SetupInput {
  isLinked?: boolean;
  yearlyMode?: boolean;
  isCompact?: boolean;
  transactions?: Transaction[];
  convertToUnifiedCurrency?: boolean;
}

// Food is checked on the chart, Rent is not; the chosen period is January and February 2026.
// The display currency is RUB; 1 USD is 100 RUB.
function setup({
  isLinked = true,
  yearlyMode = false,
  isCompact = false,
  transactions = TRANSACTIONS,
  convertToUnifiedCurrency = false,
}: SetupInput = {}) {
  const chartRangeStart$$ = signal<string | null>('2026-01');
  const chartRangeEnd$$ = signal<string | null>('2026-02');
  const i18n = createI18nFake();
  TestBed.configureTestingModule({
    providers: [
      { provide: I18nService, useValue: { ...i18n, formatDate: (date: Date) => date.toDateString() } },
      { provide: KeyboardService, useValue: { shortcut$: () => EMPTY } },
      {
        provide: DeviceInfoService,
        useValue: {
          isTouch$$: signal(false),
          isCompact$$: signal(isCompact),
          shouldHideFabButtons$$: signal(false),
        },
      },
      { provide: MoneyLayoutPrefsService, useValue: { transactionsListHeightPx$$: signal(800) } },
      {
        provide: MoneyService,
        useValue: {
          accounts$$: signal([CARD, USD_CARD]),
          currencies$$: signal([RUB, USD]),
          categories$$: signal([FOOD, RENT]),
          organizations$$: signal([]),
          assets$$: signal([]),
          transactions$$: signal(transactions),
          displayCurrency$$: signal('RUB'),
          convertToUnifiedCurrency$$: signal(convertToUnifiedCurrency),
          isDataReady$$: signal(true),
          linkTransactionsToCharts$$: signal(isLinked),
          enabledExpenseSeriesIds$$: signal(new Set([1])),
          enabledIncomeSeriesIds$$: signal(new Set()),
          yearlyMode$$: signal(yearlyMode),
          chartRangeStart$$,
          chartRangeEnd$$,
          getRatesForDate: () => ({ RUB: 0.01 }),
        },
      },
    ],
  });
  // jsdom has no element scrolling.
  Element.prototype.scrollTo = () => undefined;

  const fixture = TestBed.createComponent(TransactionsList);
  fixture.detectChanges();
  const element = fixture.nativeElement as HTMLElement;
  const listedIds = () => [...element.textContent.matchAll(/note-(\d+)/g)].map((match) => Number(match[1]));
  return { fixture, element, listedIds, chartRangeStart$$, chartRangeEnd$$, texts: i18n.t$$().money.transactions };
}

describe('TransactionsList', () => {
  it('following the charts, lists the checked categories within the chosen period', () => {
    expect(setup().listedIds()).toEqual([4, 2]);
  });

  it('follows the period as it moves', () => {
    const { fixture, listedIds, chartRangeStart$$, chartRangeEnd$$ } = setup();
    chartRangeStart$$.set(null);
    chartRangeEnd$$.set('2026-01');
    fixture.detectChanges();
    expect(listedIds()).toEqual([2, 1]);
  });

  it('says so when the period has nothing checked', () => {
    const { fixture, element, listedIds, chartRangeStart$$, chartRangeEnd$$, texts } = setup();
    chartRangeStart$$.set('2026-04');
    chartRangeEnd$$.set('2026-04');
    fixture.detectChanges();
    expect(listedIds()).toEqual([]);
    expect(element.textContent).toContain(texts.noMatching);
  });

  it('lists the whole history of the checked categories when the charts show years', () => {
    expect(setup({ yearlyMode: true }).listedIds()).toEqual([5, 4, 2, 1]);
  });

  it('ignores the charts when it does not follow them', () => {
    expect(setup({ isLinked: false }).listedIds()).toEqual([6, 5, 4, 3, 2, 1]);
  });

  describe('day totals', () => {
    const inRub = expense(1, '2026-01-10', 1);
    const inUsd = { ...expense(2, '2026-01-10', 1), accountId: 2 };

    it.each([
      { name: 'hidden in the display currency', transactions: [inRub], isConverted: false, total: undefined },
      { name: 'shown in another currency', transactions: [inUsd], isConverted: false, total: /^-1.?000\.00R$/ },
      { name: 'hidden when the row is already converted', transactions: [inUsd], isConverted: true, total: undefined },
    ])('of a lone transaction: $name', ({ transactions, isConverted, total }) => {
      const { element } = setup({ transactions, convertToUnifiedCurrency: isConverted });
      const text = element.querySelector('.tap-reveal')?.textContent.trim();
      if (total) expect(text).toMatch(total);
      else expect(text).toBeUndefined();
    });

    it.each([false, true])('of several transactions: always shown (converted: %s)', (convertToUnifiedCurrency) => {
      const { element } = setup({ transactions: [inRub, { ...inRub, id: 3 }], convertToUnifiedCurrency });
      expect(element.querySelector('.tap-reveal')?.textContent.trim()).toBe('-20.00R');
    });
  });

  it('ignores the charts in the compact layout, which has none', () => {
    expect(setup({ isCompact: true }).listedIds()).toEqual([6, 5, 4, 3, 2, 1]);
  });
});
