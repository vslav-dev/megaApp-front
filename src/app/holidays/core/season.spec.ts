import { isInSeason, Season } from './season';

const overNewYear: Season = { from: { month: 12, day: 24 }, to: { month: 1, day: 3 } };
const inAutumn: Season = { from: { month: 10, day: 25 }, to: { month: 10, day: 31 } };

describe('isInSeason', () => {
  it.each([
    [overNewYear, new Date(2026, 11, 23, 23, 59), false],
    [overNewYear, new Date(2026, 11, 24), true],
    [overNewYear, new Date(2026, 11, 31, 23, 59), true],
    [overNewYear, new Date(2027, 0, 1), true],
    [overNewYear, new Date(2027, 0, 3, 23, 59), true],
    [overNewYear, new Date(2027, 0, 4), false],
    [overNewYear, new Date(2027, 5, 15), false],
    [inAutumn, new Date(2026, 9, 24), false],
    [inAutumn, new Date(2026, 9, 25), true],
    [inAutumn, new Date(2026, 9, 31), true],
    [inAutumn, new Date(2026, 10, 1), false],
  ])('%o on %s: %s', (season, date, expected) => {
    expect(isInSeason(date, season)).toBe(expected);
  });
});
