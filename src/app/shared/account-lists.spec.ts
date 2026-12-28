import { moveToAdjacentList, splitIntoLists } from '@app/shared/account-lists';
import { Account, AccountKind } from '@app/shared/types';

function account(id: number): Account {
  return { id, title: `Account ${id}`, currencyId: 1, isInvest: false, isArchived: false, kind: AccountKind.CARD };
}

function idsOf(lists: readonly Account[][]): (number | undefined)[][] {
  return lists.map((list) => list.map((item) => item.id));
}

const ACCOUNTS = [account(1), account(2), account(3)];

describe('splitIntoLists', () => {
  it.each([
    { name: 'no placement: one list', placement: {}, expected: [[1, 2, 3]] },
    { name: 'accounts keep their order inside a list', placement: { 1: 1, 3: 1 }, expected: [[2], [1, 3]] },
    { name: 'an empty first list is skipped', placement: { 1: 1, 2: 1, 3: 2 }, expected: [[1, 2], [3]] },
    { name: 'an empty middle list is skipped', placement: { 3: 5 }, expected: [[1, 2], [3]] },
    { name: 'unknown accounts are ignored', placement: { 99: 1 }, expected: [[1, 2, 3]] },
  ])('$name', ({ placement, expected }) => {
    expect(idsOf(splitIntoLists(ACCOUNTS, placement))).toEqual(expected);
  });

  it('gives no lists for no accounts', () => {
    expect(splitIntoLists([], { 1: 1 })).toEqual([]);
  });
});

describe('moveToAdjacentList', () => {
  it.each([
    { name: 'down from the only list starts a second one', from: {}, id: 2, step: 1 as const, expected: [[1, 3], [2]] },
    { name: 'down joins the existing list below', from: { 3: 1 }, id: 1, step: 1 as const, expected: [[2], [1, 3]] },
    { name: 'down from the last list starts a third one', from: { 2: 1, 3: 1 }, id: 3, step: 1 as const, expected: [[1], [2], [3]] },
    { name: 'up joins the list above', from: { 2: 1, 3: 1 }, id: 3, step: -1 as const, expected: [[1, 3], [2]] },
    { name: 'the last account up merges the lists', from: { 3: 1 }, id: 3, step: -1 as const, expected: [[1, 2, 3]] },
    { name: 'an emptied middle list is gone', from: { 2: 1, 3: 2 }, id: 2, step: -1 as const, expected: [[1, 2], [3]] },
  ])('$name', ({ from, id, step, expected }) => {
    const placement = moveToAdjacentList(ACCOUNTS, from, account(id), step);
    expect(idsOf(splitIntoLists(ACCOUNTS, placement))).toEqual(expected);
  });

  it('renumbers the lists from the top, so a new account joins the first one shown', () => {
    const placement = moveToAdjacentList(ACCOUNTS, { 2: 1, 3: 1 }, account(1), 1);
    expect(idsOf(splitIntoLists([...ACCOUNTS, account(4)], placement))).toEqual([[1, 2, 3, 4]]);
  });

  // Account 4 is archived during the move; the expected lists are those after it comes back.
  it.each([
    { name: 'keeps its neighbors when lists above merge', from: { 2: 1, 3: 2, 4: 2 }, id: 2, step: -1 as const, expected: [[1, 2], [3, 4]] },
    { name: 'keeps a list of its own that a move down skips', from: { 3: 2, 4: 1 }, id: 2, step: 1 as const, expected: [[1], [4], [2, 3]] },
    { name: 'keeps a list of its own that a move up skips', from: { 3: 2, 4: 1 }, id: 3, step: -1 as const, expected: [[1, 2, 3], [4]] },
    { name: 'keeps a list of its own when a new last one starts', from: { 4: 1 }, id: 3, step: 1 as const, expected: [[1, 2], [4], [3]] },
  ])('an archived account $name', ({ from, id, step, expected }) => {
    const archived = { ...account(4), isArchived: true };
    const placement = moveToAdjacentList([...ACCOUNTS, archived], from, account(id), step);
    expect(idsOf(splitIntoLists([...ACCOUNTS, account(4)], placement))).toEqual(expected);
  });
});
