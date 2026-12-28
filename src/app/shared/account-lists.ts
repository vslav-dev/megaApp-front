import { Account } from '@app/shared/types';

// Which list of the balances block an account sits in, by account id. Not listed: the first one.
export type AccountPlacement = Readonly<Record<number, number>>;

// Accounts split into their lists, top to bottom. Accounts keep their given order; a list nobody is in does not exist.
export function splitIntoLists(accounts: readonly Account[], placement: AccountPlacement): Account[][] {
  const lists: Account[][] = [];
  for (const account of accounts) {
    (lists[placement[account.id!] ?? 0] ??= []).push(account);
  }
  return lists.filter((list) => list.length > 0);
}

// The placement of all accounts after one of them moves to the list on screen above (-1) or below (1).
// Moving below the last list starts a new one; a list left empty is gone and the ones under it move up.
// Takes the archived accounts too: not on screen, they still hold their lists for when they come back.
export function moveToAdjacentList(
  accounts: readonly Account[],
  placement: AccountPlacement,
  account: Account,
  step: -1 | 1,
): AccountPlacement {
  const lists = splitIntoLists(accounts, placement);
  let targetIndex = lists.findIndex((list) => list.some((item) => item.id === account.id)) + step;
  while (lists[targetIndex]?.every((item) => item.isArchived)) targetIndex += step;

  const movedLists = lists.map((list) => list.filter((item) => item.id !== account.id));
  (movedLists[targetIndex] ??= []).push(account);

  const movedPlacement: Record<number, number> = {};
  movedLists
    .filter((list) => list.length > 0)
    .forEach((list, index) => list.forEach((item) => (movedPlacement[item.id!] = index)));
  return movedPlacement;
}
