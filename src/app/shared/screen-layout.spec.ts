import { isPhoneScreen, screenColumnCount } from '@app/shared/screen-layout';

describe('isPhoneScreen', () => {
  it.each([
    { name: 'iPhone portrait', width: 393, height: 852, coarse: true, expected: true },
    { name: 'iPhone landscape (screen axes swap)', width: 852, height: 393, coarse: true, expected: true },
    { name: 'largest iPhone', width: 440, height: 956, coarse: true, expected: true },
    { name: 'iPad mini', width: 744, height: 1133, coarse: true, expected: false },
    { name: '7-inch Android tablet', width: 600, height: 960, coarse: true, expected: false },
    { name: 'scaled-up laptop with a fine pointer', width: 960, height: 540, coarse: false, expected: false },
    { name: 'desktop monitor', width: 2560, height: 1440, coarse: false, expected: false },
  ])('$name → $expected', ({ width, height, coarse, expected }) => {
    expect(isPhoneScreen(width, height, coarse)).toBe(expected);
  });
});

describe('screenColumnCount', () => {
  it.each([
    { width: 390, expected: 1 },
    { width: 552, expected: 1 },
    { width: 600, expected: 2 },
    { width: 744, expected: 2 },
    { width: 1024, expected: 3 },
    { width: 1366, expected: 3 },
    { width: 1920, expected: 5 },
  ])('$width px window → $expected columns', ({ width, expected }) => {
    expect(screenColumnCount(width)).toBe(expected);
  });
});
