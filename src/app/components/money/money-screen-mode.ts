import { FAB_NAVIGATION_LAYER } from '@app/shared/components/fab/fab';

export const MoneyTab = {
  Setup: 'setup',
  Categories: 'categories',
  Assets: 'assets',
  Transactions: 'transactions',
} as const;

export type MoneyTab = (typeof MoneyTab)[keyof typeof MoneyTab];

// The compact layout splits the screen in two: the transactions, and the setup screens behind a
// mode toggle FAB, with their own tab bar.
export const MONEY_SETUP_TABS: readonly MoneyTab[] = [MoneyTab.Setup, MoneyTab.Categories, MoneyTab.Assets];

// The money FAB stack over the hamburger, as in food: the mode toggle, then "+ transaction".
export const MoneyFabLayer = {
  ModeToggle: FAB_NAVIGATION_LAYER + 1,
  AddTransaction: FAB_NAVIGATION_LAYER + 2,
} as const;
