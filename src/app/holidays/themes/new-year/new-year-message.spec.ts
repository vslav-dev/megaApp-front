import { Language } from '@app/shared/i18n/language';
import { newYearMessage } from './new-year-message';

describe('newYearMessage', () => {
  it.each([
    [new Date(2026, 11, 1), 'До Нового года 30 дней'],
    [new Date(2026, 11, 10), 'До Нового года 21 день'],
    [new Date(2026, 11, 24), 'До Нового года 7 дней'],
    [new Date(2026, 11, 28), 'До Нового года 3 дня'],
    [new Date(2026, 11, 30), 'До Нового года 1 день'],
    [new Date(2026, 11, 31, 23, 59), 'Новый год сегодня в полночь'],
    // The food day still belongs to December 31, the calendar does not.
    [new Date(2027, 0, 1, 0, 30), 'С Новым годом!'],
    [new Date(2027, 0, 8), 'С Новым годом!'],
  ])('%s: %s', (today, expected) => {
    expect(newYearMessage(today, Language.Ru)).toBe(expected);
  });

  it('speaks English', () => {
    expect(newYearMessage(new Date(2026, 11, 24), Language.En)).toBe('7 days until New Year');
    expect(newYearMessage(new Date(2026, 11, 30), Language.En)).toBe('1 day until New Year');
  });
});
