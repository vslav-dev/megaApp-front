import { HolidayPassport } from '@app/holidays/core/theme';

export const newYearPassport: HolidayPassport = {
  id: 'new-year',
  season: { from: { month: 12, day: 24 }, to: { month: 1, day: 3 } },
  load: () => import('./new-year-theme').then((m) => m.newYearTheme),
};
