import { Service, WritableSignal } from '@angular/core';
import { persistedSignal } from '@app/services/settings/persisted-signal';
import { AccountPlacement } from '@app/shared/account-lists';

export const MIN_MONEY_CHART_HEIGHT_PX = 120;
export const MAX_MONEY_CHART_HEIGHT_PX = 800;

export const MIN_TRANSACTIONS_LIST_HEIGHT_PX = 300;
export const MAX_TRANSACTIONS_LIST_HEIGHT_PX = 1600;

// Local-only (per user, per browser) layout of the money screen: block heights, folded blocks
// and how the balances are split into lists.
@Service()
export class MoneyLayoutPrefsService {
  public readonly expenseChartHeightPx$$: WritableSignal<number> = persistedSignal(
    'money_expense_chart_height_px',
    300,
  );

  public readonly incomeChartHeightPx$$: WritableSignal<number> = persistedSignal(
    'money_income_chart_height_px',
    190,
  );

  public readonly balancesChartHeightPx$$: WritableSignal<number> = persistedSignal(
    'money_balances_chart_height_px',
    190,
  );

  public readonly transactionsListHeightPx$$: WritableSignal<number> = persistedSignal(
    'money_transactions_list_height_px',
    893,
  );

  public readonly isBalancesExpanded$$: WritableSignal<boolean> = persistedSignal('money_balances_expanded', true);

  public readonly accountPlacement$$: WritableSignal<AccountPlacement> = persistedSignal(
    'money_balances_placement',
    {},
  );
}
