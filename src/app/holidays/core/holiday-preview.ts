// Lets a holiday be built and checked out of season, on a dev server only:
//   /food?holiday=new-year                                      any theme on any day
//   /food?holiday=new-year&holidayDate=2026-12-31T23:59         the same, with the clock started there
export interface HolidayPreview {
  themeId: string | null;
  clockShiftMs: number;
}

export const NO_HOLIDAY_PREVIEW: HolidayPreview = { themeId: null, clockShiftMs: 0 };

export function readHolidayPreview(search: string, now: Date): HolidayPreview {
  const params = new URLSearchParams(search);
  const date = params.get('holidayDate');
  // A bare date would be read as UTC midnight; with a time it is local.
  const startMs = date ? new Date(date.includes('T') ? date : `${date}T12:00`).getTime() : NaN;
  return {
    themeId: params.get('holiday'),
    clockShiftMs: Number.isNaN(startMs) ? 0 : startMs - now.getTime(),
  };
}
