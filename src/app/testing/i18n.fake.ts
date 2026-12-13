import { signal } from '@angular/core';
import { I18nService } from '@app/services/i18n.service';
import { DICTIONARIES } from '@app/shared/i18n/dictionaries';
import { Language } from '@app/shared/i18n/language';

// The real I18nService reads the session and the user settings; tests that only need texts get the
// dictionary of a fixed language instead.
export function createI18nFake(language: Language = Language.Ru): Pick<I18nService, 't$$'> {
  return { t$$: signal(DICTIONARIES[language]) };
}
