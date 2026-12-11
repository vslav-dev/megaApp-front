import { Dictionary } from '@app/shared/i18n/en';
import { pluralForms } from '@app/shared/i18n/format';

export const ru: Dictionary = {
  settings: {
    language: 'Язык:',
    languageAuto: 'Авто',
    dateFormat: 'Формат даты:',
    timeFormat: 'Формат времени:',
  },
  plurals: {
    day: pluralForms({ one: 'день', few: 'дня', many: 'дней', other: 'дня' }),
    entry: pluralForms({ one: 'запись', few: 'записи', many: 'записей', other: 'записи' }),
    month: pluralForms({ one: 'месяц', few: 'месяца', many: 'месяцев', other: 'месяца' }),
    year: pluralForms({ one: 'год', few: 'года', many: 'лет', other: 'года' }),
  },
};
