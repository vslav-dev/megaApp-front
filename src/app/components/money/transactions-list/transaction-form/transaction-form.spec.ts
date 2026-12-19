import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { DeviceInfoService } from '@app/services/device-info.service';
import { I18nService } from '@app/services/i18n.service';
import { MoneyService } from '@app/services/money.service';
import { FormActions } from '@app/shared/components/form-actions/form-actions';
import { AccountKind, AssetType, Transaction, TransactionKind } from '@app/shared/types';
import { createI18nFake } from '@app/testing/i18n.fake';
import { VInput } from '@ui-kit/components/v-input/v-input';
import { TransactionForm } from './transaction-form';

describe('TransactionForm', () => {
  it.each([
    { kind: TransactionKind.INVEST_SELL, initialAmount: 19, updatedAmount: 29 },
    { kind: TransactionKind.INVEST_BUY, initialAmount: 21, updatedAmount: 31 },
  ])('recalculates and saves edited $kind quantity', ({ kind, initialAmount, updatedAmount }) => {
    const transaction: Transaction = {
      id: 1,
      dateISO: '2026-12-19',
      accountId: 1,
      amount: initialAmount,
      kind,
      isGift: false,
      detailsJSON: { assetId: 1, quantity: 2, price: 10, commissionAmount: 1 },
    };
    const updateTransaction = vi.fn();
    const i18n = createI18nFake();
    TestBed.configureTestingModule({
      providers: [
        { provide: I18nService, useValue: i18n },
        { provide: DeviceInfoService, useValue: { isCompact$$: signal(false) } },
        {
          provide: MoneyService,
          useValue: {
            accounts$$: signal([{ id: 1, title: 'Brokerage', kind: AccountKind.BROKERAGE }]),
            assets$$: signal([{ id: 1, title: 'Stock', ticker: 'STOCK', type: AssetType.STOCK, accountIds: [1] }]),
            currencies$$: signal([]),
            transactions$$: signal([transaction]),
            updateTransaction,
          },
        },
      ],
    });
    const fixture = TestBed.createComponent(TransactionForm);
    fixture.componentRef.setInput('transactionInput', transaction);
    fixture.detectChanges();

    const texts = i18n.t$$().money.transactions;
    const findInput = (label: string): VInput =>
      fixture.debugElement.queryAll(By.directive(VInput)).map((element) => element.injector.get(VInput))
        .find((input) => input.label() === label)!;
    const quantity = findInput(texts.quantity).inputElement().nativeElement;
    const amount = findInput(texts.amount).inputElement().nativeElement;
    expect(amount.value).toBe(String(initialAmount));

    quantity.value = '3';
    quantity.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    expect(quantity.value).toBe('3');
    expect(amount.value).toBe(String(updatedAmount));
    fixture.debugElement.query(By.directive(FormActions)).injector.get(FormActions).submitOutput.emit();
    expect(updateTransaction).toHaveBeenCalledWith(expect.objectContaining({
      id: transaction.id,
      amount: updatedAmount,
      detailsJSON: expect.objectContaining({ quantity: 3, price: 10 }),
    }));
  });
});
