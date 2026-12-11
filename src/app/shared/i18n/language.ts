// The interface languages. English is the main language of the code and the reference dictionary.
export const Language = {
  En: 'en',
  Ru: 'ru',
} as const;

export type Language = (typeof Language)[keyof typeof Language];

// The user's choice in the settings: a language, or Auto — pick one from the browser.
export const LanguageSetting = {
  Auto: 'auto',
  En: Language.En,
  Ru: Language.Ru,
} as const;

export type LanguageSetting = (typeof LanguageSetting)[keyof typeof LanguageSetting];

export const DEFAULT_LANGUAGE: Language = Language.En;

// The Intl locale each language formats numbers, dates and plurals with.
const LOCALES: Readonly<Record<Language, string>> = {
  [Language.En]: 'en-US',
  [Language.Ru]: 'ru-RU',
};

const SUPPORTED_LANGUAGES: readonly Language[] = Object.values(Language);

export function localeOf(language: Language): string {
  return LOCALES[language];
}

// The first supported language among the browser's preferred ones (ordered, most preferred first),
// else English. The region does not matter: ru-KZ is Russian, en-GB is English.
export function detectLanguage(preferred: readonly string[]): Language {
  for (const tag of preferred) {
    const base = tag.toLowerCase().split('-')[0];
    const language = SUPPORTED_LANGUAGES.find((supported) => supported === base);
    if (language) return language;
  }
  return DEFAULT_LANGUAGE;
}

export function resolveLanguage(setting: LanguageSetting, preferred: readonly string[]): Language {
  return setting === LanguageSetting.Auto ? detectLanguage(preferred) : setting;
}
