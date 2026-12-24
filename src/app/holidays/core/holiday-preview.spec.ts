import { NO_HOLIDAY_PREVIEW, readHolidayPreview } from './holiday-preview';

const now = new Date(2026, 8, 1, 10, 0);
const HOUR_MS = 60 * 60 * 1000;

describe('readHolidayPreview', () => {
  it('changes nothing without its parameters', () => {
    expect(readHolidayPreview('?products=1,2', now)).toEqual(NO_HOLIDAY_PREVIEW);
  });

  it('reads the theme and the local time the clock starts from', () => {
    expect(readHolidayPreview('?holiday=new-year&holidayDate=2026-09-01T12:00', now)).toEqual({
      themeId: 'new-year',
      clockShiftMs: 2 * HOUR_MS,
    });
  });

  it('reads a bare date as that local day', () => {
    const { clockShiftMs } = readHolidayPreview('?holidayDate=2026-12-31', now);
    expect(new Date(now.getTime() + clockShiftMs).toDateString()).toBe(new Date(2026, 11, 31).toDateString());
  });

  it('ignores a malformed date', () => {
    expect(readHolidayPreview('?holidayDate=soon', now).clockShiftMs).toBe(0);
  });
});
