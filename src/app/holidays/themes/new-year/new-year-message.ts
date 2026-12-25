import { pluralForms, PluralForms, selectPlural } from '@app/shared/i18n/format';
import { Language, localeOf } from '@app/shared/i18n/language';

const DECEMBER = 11;
const DECEMBER_DAYS = 31;
const DAY_HOURS = 24;
const HOUR_MINUTES = 60;

interface NewYearTexts {
  left: (time: string) => string;
  hasCome: string;
  day: PluralForms;
  hour: PluralForms;
  minute: PluralForms;
}

const TEXTS: Readonly<Record<Language, NewYearTexts>> = {
  [Language.En]: {
    left: (time) => `${time} until New Year`,
    hasCome: 'Happy New Year!',
    day: pluralForms({ one: 'day', other: 'days' }),
    hour: pluralForms({ one: 'hour', other: 'hours' }),
    minute: pluralForms({ one: 'minute', other: 'minutes' }),
  },
  [Language.Ru]: {
    left: (time) => `До Нового года ${time}`,
    hasCome: 'С Новым годом!',
    day: pluralForms({ one: 'день', few: 'дня', many: 'дней', other: 'дня' }),
    hour: pluralForms({ one: 'час', few: 'часа', many: 'часов', other: 'часа' }),
    minute: pluralForms({ one: 'минута', few: 'минуты', many: 'минут', other: 'минуты' }),
  },
};

// Meant for the season only: any month but December counts as the days after the New Year.
export function newYearMessage(now: Date, language: Language): string {
  const { left, hasCome, day, hour, minute } = TEXTS[language];
  if (now.getMonth() !== DECEMBER) return hasCome;

  const count = (value: number, forms: PluralForms): string =>
    `${value} ${selectPlural(localeOf(language), value, forms)}`;

  const daysLeft = DECEMBER_DAYS - now.getDate();
  if (daysLeft > 0) return left(count(daysLeft, day));

  // The current minute counts as a whole one: the countdown ends with 1 minute, not 0.
  const minutesLeft = (DAY_HOURS - now.getHours()) * HOUR_MINUTES - now.getMinutes();
  const hours = Math.floor(minutesLeft / HOUR_MINUTES);
  const minutes = minutesLeft % HOUR_MINUTES;
  if (hours === 0) return left(count(minutes, minute));
  if (minutes === 0) return left(count(hours, hour));
  return left(`${count(hours, hour)} ${count(minutes, minute)}`);
}
