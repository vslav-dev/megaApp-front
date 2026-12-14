import { cursorAt, gapAround, moveRange, pasteRange, resizeEnd, stepCursor, stepOnGrid } from './keyboard-cursor';

// 09:00–10:00 and 12:00–12:05 + 12:05–13:00 (two entries back to back), 23:00–24:00.
const RANGES = [
  { start: 540, end: 600 },
  { start: 720, end: 725 },
  { start: 725, end: 780 },
  { start: 1380, end: 1440 },
];

describe('gapAround', () => {
  it('spans from the entry before to the entry after', () => {
    expect(gapAround(RANGES, 650)).toEqual({ start: 600, end: 720 });
  });

  it('reaches the day edges when nothing is there', () => {
    expect(gapAround([], 300)).toEqual({ start: 0, end: 1440 });
  });
});

describe('cursorAt', () => {
  it('lands on the entry under the minute', () => {
    expect(cursorAt(RANGES, 560)).toEqual({ start: 540, end: 600 });
  });

  it('centers an hour slot on a free minute', () => {
    expect(cursorAt(RANGES, 870)).toEqual({ start: 840, end: 900 });
  });

  it('keeps the slot inside its gap', () => {
    expect(cursorAt(RANGES, 610)).toEqual({ start: 600, end: 660 });
  });

  it('shrinks the slot to a gap shorter than an hour', () => {
    expect(cursorAt([{ start: 0, end: 600 }, { start: 630, end: 1440 }], 615)).toEqual({ start: 600, end: 630 });
  });

  it('takes the nearest entry when the gap is too small for a slot', () => {
    const ranges = [{ start: 0, end: 600 }, { start: 605, end: 1440 }];
    expect(cursorAt(ranges, 601)).toEqual({ start: 0, end: 600 });
  });
});

describe('stepCursor', () => {
  it('moves a slot by a snap step, aligning it to the step', () => {
    expect(stepCursor(RANGES, { start: 607, end: 667 }, 1, 15)).toEqual({ start: 615, end: 675 });
    expect(stepCursor(RANGES, { start: 607, end: 667 }, -1, 15)).toEqual({ start: 600, end: 660 });
  });

  it('stops a slot at the edge of its gap, then steps onto the entry beyond', () => {
    const atEdge = stepCursor(RANGES, { start: 645, end: 705 }, 1, 15);
    expect(atEdge).toEqual({ start: 660, end: 720 });
    expect(stepCursor(RANGES, atEdge, 1, 15)).toEqual({ start: 720, end: 725 });
  });

  it('goes from an entry to the slot right next to it', () => {
    expect(stepCursor(RANGES, { start: 540, end: 600 }, 1, 15)).toEqual({ start: 600, end: 660 });
    expect(stepCursor(RANGES, { start: 540, end: 600 }, -1, 15)).toEqual({ start: 480, end: 540 });
  });

  it('goes from an entry to the entry right next to it', () => {
    expect(stepCursor(RANGES, { start: 720, end: 725 }, 1, 15)).toEqual({ start: 725, end: 780 });
    expect(stepCursor(RANGES, { start: 725, end: 780 }, -1, 15)).toEqual({ start: 720, end: 725 });
  });

  it('skips a gap too small for a slot', () => {
    const ranges = [{ start: 540, end: 600 }, { start: 605, end: 700 }];
    expect(stepCursor(ranges, { start: 540, end: 600 }, 1, 15)).toEqual({ start: 605, end: 700 });
  });

  it('stays put at the edges of the day', () => {
    expect(stepCursor(RANGES, { start: 1380, end: 1440 }, 1, 15)).toEqual({ start: 1380, end: 1440 });
    expect(stepCursor(RANGES, { start: 0, end: 60 }, -1, 15)).toEqual({ start: 0, end: 60 });
  });
});

describe('stepOnGrid', () => {
  it('lands an off-grid minute on the grid, then steps along it', () => {
    expect(stepOnGrid(607, 1, 15)).toBe(615);
    expect(stepOnGrid(607, -1, 15)).toBe(600);
    expect(stepOnGrid(600, 1, 15)).toBe(615);
    expect(stepOnGrid(600, -1, 15)).toBe(585);
  });
});

describe('resizeEnd', () => {
  it('moves the end a step on the grid', () => {
    expect(resizeEnd(RANGES, { start: 600, end: 660 }, 1, 15)).toEqual({ start: 600, end: 675 });
    expect(resizeEnd(RANGES, { start: 600, end: 660 }, -1, 15)).toEqual({ start: 600, end: 645 });
  });

  it('stops at the next range', () => {
    expect(resizeEnd(RANGES, { start: 600, end: 710 }, 1, 15)).toEqual({ start: 600, end: 720 });
    expect(resizeEnd(RANGES, { start: 600, end: 720 }, 1, 15)).toEqual({ start: 600, end: 720 });
  });

  it('stops at the limit', () => {
    expect(resizeEnd([], { start: 1380, end: 1430 }, 1, 15, 1440)).toEqual({ start: 1380, end: 1440 });
  });

  it('never gets shorter than a step', () => {
    expect(resizeEnd(RANGES, { start: 600, end: 630 }, -1, 15)).toEqual({ start: 600, end: 615 });
    expect(resizeEnd(RANGES, { start: 600, end: 615 }, -1, 15)).toEqual({ start: 600, end: 615 });
    expect(resizeEnd([], { start: 990, end: 1050 }, -1, 60)).toEqual({ start: 990, end: 1050 });
  });

  it('never gets shorter than the minimum with a small step', () => {
    expect(resizeEnd(RANGES, { start: 600, end: 611 }, -1, 1)).toEqual({ start: 600, end: 610 });
  });

  it('never lengthens a range already shorter than a step', () => {
    expect(resizeEnd(RANGES, { start: 600, end: 610 }, -1, 30)).toEqual({ start: 600, end: 610 });
  });
});

describe('moveRange', () => {
  it('moves onto free time', () => {
    expect(moveRange(RANGES, { start: 600, end: 660 }, 15)).toEqual({ start: 615, end: 675 });
  });

  it('refuses to land on another range, even in part', () => {
    expect(moveRange(RANGES, { start: 600, end: 660 }, 90)).toBeNull();
    expect(moveRange(RANGES, { start: 600, end: 660 }, -15)).toBeNull();
  });
});

describe('pasteRange', () => {
  it('keeps the copied length on free time', () => {
    expect(pasteRange(RANGES, 600, 90)).toEqual({ start: 600, end: 690 });
  });

  it('is cut short by the next range or the limit', () => {
    expect(pasteRange(RANGES, 660, 120)).toEqual({ start: 660, end: 720 });
    expect(pasteRange([], 1400, 120, 1440)).toEqual({ start: 1400, end: 1440 });
  });

  it('refuses taken time and too little room', () => {
    expect(pasteRange(RANGES, 550, 30)).toBeNull();
    expect(pasteRange(RANGES, 715, 60)).toBeNull();
  });
});
