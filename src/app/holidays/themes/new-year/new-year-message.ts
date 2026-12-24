import { pluralForms, PluralForms, selectPlural } from '@app/shared/i18n/format';
import { Language, localeOf } from '@app/shared/i18n/language';

const DECEMBER = 11;
const DECEMBER_DAYS = 31;

interface NewYearTexts {
  daysLeft: (count: number, days: string) => string;
  tonight: string;
  hasCome: string;
  day: PluralForms;
}

const TEXTS: Readonly<Record<Language, NewYearTexts>> = {
  [Language.En]: {
    daysLeft: (count, days) => `${count} ${days} until New Year`,
    tonight: 'New Year is tonight',
    hasCome: 'Happy New Year!',
    day: pluralForms({ one: 'day', other: 'days' }),
  },
  [Language.Ru]: {
    daysLeft: (count, days) => `До Нового года ${count} ${days}`,
    tonight: 'Новый год сегодня в полночь',
    hasCome: 'С Новым годом!',
    day: pluralForms({ one: 'день', few: 'дня', many: 'дней', other: 'дня' }),
  },
};

// Meant for the season only: any month but December counts as the days after the New Year.
export function newYearMessage(today: Date, language: Language): string {
  const texts = TEXTS[language];
  if (today.getMonth() !== DECEMBER) return texts.hasCome;

  const daysLeft = DECEMBER_DAYS - today.getDate();
  if (daysLeft === 0) return texts.tonight;
  return texts.daysLeft(daysLeft, selectPlural(localeOf(language), daysLeft, texts.day));
}
