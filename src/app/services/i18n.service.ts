import { computed, effect, inject, Service } from '@angular/core';
import { AuthService, AuthSessionState } from '@app/services/auth.service';
import { SettingsService } from '@app/services/settings.service';
import { persistedSignal } from '@app/services/settings/persisted-signal';
import {
  dateLocaleOf,
  DateTimeFormats,
  formatHour,
  formatHourNumber,
  formatNumericDate,
  formatTime,
  isDayBeforeMonth,
} from '@app/shared/i18n/date-time';
import { DICTIONARIES } from '@app/shared/i18n/dictionaries';
import { formatDate, formatNumber, PluralForms, selectPlural } from '@app/shared/i18n/format';
import { LanguageSetting, localeOf, resolveLanguage } from '@app/shared/i18n/language';
import { parseIsoParts } from '@app/shared/utils';

// The current interface language and everything that depends on it: the dictionary, and number,
// date and plural formatting. Dates and times follow their own format settings, not the language.
// Everything here reads signals, so a computed or effect that formats through it re-runs by itself
// when the language or a format changes.
@Service()
export class I18nService {
  private readonly authService = inject(AuthService);
  private readonly settingsService = inject(SettingsService);

  // The last choice on this device: the login screen has no user settings to read it from.
  private readonly deviceSetting$$ = persistedSignal<LanguageSetting>('language', LanguageSetting.Auto, 'device');

  public readonly setting$$ = computed(() =>
    this.authService.sessionState$$() === AuthSessionState.Authenticated
      ? this.settingsService.settings$$().language
      : this.deviceSetting$$(),
  );
  public readonly language$$ = computed(() => resolveLanguage(this.setting$$(), navigator.languages));
  public readonly locale$$ = computed(() => localeOf(this.language$$()));
  public readonly t$$ = computed(() => DICTIONARIES[this.language$$()]);
  public readonly dateFormat$$ = computed(() => this.settingsService.settings$$().dateFormat);
  public readonly timeFormat$$ = computed(() => this.settingsService.settings$$().timeFormat);
  public readonly dateTimeFormats$$ = computed(
    (): DateTimeFormats => ({ date: this.dateFormat$$(), time: this.timeFormat$$() }),
    { equal: (a, b) => a.date === b.date && a.time === b.time },
  );
  public readonly isDayBeforeMonth$$ = computed(() => isDayBeforeMonth(this.language$$(), this.dateFormat$$()));
  private readonly dateLocale$$ = computed(() => dateLocaleOf(this.language$$(), this.dateFormat$$()));

  private readonly deviceSettingEffect$$ = effect(() => {
    if (this.authService.sessionState$$() !== AuthSessionState.Authenticated) return;
    const setting = this.settingsService.settings$$().language;
    if (setting !== this.deviceSetting$$()) this.deviceSetting$$.set(setting);
  });

  private readonly htmlLangEffect$$ = effect(() => {
    document.documentElement.lang = this.language$$();
  });

  public saveSetting(setting: LanguageSetting): Promise<boolean> {
    return this.settingsService.saveSetting({ language: setting });
  }

  public formatNumber(value: number, options?: Intl.NumberFormatOptions): string {
    return formatNumber(this.locale$$(), value, options);
  }

  // A date written with words ("15 January"): names from the language, order from the date format.
  public formatDate(date: Date, options: Intl.DateTimeFormatOptions): string {
    return formatDate(this.dateLocale$$(), date, options);
  }

  // A date written with digits (31.12.2026, or 31.12 without the year), by the date format.
  public formatNumericDate(date: Date, withYear = true): string {
    return formatNumericDate(date, this.dateFormat$$(), withYear);
  }

  // A 'YYYY-MM-DD' day written with digits, read as a local date.
  public formatIsoDate(dateIso: string): string {
    const [year, month, day] = parseIsoParts(dateIso);
    return this.formatNumericDate(new Date(year, month - 1, day));
  }

  // 14:05 or 2:05 PM, by the time format.
  public formatTime(date: Date): string {
    return formatTime(date, this.timeFormat$$());
  }

  // A whole hour on an hour scale: 0…24, or 12 AM … 12 AM, by the time format.
  public formatHour(hour: number): string {
    return formatHour(hour, this.timeFormat$$());
  }

  // A whole hour as a bare number, without AM/PM: for minor marks on an hour scale.
  public formatHourNumber(hour: number): string {
    return formatHourNumber(hour, this.timeFormat$$());
  }

  // The form of a word for the count, by the current language's plural rules.
  public plural(count: number, forms: PluralForms): string {
    return selectPlural(this.locale$$(), count, forms);
  }
}
