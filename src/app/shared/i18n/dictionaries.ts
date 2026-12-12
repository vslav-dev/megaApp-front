import { Dictionary, en } from '@app/shared/i18n/en';
import { Language } from '@app/shared/i18n/language';
import { ru } from '@app/shared/i18n/ru';

export const DICTIONARIES: Readonly<Record<Language, Dictionary>> = {
  [Language.En]: en,
  [Language.Ru]: ru,
};
