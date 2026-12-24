import { HolidayPassport } from '@app/holidays/core/theme';

export const newYearPassport: HolidayPassport = {
  id: 'new-year',
  season: { from: { month: 12, day: 1 }, to: { month: 1, day: 8 } },
  load: () => import('./new-year-theme').then((m) => m.newYearTheme),
};
