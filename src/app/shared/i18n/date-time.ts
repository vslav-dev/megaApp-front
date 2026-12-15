import { Language } from '@app/shared/i18n/language';

// How dates and times are written, chosen in the settings apart from the language: English
// interface with 31.12.2026 and 14:05 is a normal combination.
export const DateFormat = {
  DMY: 'dmy',
  MDY: 'mdy',
  YMD: 'ymd',
} as const;

export type DateFormat = (typeof DateFormat)[keyof typeof DateFormat];

export const TimeFormat = {
  H24: '24h',
  H12: '12h',
} as const;

export type TimeFormat = (typeof TimeFormat)[keyof typeof TimeFormat];

export interface DateTimeFormats {
  date: DateFormat;
  time: TimeFormat;
}

export const DEFAULT_DATE_FORMAT: DateFormat = DateFormat.DMY;
export const DEFAULT_TIME_FORMAT: TimeFormat = TimeFormat.H24;

function pad2(value: number): string {
  return String(value).padStart(2, '0');
}

// 31.12.2026, 12/31/2026 or 2026-12-31; without the year: 31.12, 12/31 or 12-31.
export function formatNumericDate(date: Date, format: DateFormat, withYear = true): string {
  const day = pad2(date.getDate());
  const month = pad2(date.getMonth() + 1);
  const year = String(date.getFullYear());
  switch (format) {
    case DateFormat.DMY:
      return withYear ? `${day}.${month}.${year}` : `${day}.${month}`;
    case DateFormat.MDY:
      return withYear ? `${month}/${day}/${year}` : `${month}/${day}`;
    case DateFormat.YMD:
      return withYear ? `${year}-${month}-${day}` : `${month}-${day}`;
  }
}

// 14:05 or 2:05 PM.
export function formatTime(date: Date, format: TimeFormat): string {
  const hours = date.getHours();
  const minutes = pad2(date.getMinutes());
  if (format === TimeFormat.H24) return `${pad2(hours)}:${minutes}`;
  return `${hours % 12 || 12}:${minutes} ${hours < 12 ? 'AM' : 'PM'}`;
}

// A whole hour of the day (0–24) on an hour scale: 0…24, or 12 AM, 3 PM … 12 AM.
export function formatHour(hour: number, format: TimeFormat): string {
  if (format === TimeFormat.H24) return String(hour);
  return `${hour % 12 || 12} ${hour % 24 < 12 ? 'AM' : 'PM'}`;
}

// The same hour as a bare number, for the minor marks between labelled hours: 13, or 1.
export function formatHourNumber(hour: number, format: TimeFormat): string {
  return String(format === TimeFormat.H24 ? hour : hour % 12 || 12);
}

// The Intl locale for dates written with words ("15 January", "Thu, Dec 11"): month and weekday
// names come from the language, the order of day and month from the date format.
const DATE_LOCALES: Readonly<Record<Language, Readonly<Record<DateFormat, string>>>> = {
  [Language.En]: { [DateFormat.DMY]: 'en-GB', [DateFormat.MDY]: 'en-US', [DateFormat.YMD]: 'en-GB' },
  [Language.Ru]: { [DateFormat.DMY]: 'ru-RU', [DateFormat.MDY]: 'ru-RU', [DateFormat.YMD]: 'ru-RU' },
};

export function dateLocaleOf(language: Language, format: DateFormat): string {
  return DATE_LOCALES[language][format];
}

// Whether a date with words puts the day before the month ("15 Jan", not "Jan 15").
export function isDayBeforeMonth(language: Language, format: DateFormat): boolean {
  const parts = new Intl.DateTimeFormat(dateLocaleOf(language, format), { day: 'numeric', month: 'short' })
    .formatToParts(new Date(2026, 0, 15))
    .map((part) => part.type);
  return parts.indexOf('day') < parts.indexOf('month');
}
