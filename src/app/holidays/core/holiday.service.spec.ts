import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { AuthService, AuthSessionState } from '@app/services/auth.service';
import { DeviceInfoService } from '@app/services/device-info.service';
import { I18nService } from '@app/services/i18n.service';
import { TelemetryService } from '@app/services/telemetry.service';
import { Language } from '@app/shared/i18n/language';
import { HOLIDAYS } from '@app/holidays/holiday-registry';
import { HolidayService } from './holiday.service';
import { HolidayPassport, HolidayTheme } from './theme';

const theme: HolidayTheme = {
  dayCardMessage: (now, language) => `${language} ${now.getDate()} ${now.getHours()}:${now.getMinutes()}`,
};

function setup(passport: Partial<HolidayPassport> = {}) {
  const load = vi.fn(() => Promise.resolve(theme));
  const holiday: HolidayPassport = {
    id: 'autumn',
    season: { from: { month: 10, day: 30 }, to: { month: 10, day: 31 } },
    load,
    ...passport,
  };
  const isCompact$$ = signal(true);
  const logError = vi.fn();
  TestBed.configureTestingModule({
    providers: [
      { provide: HOLIDAYS, useValue: [holiday] },
      { provide: DeviceInfoService, useValue: { isCompact$$ } },
      { provide: I18nService, useValue: { language$$: signal(Language.En) } },
      { provide: TelemetryService, useValue: { logError } },
      {
        provide: AuthService,
        useValue: { sessionState$$: signal(AuthSessionState.Guest), sessionGeneration$$: signal(0) },
      },
    ],
  });
  return { service: TestBed.inject(HolidayService), load, isCompact$$, logError };
}

async function settle(): Promise<void> {
  TestBed.tick();
  await vi.advanceTimersByTimeAsync(0);
  TestBed.tick();
}

describe('HolidayService', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 9, 31, 12, 0));
  });
  afterEach(() => vi.useRealTimers());

  it('loads the theme of the current season', async () => {
    const { service } = setup();
    await settle();
    expect(service.isAvailable$$()).toBe(true);
    expect(service.theme$$()).toBe(theme);
    expect(service.dayCardMessage$$()).toBe('en 31 12:0');
  });

  it('asks for the message again every minute, while the day stays the same', async () => {
    const { service } = setup();
    await settle();
    const today = service.today$$();

    await vi.advanceTimersByTimeAsync(60_000);
    expect(service.dayCardMessage$$()).toBe('en 31 12:1');
    expect(service.today$$()).toBe(today);
  });

  it('downloads nothing out of season', async () => {
    vi.setSystemTime(new Date(2026, 6, 1));
    const { service, load } = setup();
    await settle();
    expect(service.isAvailable$$()).toBe(false);
    expect(service.theme$$()).toBeNull();
    expect(load).not.toHaveBeenCalled();
  });

  it('downloads nothing on a wide screen', async () => {
    const { service, load, isCompact$$ } = setup();
    isCompact$$.set(false);
    await settle();
    expect(service.isAvailable$$()).toBe(false);
    expect(load).not.toHaveBeenCalled();
  });

  it('downloads nothing for a disabled holiday', async () => {
    const { service, load } = setup({ isDisabled: true });
    await settle();
    expect(service.isAvailable$$()).toBe(false);
    expect(load).not.toHaveBeenCalled();
  });

  it('is switched off and on by the user at once', async () => {
    const { service } = setup();
    await settle();

    service.isEnabled$$.set(false);
    await settle();
    expect(service.theme$$()).toBeNull();
    expect(service.isAvailable$$()).toBe(true);

    service.isEnabled$$.set(true);
    await settle();
    expect(service.theme$$()).toBe(theme);
  });

  it('goes away by itself at midnight after the last day', async () => {
    vi.setSystemTime(new Date(2026, 9, 31, 23, 59, 30));
    const { service } = setup();
    await settle();
    expect(service.theme$$()).toBe(theme);

    await vi.advanceTimersByTimeAsync(30_000);
    await settle();
    expect(service.theme$$()).toBeNull();
  });

  it('stays off and reports the error when the theme cannot be loaded', async () => {
    const error = new Error('no such chunk');
    const load = vi.fn(() => Promise.reject(error));
    const { service, logError } = setup({ load });
    await settle();
    await settle();
    expect(service.theme$$()).toBeNull();
    expect(load).toHaveBeenCalledTimes(1);
    expect(logError).toHaveBeenCalledExactlyOnceWith(error, { source: 'holiday' });
  });

  it('turns the theme off when it fails while working', async () => {
    const { service } = setup();
    await settle();
    service.turnOffAfterFailure(new Error('cannot draw'));
    await settle();
    expect(service.theme$$()).toBeNull();
    expect(service.dayCardMessage$$()).toBeNull();
  });
});
