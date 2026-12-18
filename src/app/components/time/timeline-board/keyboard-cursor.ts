import { MINUTES_PER_DAY } from './timeline-segments';

// Minutes of one day: [start, end).
export interface Range {
  start: number;
  end: number;
}

export const MIN_DURATION_MINUTES = 10;
export const DEFAULT_DURATION_MINUTES = 60;

// The keyboard cursor walks one day's lane: a free slot (up to an hour) or a whole entry. The
// functions below take the day's entries as ranges clipped to the day, in any order.

export function midpoint(range: Range): number {
  return (range.start + range.end) / 2;
}

export function entryAt<R extends Range>(ranges: R[], minute: number): R | undefined {
  return ranges.find((range) => minute >= range.start && minute < range.end);
}

// The free stretch around a minute that no entry covers.
export function gapAround(ranges: Range[], minute: number): Range {
  let start = 0;
  let end = MINUTES_PER_DAY;
  for (const range of ranges) {
    if (range.end <= minute && range.end > start) start = range.end;
    if (range.start > minute && range.start < end) end = range.start;
  }
  return { start, end };
}

// Where the cursor lands around a minute (on entering the board, on another day): the entry
// there, else an hour-long slot centered on it and kept inside its gap. A gap too small for a
// slot gives the nearest entry.
export function cursorAt(ranges: Range[], minute: number): Range {
  const entry = entryAt(ranges, minute);
  if (entry) return entry;
  return slotInGap(gapAround(ranges, minute), minute) ?? nearestRange(ranges, minute);
}

// Hit-test at the actual mouse position; snap only the center of a free slot.
export function cursorAtPointer(ranges: Range[], rawMinute: number, snappedCenter: number): Range | null {
  return entryAt(ranges, rawMinute) ?? slotInGap(gapAround(ranges, rawMinute), snappedCenter);
}

export function slotInGap(gap: Range, center: number): Range | null {
  const duration = Math.min(DEFAULT_DURATION_MINUTES, gap.end - gap.start);
  if (duration < MIN_DURATION_MINUTES) return null;
  const start = Math.max(gap.start, Math.min(center - duration / 2, gap.end - duration));
  return { start, end: start + duration };
}

// One arrow press along the day. A slot moves by a snap step, stops at the gap's edge, and the
// next press steps onto the entry beyond it. From an entry the cursor goes to the slot right
// next to it, or to the next entry if there is no room for a slot. The day's edges stop it.
export function stepCursor(ranges: Range[], cursor: Range, direction: 1 | -1, stepMinutes: number): Range {
  const entry = entryAt(ranges, midpoint(cursor));
  if (entry) return stepFromEntry(ranges, entry, direction);

  const gap = gapAround(ranges, midpoint(cursor));
  const duration = Math.min(DEFAULT_DURATION_MINUTES, gap.end - gap.start);
  const desiredStart = stepOnGrid(cursor.start, direction, stepMinutes);
  const start = Math.max(gap.start, Math.min(desiredStart, gap.end - duration));
  if (start !== cursor.start || start + duration !== cursor.end) return { start, end: start + duration };
  return entryBeyond(ranges, direction > 0 ? gap.end : gap.start, direction) ?? cursor;
}

// Jump to the last slot or entry of a continuous free or occupied stretch.
// Once at its edge, cross into the adjacent stretch with a normal step.
export function jumpCursor(ranges: Range[], cursor: Range, direction: 1 | -1): Range {
  const entry = entryAt(ranges, midpoint(cursor));
  if (entry) {
    let last = entry;
    let next = entryBeyond(ranges, direction > 0 ? last.end : last.start, direction);
    while (next) {
      last = next;
      next = entryBeyond(ranges, direction > 0 ? last.end : last.start, direction);
    }
    return last === entry ? stepFromEntry(ranges, entry, direction) : last;
  }

  const gap = gapAround(ranges, midpoint(cursor));
  const edge = direction > 0 ? gap.end : gap.start;
  if ((direction > 0 ? cursor.end : cursor.start) === edge) {
    return entryBeyond(ranges, edge, direction) ?? cursor;
  }
  return slotInGap(gap, edge) ?? cursor;
}

