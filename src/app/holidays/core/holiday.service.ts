import { computed, effect, inject, isDevMode, resource, Service, signal } from '@angular/core';
import { NO_HOLIDAY_PREVIEW, readHolidayPreview } from '@app/holidays/core/holiday-preview';
import { isInSeason } from '@app/holidays/core/season';
import { HolidayTheme } from '@app/holidays/core/theme';
import { HOLIDAYS } from '@app/holidays/holiday-registry';
import { DeviceInfoService } from '@app/services/device-info.service';
import { I18nService } from '@app/services/i18n.service';
import { persistedSignal } from '@app/services/settings/persisted-signal';
import { TelemetryService } from '@app/services/telemetry.service';
import { localNow } from '@app/shared/local-now';

// Decides which holiday theme is on, and downloads it. A theme is on when its season has come, the
// layout is compact, the user has not switched the decorations off, and nothing in it has failed.
@Service()
export class HolidayService {
  private readonly holidays = inject(HOLIDAYS);
  private readonly deviceInfoService = inject(DeviceInfoService);
  private readonly i18nService = inject(I18nService);
  private readonly telemetryService = inject(TelemetryService);

  private readonly preview = isDevMode() ? readHolidayPreview(location.search, new Date()) : NO_HOLIDAY_PREVIEW;
  private readonly deviceNow$$ = localNow();

  // Changes every minute.
  private readonly now$$ = computed(() => new Date(this.deviceNow$$().getTime() + this.preview.clockShiftMs));

  // The calendar day of the device: changes once a day, at midnight.
  public readonly today$$ = computed(() => this.now$$(), {
    equal: (a, b) => a.toDateString() === b.toDateString(),
  });

  // One switch for all holidays: a user who does not want decorations does not want the next ones either.
  public readonly isEnabled$$ = persistedSignal('holiday_decorations', true);

  public readonly seasonHoliday$$ = computed(() => {
    const today = this.today$$();
    return (
      this.holidays.find(({ id }) => id === this.preview.themeId) ??
      this.holidays.find(({ season, isDisabled }) => !isDisabled && isInSeason(today, season)) ??
      null
    );
  });

  // Whether there is anything to switch on or off right now.
  public readonly isAvailable$$ = computed(
    () => this.deviceInfoService.isCompact$$() && this.seasonHoliday$$() !== null,
  );

  // Until the page is reloaded.
  private readonly hasFailed$$ = signal(false);

  private readonly themeResource = resource({
    params: () =>
      this.isAvailable$$() && this.isEnabled$$() && !this.hasFailed$$()
        ? (this.seasonHoliday$$() ?? undefined)
        : undefined,
    loader: ({ params: holiday }) => holiday.load(),
  });

  public readonly theme$$ = computed((): HolidayTheme | null =>
    this.themeResource.hasValue() ? this.themeResource.value() : null,
  );

  public readonly dayCardMessage$$ = computed(
    () => this.theme$$()?.dayCardMessage?.(this.now$$(), this.i18nService.language$$()) ?? null,
  );

  private readonly loadFailureEffect$$ = effect(() => {
    const error = this.themeResource.error();
    if (error) this.turnOffAfterFailure(error);
  });

  // Decorations must never break the screen they decorate: the whole theme goes away.
  public turnOffAfterFailure(error: unknown): void {
    this.hasFailed$$.set(true);
    this.telemetryService.logError(error, { source: 'holiday' });
  }
}
