import { InjectionToken } from '@angular/core';
import { HolidayPassport } from '@app/holidays/core/theme';
import { newYearPassport } from '@app/holidays/themes/new-year/new-year-passport';

// Every holiday of the app. Seasons must not overlap: at most one theme is on at a time.
export const HOLIDAYS = new InjectionToken<readonly HolidayPassport[]>('HOLIDAYS', {
  factory: () => [newYearPassport],
});
