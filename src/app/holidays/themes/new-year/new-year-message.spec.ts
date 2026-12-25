import { Language } from '@app/shared/i18n/language';
import { newYearMessage } from './new-year-message';

describe('newYearMessage', () => {
  it.each([
    [new Date(2026, 11, 1), 'До Нового года 30 дней'],
    [new Date(2026, 11, 10), 'До Нового года 21 день'],
    [new Date(2026, 11, 24), 'До Нового года 7 дней'],
    [new Date(2026, 11, 28), 'До Нового года 3 дня'],
    [new Date(2026, 11, 30), 'До Нового года 1 день'],
    [new Date(2026, 11, 30, 23, 59), 'До Нового года 1 день'],
    [new Date(2026, 11, 31, 0, 0), 'До Нового года 24 часа'],
    [new Date(2026, 11, 31, 0, 1), 'До Нового года 23 часа 59 минут'],
    [new Date(2026, 11, 31, 2, 39), 'До Нового года 21 час 21 минута'],
    [new Date(2026, 11, 31, 18, 48), 'До Нового года 5 часов 12 минут'],
    [new Date(2026, 11, 31, 19, 0), 'До Нового года 5 часов'],
    [new Date(2026, 11, 31, 23, 0), 'До Нового года 1 час'],
    [new Date(2026, 11, 31, 23, 1), 'До Нового года 59 минут'],
    [new Date(2026, 11, 31, 23, 58), 'До Нового года 2 минуты'],
    [new Date(2026, 11, 31, 23, 59, 59), 'До Нового года 1 минута'],
    [new Date(2027, 0, 1, 0, 0), 'С Новым годом!'],
    // The food day still belongs to December 31, the calendar does not.
    [new Date(2027, 0, 1, 0, 30), 'С Новым годом!'],
    [new Date(2027, 0, 8), 'С Новым годом!'],
  ])('%s: %s', (now, expected) => {
    expect(newYearMessage(now, Language.Ru)).toBe(expected);
  });

  it('speaks English', () => {
    expect(newYearMessage(new Date(2026, 11, 24), Language.En)).toBe('7 days until New Year');
    expect(newYearMessage(new Date(2026, 11, 30), Language.En)).toBe('1 day until New Year');
    expect(newYearMessage(new Date(2026, 11, 31, 18, 48), Language.En)).toBe('5 hours 12 minutes until New Year');
    expect(newYearMessage(new Date(2026, 11, 31, 22, 59), Language.En)).toBe('1 hour 1 minute until New Year');
  });
});
