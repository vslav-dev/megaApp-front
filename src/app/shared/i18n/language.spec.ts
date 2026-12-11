import { detectLanguage, Language, LanguageSetting, localeOf, resolveLanguage } from './language';

describe('detectLanguage', () => {
  it.each([
    { preferred: ['ru-RU', 'en-US'], expected: Language.Ru },
    { preferred: ['en-GB', 'ru'], expected: Language.En },
    { preferred: ['de-DE', 'ru-KZ', 'en'], expected: Language.Ru },
    { preferred: ['RU'], expected: Language.Ru },
    { preferred: ['de-DE', 'fr'], expected: Language.En },
    { preferred: [], expected: Language.En },
  ])('picks $expected from $preferred', ({ preferred, expected }) => {
    expect(detectLanguage(preferred)).toBe(expected);
  });
});

describe('resolveLanguage', () => {
  it.each([
    { setting: LanguageSetting.Auto, preferred: ['ru-RU'], expected: Language.Ru },
    { setting: LanguageSetting.Auto, preferred: ['de-DE'], expected: Language.En },
    { setting: LanguageSetting.En, preferred: ['ru-RU'], expected: Language.En },
    { setting: LanguageSetting.Ru, preferred: ['en-US'], expected: Language.Ru },
  ])('resolves $setting with $preferred to $expected', ({ setting, preferred, expected }) => {
    expect(resolveLanguage(setting, preferred)).toBe(expected);
  });
});

describe('localeOf', () => {
  it('gives every language its Intl locale', () => {
    expect(localeOf(Language.En)).toBe('en-US');
    expect(localeOf(Language.Ru)).toBe('ru-RU');
  });
});
