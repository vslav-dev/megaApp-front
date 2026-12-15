import {
  DateFormat,
  dateLocaleOf,
  formatHour,
  formatHourNumber,
  formatNumericDate,
  formatTime,
  isDayBeforeMonth,
  TimeFormat,
} from './date-time';
import { formatDate } from './format';
import { Language } from './language';

describe('formatNumericDate', () => {
  const date = new Date(2026, 0, 5);

  it.each([
    [DateFormat.DMY, '05.01.2026', '05.01'],
    [DateFormat.MDY, '01/05/2026', '01/05'],
    [DateFormat.YMD, '2026-01-05', '01-05'],
  ])('%s writes %s, or %s without the year', (format, withYear, withoutYear) => {
    expect(formatNumericDate(date, format)).toBe(withYear);
    expect(formatNumericDate(date, format, false)).toBe(withoutYear);
  });
});

describe('formatTime', () => {
  it.each([
    [0, 5, '00:05', '12:05 AM'],
    [9, 30, '09:30', '9:30 AM'],
    [12, 0, '12:00', '12:00 PM'],
    [14, 5, '14:05', '2:05 PM'],
    [23, 59, '23:59', '11:59 PM'],
  ])('%i:%i is %s in 24h and %s in 12h', (hours, minutes, h24, h12) => {
    const date = new Date(2026, 0, 5, hours, minutes);
    expect(formatTime(date, TimeFormat.H24)).toBe(h24);
    expect(formatTime(date, TimeFormat.H12)).toBe(h12);
  });
});

describe('formatHour', () => {
  it.each([
    [0, '0', '12 AM'],
    [9, '9', '9 AM'],
    [12, '12', '12 PM'],
    [15, '15', '3 PM'],
    [24, '24', '12 AM'],
  ])('%i is %s in 24h and %s in 12h', (hour, h24, h12) => {
    expect(formatHour(hour, TimeFormat.H24)).toBe(h24);
    expect(formatHour(hour, TimeFormat.H12)).toBe(h12);
  });
});

describe('formatHourNumber', () => {
  it.each([
    [0, '0', '12'],
    [1, '1', '1'],
    [13, '13', '1'],
    [24, '24', '12'],
  ])('%i is %s in 24h and %s in 12h', (hour, h24, h12) => {
    expect(formatHourNumber(hour, TimeFormat.H24)).toBe(h24);
    expect(formatHourNumber(hour, TimeFormat.H12)).toBe(h12);
  });
});

describe('isDayBeforeMonth', () => {
  it('follows the locale of dates with words', () => {
    expect(isDayBeforeMonth(Language.En, DateFormat.DMY)).toBe(true);
    expect(isDayBeforeMonth(Language.En, DateFormat.YMD)).toBe(true);
    expect(isDayBeforeMonth(Language.En, DateFormat.MDY)).toBe(false);
    for (const format of Object.values(DateFormat)) {
      expect(isDayBeforeMonth(Language.Ru, format)).toBe(true);
    }
  });
});

describe('dateLocaleOf', () => {
  const date = new Date(2026, 0, 15);
  const dayMonth = (language: Language, format: DateFormat) =>
    formatDate(dateLocaleOf(language, format), date, { day: 'numeric', month: 'long' });

  it('puts the day first in English unless the date format puts the month first', () => {
    expect(dayMonth(Language.En, DateFormat.DMY)).toBe('15 January');
    expect(dayMonth(Language.En, DateFormat.YMD)).toBe('15 January');
    expect(dayMonth(Language.En, DateFormat.MDY)).toBe('January 15');
  });

  it('always puts the day first in Russian', () => {
    for (const format of Object.values(DateFormat)) {
      expect(dayMonth(Language.Ru, format)).toBe('15 января');
    }
  });
});
