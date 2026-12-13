import { en } from './en';
import { formatDate, formatNumber, selectPlural } from './format';
import { ru } from './ru';

describe('selectPlural', () => {
  it.each([
    { count: 1, expected: 'день' },
    { count: 21, expected: 'день' },
    { count: 2, expected: 'дня' },
    { count: 24, expected: 'дня' },
    { count: 0, expected: 'дней' },
    { count: 5, expected: 'дней' },
    { count: 11, expected: 'дней' },
    { count: 14, expected: 'дней' },
    { count: 111, expected: 'дней' },
    { count: 1.5, expected: 'дня' },
  ])('picks the Russian form for $count', ({ count, expected }) => {
    expect(selectPlural('ru-RU', count, ru.plurals.day)).toBe(expected);
  });

  it.each([
    { count: 1, expected: 'day' },
    { count: 0, expected: 'days' },
    { count: 2, expected: 'days' },
    { count: 21, expected: 'days' },
  ])('picks the English form for $count', ({ count, expected }) => {
    expect(selectPlural('en-US', count, en.plurals.day)).toBe(expected);
  });

  it('falls back to "other" when a language does not list the form', () => {
    expect(selectPlural('ru-RU', 5, { other: 'x' })).toBe('x');
  });
});

describe('formatNumber', () => {
  it('formats by the locale', () => {
    expect(formatNumber('en-US', 1234567.891, { maximumFractionDigits: 0 })).toBe('1,234,568');
    expect(formatNumber('ru-RU', 1234567.891, { maximumFractionDigits: 0 })).toBe('1 234 568');
  });

  it('keeps formatters with different options apart', () => {
    expect(formatNumber('en-US', 1.5, { maximumFractionDigits: 0 })).toBe('2');
    expect(formatNumber('en-US', 1.5, { maximumFractionDigits: 1 })).toBe('1.5');
  });
});

describe('formatDate', () => {
  it('formats by the locale', () => {
    const date = new Date(2026, 0, 15);
    expect(formatDate('en-US', date, { month: 'long' })).toBe('January');
    expect(formatDate('ru-RU', date, { month: 'long' })).toBe('январь');
  });
});
