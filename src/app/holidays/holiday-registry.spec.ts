import { TestBed } from '@angular/core/testing';
import { isInSeason } from '@app/holidays/core/season';
import { HOLIDAYS } from './holiday-registry';

describe('HOLIDAYS', () => {
  it('has at most one holiday on any day of the year', () => {
    const holidays = TestBed.inject(HOLIDAYS);
    for (let day = 0; day < 366; day++) {
      // 2028 is a leap year.
      const date = new Date(2028, 0, 1 + day);
      const ids = holidays.filter(({ season }) => isInSeason(date, season)).map(({ id }) => id);
      expect(ids.length, `${date.toDateString()}: ${ids.join(', ')}`).toBeLessThanOrEqual(1);
    }
  });

  it('has unique ids', () => {
    const ids = TestBed.inject(HOLIDAYS).map(({ id }) => id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});
