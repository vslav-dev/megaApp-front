import { Component, computed, inject, linkedSignal, WritableSignal } from '@angular/core';

import { HolidayService } from '@app/holidays/core/holiday.service';
import { AuthService } from '@app/services/auth.service';
import { FullscreenService } from '@app/services/fullscreen.service';
import { I18nService } from '@app/services/i18n.service';
import { SettingsService } from '@app/services/settings.service';
import { BottomSpacerDirective } from '@app/shared/directives/bottom-spacer.directive';
import { DateFormat, formatNumericDate, formatTime, TimeFormat } from '@app/shared/i18n/date-time';
import { LanguageSetting } from '@app/shared/i18n/language';
import { KeyOfUserSettings, SettingsChapterNames } from '@app/shared/types';
import { VButton } from '@ui-kit/components/v-button/v-button';
import { VCard } from '@ui-kit/components/v-card/v-card';
import { VCheckbox } from '@ui-kit/components/v-checkbox/v-checkbox';
import { VToggle, VToggleItem } from '@ui-kit/components/v-toggle/v-toggle';

type ChapterName = Exclude<SettingsChapterNames, ''>;

// The format options are shown as examples written in that format, so they need no translation.
const FORMAT_EXAMPLE = new Date(2026, 11, 31, 14, 5);

@Component({
  selector: 'settings',
  templateUrl: './settings.html',
  imports: [VButton, VCard, VCheckbox, VToggle, BottomSpacerDirective],
})
export class Settings {
  protected readonly KeyOfSettings = KeyOfUserSettings;

  protected readonly authService = inject(AuthService);
  protected readonly settingsService = inject(SettingsService);
  protected readonly fullscreenService = inject(FullscreenService);
  protected readonly holidayService = inject(HolidayService);
  private readonly i18nService = inject(I18nService);

  protected readonly t$$ = this.i18nService.t$$;

  // Language names stay in their own language, whatever the interface language is.
  protected readonly languageToggleItems$$ = computed((): VToggleItem[] => [
    { id: LanguageSetting.Auto, label: this.t$$().settings.languageAuto },
    { id: LanguageSetting.En, label: 'English' },
    { id: LanguageSetting.Ru, label: 'Русский' },
  ]);
  protected readonly dateFormatToggleItems: VToggleItem[] = Object.values(DateFormat).map((format) => ({
    id: format,
    label: formatNumericDate(FORMAT_EXAMPLE, format),
  }));
  protected readonly timeFormatToggleItems: VToggleItem[] = Object.values(TimeFormat).map((format) => ({
    id: format,
    label: formatTime(FORMAT_EXAMPLE, format),
  }));

  // Follow the saved settings, but flip at once on a click and snap back if the save is refused.
  protected readonly isFoodChapterSelected$$ = linkedSignal(() => this.settingsService.settings$$().selectedChapterFood);
  protected readonly isMoneyChapterSelected$$ = linkedSignal(
    () => this.settingsService.settings$$().selectedChapterMoney,
  );
  protected readonly isTimeChapterSelected$$ = linkedSignal(() => this.settingsService.settings$$().selectedChapterTime);

  protected async onChapterChange(
    chapterName: ChapterName,
    isSelected$$: WritableSignal<boolean>,
    newValue: boolean,
  ): Promise<void> {
    const previousValue = isSelected$$();
    if (previousValue === newValue) return;

    isSelected$$.set(newValue);

    const requestIsSuccess = await this.settingsService.saveSetting({ [chapterName]: newValue });
    if (!requestIsSuccess) {
      isSelected$$.set(previousValue);
    }
  }

  protected languageToggleValue(): string[] {
    return [this.i18nService.setting$$()];
  }

  protected onLanguageToggleChange(value: string[]): void {
    const setting = pickToggled(value, LanguageSetting, this.i18nService.setting$$());
    if (setting) void this.i18nService.saveSetting(setting);
  }

  protected dateFormatToggleValue(): string[] {
    return [this.i18nService.dateFormat$$()];
  }

  protected onDateFormatToggleChange(value: string[]): void {
    const dateFormat = pickToggled(value, DateFormat, this.i18nService.dateFormat$$());
    if (dateFormat) void this.settingsService.saveSetting({ dateFormat });
  }

  protected timeFormatToggleValue(): string[] {
    return [this.i18nService.timeFormat$$()];
  }

  protected onTimeFormatToggleChange(value: string[]): void {
    const timeFormat = pickToggled(value, TimeFormat, this.i18nService.timeFormat$$());
    if (timeFormat) void this.settingsService.saveSetting({ timeFormat });
  }
}

// The newly picked option of a single-choice toggle, or null when nothing changed. v-toggle
// deselects to [] when the active item is clicked again — that is ignored, one must stay selected.
function pickToggled<T extends string>(value: string[], options: Readonly<Record<string, T>>, current: T): T | null {
  const picked = Object.values(options).find((option) => option === value[0]);
  return picked && picked !== current ? picked : null;
}