// The same jump across days, along the cursor's fixed anchor minute.
export function jumpDayNumber(
  day: number,
  direction: 1 | -1,
  firstDay: number,
  lastDay: number,
  isOccupied: (day: number) => boolean,
): number {
  let next = day + direction;
  if (next < firstDay || next > lastDay) return day;
  const occupied = isOccupied(day);
  if (isOccupied(next) !== occupied) return next;

  while (next >= firstDay && next <= lastDay && isOccupied(next) === occupied) {
    day = next;
    next += direction;
  }
  return day;
}

function stepFromEntry(ranges: Range[], entry: Range, direction: 1 | -1): Range {
  const edge = direction > 0 ? entry.end : entry.start;
  if (edge <= 0 || edge >= MINUTES_PER_DAY) return entry;
  const neighbour = entryBeyond(ranges, edge, direction);
  if (neighbour) return neighbour;

  const gap = gapAround(ranges, direction > 0 ? edge : edge - 0.5);
  const duration = Math.min(DEFAULT_DURATION_MINUTES, gap.end - gap.start);
  if (duration < MIN_DURATION_MINUTES) {
    return entryBeyond(ranges, direction > 0 ? gap.end : gap.start, direction) ?? entry;
  }
  return direction > 0 ? { start: edge, end: edge + duration } : { start: edge - duration, end: edge };
}

// The entry that touches an edge from the given side; none past the day's edges.
function entryBeyond(ranges: Range[], edge: number, direction: 1 | -1): Range | undefined {
  if (edge <= 0 || edge >= MINUTES_PER_DAY) return undefined;
  return entryAt(ranges, direction > 0 ? edge : edge - 0.5);
}

// The next point of the snap grid past a minute: an off-grid minute lands on the grid first.
export function stepOnGrid(minute: number, direction: 1 | -1, stepMinutes: number): number {
  return direction > 0
    ? (Math.floor(minute / stepMinutes) + 1) * stepMinutes
    : (Math.ceil(minute / stepMinutes) - 1) * stepMinutes;
}

// The functions below work on any minute scale — the day's minutes for a slot, absolute minutes
// for an entry that may cross midnight. `others` are the ranges around, the moved one left out.

export function overlapsAny(others: Range[], range: Range): boolean {
  return others.some((other) => other.start < range.end && other.end > range.start);
}

// One Shift+arrow press: the end moves a step on the grid, no shorter than a step (nor than the
// minimum), no further than the next range or the limit. Shrinking never lengthens a range that
// is already shorter than that.
export function resizeEnd(
  others: Range[],
  range: Range,
  direction: 1 | -1,
  stepMinutes: number,
  maxEnd = Infinity,
): Range {
  const candidate = stepOnGrid(range.end, direction, stepMinutes);
  if (direction < 0) {
    const shortestEnd = range.start + Math.max(stepMinutes, MIN_DURATION_MINUTES);
    return { start: range.start, end: Math.min(range.end, Math.max(candidate, shortestEnd)) };
  }
  const limit = others.reduce((min, other) => (other.start >= range.end ? Math.min(min, other.start) : min), maxEnd);
  return { start: range.start, end: Math.min(candidate, limit) };
}

// A whole move or none: the range lands only on free time.
export function moveRange(others: Range[], range: Range, deltaMinutes: number): Range | null {
  const moved = { start: range.start + deltaMinutes, end: range.end + deltaMinutes };
  return overlapsAny(others, moved) ? null : moved;
}

// A pasted copy: its length from the start, cut short by the next range or the limit. None on
// taken time or with no room for the minimum.
export function pasteRange(others: Range[], start: number, duration: number, maxEnd = Infinity): Range | null {
  if (others.some((other) => start >= other.start && start < other.end)) return null;
  const limit = others.reduce((min, other) => (other.start >= start ? Math.min(min, other.start) : min), maxEnd);
  const end = Math.min(start + duration, limit);
  return end - start >= MIN_DURATION_MINUTES ? { start, end } : null;
}

function nearestRange(ranges: Range[], minute: number): Range {
  const distance = (range: Range) => Math.max(range.start - minute, minute - range.end, 0);
  return ranges.reduce((nearest, range) => (distance(range) < distance(nearest) ? range : nearest));
}
