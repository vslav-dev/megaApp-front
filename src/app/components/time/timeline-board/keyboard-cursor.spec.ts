import {
  cursorAt,
  cursorAtPointer,
  gapAround,
  jumpCursor,
  jumpDayNumber,
  moveRange,
  pasteRange,
  resizeEnd,
  stepCursor,
  stepOnGrid,
} from './keyboard-cursor';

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

describe('cursorAtPointer', () => {
  it('keeps the hovered free slot when its center snaps onto an entry', () => {
    expect(cursorAtPointer(RANGES, 601, 600)).toEqual({ start: 600, end: 660 });
    expect(cursorAtPointer(RANGES, 535, 540)).toEqual({ start: 480, end: 540 });
  });

  it('uses the actual hovered entry even when the snapped minute lands elsewhere', () => {
    expect(cursorAtPointer(RANGES, 599, 600)).toEqual({ start: 540, end: 600 });
    expect(cursorAtPointer(RANGES, 723, 720)).toEqual({ start: 720, end: 725 });
  });

  it('keeps a gap too short for the mouse preview unselected', () => {
    expect(cursorAtPointer([{ start: 0, end: 600 }, { start: 605, end: 1440 }], 601, 600)).toBeNull();
  });

  it('can move a hovered slot by one step immediately', () => {
    const hovered = cursorAtPointer(RANGES, 870, 870);
    expect(hovered).toEqual({ start: 840, end: 900 });
    if (!hovered) throw new Error('Expected a hovered slot');
    expect(stepCursor(RANGES, hovered, -1, 30)).toEqual({ start: 810, end: 870 });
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

describe('jumpCursor', () => {
  it('jumps directly to either end of a free stretch', () => {
    const slot = { start: 900, end: 960 };
    expect(jumpCursor(RANGES, slot, -1)).toEqual({ start: 780, end: 840 });
    expect(jumpCursor(RANGES, slot, 1)).toEqual({ start: 1320, end: 1380 });
  });

  it('reaches either end of an entirely empty day and stops there', () => {
    expect(jumpCursor([], { start: 900, end: 960 }, -1)).toEqual({ start: 0, end: 60 });
    expect(jumpCursor([], { start: 0, end: 60 }, -1)).toEqual({ start: 0, end: 60 });
    expect(jumpCursor([], { start: 900, end: 960 }, 1)).toEqual({ start: 1380, end: 1440 });
    expect(jumpCursor([], { start: 1380, end: 1440 }, 1)).toEqual({ start: 1380, end: 1440 });
  });

  it('traverses consecutive entries even when ranges are unordered', () => {
    const ranges = [
      { start: 600, end: 720 },
      { start: 480, end: 600 },
      { start: 720, end: 840 },
    ];
    expect(jumpCursor(ranges, { start: 600, end: 720 }, -1)).toEqual({ start: 480, end: 600 });
    expect(jumpCursor(ranges, { start: 600, end: 720 }, 1)).toEqual({ start: 720, end: 840 });
  });

  it('crosses a boundary in an ordinary step when already at the edge', () => {
    expect(jumpCursor(RANGES, { start: 780, end: 840 }, -1)).toEqual({ start: 725, end: 780 });
    expect(jumpCursor(RANGES, { start: 720, end: 725 }, -1)).toEqual({ start: 660, end: 720 });
    expect(jumpCursor(RANGES, { start: 1320, end: 1380 }, 1)).toEqual({ start: 1380, end: 1440 });
    expect(jumpCursor(RANGES, { start: 1380, end: 1440 }, -1)).toEqual({ start: 1320, end: 1380 });
  });

  it('moves between alternating single entries and short gaps like normal arrows', () => {
    const ranges = [{ start: 60, end: 120 }, { start: 180, end: 240 }];
    expect(jumpCursor(ranges, { start: 60, end: 120 }, 1)).toEqual({ start: 120, end: 180 });
    expect(jumpCursor(ranges, { start: 120, end: 180 }, 1)).toEqual({ start: 180, end: 240 });
  });

  it('skips an unselectable gap when crossing it', () => {
    const ranges = [{ start: 0, end: 600 }, { start: 605, end: 1440 }];
    expect(jumpCursor(ranges, { start: 0, end: 600 }, 1)).toEqual({ start: 605, end: 1440 });
  });
});

describe('jumpDayNumber', () => {
  const isOccupied = (day: number) => day >= 3 && day <= 5;

  it('jumps to the edge of consecutive occupied days', () => {
    expect(jumpDayNumber(4, -1, 0, 9, isOccupied)).toBe(3);
    expect(jumpDayNumber(4, 1, 0, 9, isOccupied)).toBe(5);
  });

  it('jumps to the edge of consecutive free days', () => {
    expect(jumpDayNumber(0, 1, 0, 9, isOccupied)).toBe(2);
    expect(jumpDayNumber(9, -1, 0, 9, isOccupied)).toBe(6);
    expect(jumpDayNumber(7, 1, 0, 9, isOccupied)).toBe(9);
  });

  it('crosses to the adjacent day at a boundary and stops at the history edge', () => {
    expect(jumpDayNumber(3, -1, 0, 9, isOccupied)).toBe(2);
    expect(jumpDayNumber(2, 1, 0, 9, isOccupied)).toBe(3);
    expect(jumpDayNumber(5, 1, 0, 9, isOccupied)).toBe(6);
    expect(jumpDayNumber(0, -1, 0, 9, isOccupied)).toBe(0);
    expect(jumpDayNumber(9, 1, 0, 9, isOccupied)).toBe(9);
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
