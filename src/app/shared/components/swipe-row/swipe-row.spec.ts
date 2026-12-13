import { isSwipeSettledOpen } from '@app/shared/components/swipe-row/swipe-row';

describe('isSwipeSettledOpen', () => {
  const actionsWidthPx = 100;

  it.each([
    { name: 'slow drag past the threshold opens', offset: -60, speed: -0.1, expected: true },
    { name: 'slow drag short of the threshold springs back', offset: -30, speed: -0.1, expected: false },
    { name: 'quick flick left opens however short', offset: -15, speed: -0.5, expected: true },
    { name: 'quick flick right closes however far open', offset: -90, speed: 0.5, expected: false },
    { name: 'slow drag back from open past the threshold stays open', offset: -70, speed: 0.1, expected: true },
    { name: 'released at rest stays closed', offset: 0, speed: 0, expected: false },
  ])('$name', ({ offset, speed, expected }) => {
    expect(isSwipeSettledOpen(offset, actionsWidthPx, speed)).toBe(expected);
  });
});
