import { pluralForms } from '@app/shared/i18n/format';

// The reference dictionary: it defines every key, and every other language must have exactly the same ones.
export const en = {
  settings: {
    language: 'Language:',
    languageAuto: 'Auto',
    dateFormat: 'Date format:',
    timeFormat: 'Time format:',
  },
  plurals: {
    day: pluralForms({ one: 'day', other: 'days' }),
    entry: pluralForms({ one: 'entry', other: 'entries' }),
    month: pluralForms({ one: 'month', other: 'months' }),
    year: pluralForms({ one: 'year', other: 'years' }),
  },
};

export type Dictionary = typeof en;
