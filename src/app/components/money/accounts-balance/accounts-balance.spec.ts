import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { DeviceInfoService } from '@app/services/device-info.service';
import { I18nService } from '@app/services/i18n.service';
import { MoneyLayoutPrefsService } from '@app/services/money-layout-prefs.service';
import { MoneyService } from '@app/services/money.service';
import { AccountPlacement } from '@app/shared/account-lists';
import { Account, AccountKind, Currency, SymbolPosition, Transaction, TransactionKind } from '@app/shared/types';
import { createI18nFake } from '@app/testing/i18n.fake';
import { AccountsBalance } from './accounts-balance';

const RUB: Currency = {
  id: 1,
  title: 'Ruble',
  ticker: 'RUB',
  symbol: 'R',
  symbolPosEnum: SymbolPosition.AFTER,
  whitespace: false,
};
const USD: Currency = { ...RUB, id: 2, title: 'Dollar', ticker: 'USD', symbol: 'U' };

function account(id: number, currency: Currency, isArchived = false): Account {
  return { id, title: `A${id}`, currencyId: currency.id!, isInvest: false, isArchived, kind: AccountKind.CARD };
}

function income(accountId: number, amount: number): Transaction {
  return { id: accountId, dateISO: '2026-01-15', accountId, amount, kind: TransactionKind.INCOME, isGift: false };
}

interface SetupInput {
  accounts: Account[];
  placement?: AccountPlacement;
  isExpanded?: boolean;
  convertToUnifiedCurrency?: boolean;
}

// Every account holds 10 of its currency; 1 USD is 100 RUB; the display currency is RUB.
function setup({ accounts, placement = {}, isExpanded = true, convertToUnifiedCurrency = false }: SetupInput) {
  const accountPlacement$$ = signal<AccountPlacement>(placement);
  const i18n = createI18nFake();
  TestBed.configureTestingModule({
    providers: [
      { provide: I18nService, useValue: i18n },
      { provide: DeviceInfoService, useValue: { isTouch$$: signal(false) } },
      {
        provide: MoneyLayoutPrefsService,
        useValue: { isBalancesExpanded$$: signal(isExpanded), accountPlacement$$ },
      },
      {
        provide: MoneyService,
        useValue: {
          accounts$$: signal(accounts),
          currencies$$: signal([RUB, USD]),
          organizations$$: signal([]),
          transactions$$: signal(accounts.map((item) => income(item.id!, 10))),
          displayCurrency$$: signal('RUB'),
          convertToUnifiedCurrency$$: signal(convertToUnifiedCurrency),
          getRatesForDate: () => ({ RUB: 0.01 }),
        },
      },
    ],
  });
  const fixture = TestBed.createComponent(AccountsBalance);
  fixture.detectChanges();
  return { fixture, accountPlacement$$, texts: i18n.t$$().money.balances };
}

function elementOf(fixture: ComponentFixture<AccountsBalance>): HTMLElement {
  return fixture.nativeElement as HTMLElement;
}

function textOf(element: Element | null): string {
  return element?.textContent.replace(/\s+/g, ' ').trim() ?? '';
}

// The text of every list: its rows, then its total when shown.
function listTexts(fixture: ComponentFixture<AccountsBalance>): string[] {
  return [...elementOf(fixture).querySelectorAll('[v-body] > div')].map(textOf);
}

function rowOf(fixture: ComponentFixture<AccountsBalance>, title: string): Element {
  return [...elementOf(fixture).querySelectorAll('swipe-row')].find((row) => textOf(row).includes(title))!;
}

function actionLabels(row: Element): (string | null)[] {
  return [...row.querySelectorAll('.swipe-row-actions button')].map((button) => button.getAttribute('aria-label'));
}

describe('AccountsBalance', () => {
  it('sums every list on its own, and the folded header shows the first one', () => {
    const accounts = [account(1, RUB), account(2, RUB), account(4, USD), account(5, RUB)];
    const placement = { 4: 1, 5: 1 };
    const { fixture } = setup({ accounts, placement });
    const lists = listTexts(fixture);
    expect(lists).toHaveLength(2);
    expect(lists[0]).toMatch(/20\.00R$/);
    expect(lists[1]).toMatch(/1.?010\.00R$/);

    TestBed.resetTestingModule();
    const { fixture: folded } = setup({ accounts, placement, isExpanded: false });
    expect(textOf(elementOf(folded).querySelector('[v-header]'))).toMatch(/20\.00R$/);
  });

  it.each([
    { name: 'hidden in the display currency', currency: RUB, isConverted: false, isTotalShown: false },
    { name: 'shown in another currency', currency: USD, isConverted: false, isTotalShown: true },
    { name: 'hidden when the row is already converted', currency: USD, isConverted: true, isTotalShown: false },
  ])('total of a lone account: $name', ({ currency, isConverted, isTotalShown }) => {
    const { fixture } = setup({
      accounts: [account(1, RUB), account(2, RUB), account(4, currency)],
      placement: { 4: 1 },
      convertToUnifiedCurrency: isConverted,
    });
    const amounts = listTexts(fixture)[1]!.match(/\.00/g);
    expect(amounts).toHaveLength(isTotalShown ? 2 : 1);
  });

  it('offers only the moves that change something', () => {
    const { fixture, texts } = setup({
      accounts: [account(1, RUB), account(2, RUB), account(4, RUB)],
      placement: { 4: 1 },
    });
    expect(actionLabels(rowOf(fixture, 'A1'))).toEqual([texts.moveDown]);
    expect(actionLabels(rowOf(fixture, 'A4'))).toEqual([texts.moveUp]);

    TestBed.resetTestingModule();
    const { fixture: single } = setup({ accounts: [account(1, RUB)] });
    expect(rowOf(single, 'A1').querySelector('.swipe-row-actions')!.matches(':empty')).toBe(true);
  });

  it('moves an account by its button and keeps an archived one in its own list', () => {
    const { fixture, accountPlacement$$ } = setup({
      accounts: [account(1, RUB), account(2, RUB), account(4, RUB, true)],
      placement: { 4: 1 },
    });
    expect(listTexts(fixture)).toHaveLength(1);

    rowOf(fixture, 'A2').querySelector<HTMLButtonElement>('.swipe-row-actions button')!.click();
    fixture.detectChanges();

    expect(accountPlacement$$()).toEqual({ 1: 0, 4: 1, 2: 2 });
    expect(listTexts(fixture)).toHaveLength(2);
  });
});
