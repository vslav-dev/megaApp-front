import { Dictionary } from '@app/shared/i18n/en';
import { measureTextWidthPx } from '@app/shared/text-measure';
import { parseIsoParts } from '@app/shared/utils';
import { TimeActivity, TimeEntry, TimeVariant } from '@app/shared/time-types';

// Pure building blocks of the timeline: day numbers, a day's segments, and how a segment's label
// fits its box. Nothing here touches the DOM: a segment's size follows from its share of the day
// and the lane width, so no block is ever measured.

export const MINUTES_PER_DAY = 1440;
const FALLBACK_SEGMENT_COLOR = '#868E96';
const SHORT_SEGMENT_MINUTES = 120;

// Must match the .seg box in timeline-row.scss: horizontal padding (normal / short), the
// background band's height and the line height of a wrapped name.
const SEGMENT_PADDING_PX = 8;
const SHORT_SEGMENT_PADDING_PX = 2;
const BACKGROUND_BAND_PX = 11;
const LINE_HEIGHT_PX = 13;
const MIN_GAP_PX = 4;
const NBSP = ' ';

// The duration abbreviations (h, m) shared with the metrics.
export type DurationUnits = Dictionary['metrics']['units'];
export type DayNames = Dictionary['time']['board'];

export interface Segment {
  entryId: number;
  startMinute: number;
  endMinute: number;
  isTrueStart: boolean;
  isTrueEnd: boolean;
  // The whole entry's length, not only this day's part.
  durationMinutes: number;
  // The variant's activity, null if the catalogue doesn't know the variant.
  activityId: number | null;
  label: string;
  // Background variant name, or null: the segment then has no background band.
  backgroundLabel: string | null;
  // The background variant's activity, null without a known background.
  backgroundActivityId: number | null;
  // The band's color: the background variant's activity color.
  backgroundColor: string;
  color: string;
}

// A segment being dragged or resized: its live absolute range, in minutes since the epoch day 0.
export interface Adjustment {
  entry: TimeEntry;
  startAbs: number;
  endAbs: number;
}

export const DurationPlacement = {
  Inline: 'inline',
  Below: 'below',
} as const;

export type DurationPlacement = (typeof DurationPlacement)[keyof typeof DurationPlacement];

export interface SegmentLabelLayout {
  name: string;
  duration: string;
  durationPlacement: DurationPlacement | null;
  // The name wrapped by words onto two or more lines, or null for an unwrapped name.
  lines: string[] | null;
  isVertical: boolean;
}

export interface DayLabel {
  weekday: string;
  month: string;
  day: string;
  year: string;
}

//                                                            ~~~ DAYS ~~~

export function dayIsoToDayNumber(dayIso: string): number {
  const [year, month, day] = parseIsoParts(dayIso);
  return Math.round(new Date(year, month - 1, day).getTime() / 86_400_000);
}

// A day number counts calendar days, so it maps back through UTC: local getters would land on the
// previous day west of Greenwich.
export function dayNumberToDayIso(dayNumber: number): string {
  const date = new Date(dayNumber * 86_400_000);
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, '0')}-${String(date.getUTCDate()).padStart(2, '0')}`;
}

export function minutesOfDay(iso: string): number {
  return Number(iso.slice(11, 13)) * 60 + Number(iso.slice(14, 16));
}

export function toAbsoluteMinutes(iso: string): number {
  return dayIsoToDayNumber(iso.slice(0, 10)) * MINUTES_PER_DAY + minutesOfDay(iso);
}

export function dayLabel(dayIso: string, names: DayNames): DayLabel {
  const [year, month, day] = parseIsoParts(dayIso);
  return {
    weekday: names.weekdays[new Date(year, month - 1, day).getDay()] ?? '',
    month: names.months[month - 1] ?? '',
    day: String(day),
    year: String(year),
  };
}

export function isWeekend(dayIso: string): boolean {
  const [year, month, day] = parseIsoParts(dayIso);
  const weekday = new Date(year, month - 1, day).getDay();
  return weekday === 0 || weekday === 6;
}

//                                                            ~~~ SEGMENTS ~~~

// A day shows its own entries and the tail of the previous day's entry that crosses midnight.
export function buildDaySegments(
  dayIso: string,
  index: Map<string, TimeEntry[]>,
  activityById: Map<number, TimeActivity>,
  variantById: Map<number, TimeVariant>,
  snapMinutes: number,
): Segment[] {
  const segments: Segment[] = [];
  const ownEntries = index.get(dayIso) ?? [];
  const firstOwnStartMinute = Math.min(MINUTES_PER_DAY, ...ownEntries.map((entry) => minutesOfDay(entry.startAt)));

  for (const entry of ownEntries) {
    const crossesMidnight = entry.endAt.slice(0, 10) !== dayIso;
    segments.push({
      entryId: entry.id,
      startMinute: minutesOfDay(entry.startAt),
      endMinute: crossesMidnight ? MINUTES_PER_DAY : minutesOfDay(entry.endAt),
      isTrueStart: true,
      isTrueEnd: !crossesMidnight,
      durationMinutes: toAbsoluteMinutes(entry.endAt) - toAbsoluteMinutes(entry.startAt),
      ...describeEntry(entry, activityById, variantById),
    });
  }

  const previousDayIso = dayNumberToDayIso(dayIsoToDayNumber(dayIso) - 1);
  for (const entry of index.get(previousDayIso) ?? []) {
    if (entry.endAt.slice(0, 10) !== dayIso) continue;
    const endMinute = minutesOfDay(entry.endAt);
    // An entry ending exactly at midnight leaves a zero-length stub here, only there to be
    // dragged into this day — shown while the day's start has at least one snap step free.
    if (endMinute === 0 && firstOwnStartMinute < snapMinutes) continue;
    segments.push({
      entryId: entry.id,
      startMinute: 0,
      endMinute,
      isTrueStart: false,
      isTrueEnd: true,
      durationMinutes: toAbsoluteMinutes(entry.endAt) - toAbsoluteMinutes(entry.startAt),
      ...describeEntry(entry, activityById, variantById),
    });
  }

  return segments.sort((a, b) => a.startMinute - b.startMinute);
}

// The day's segments with the dragged entry in its live position: removed from where it was,
// drawn where it is now (if that range touches this day).
export function applyAdjustment(
  segments: Segment[],
  dayIso: string,
  adjustment: Adjustment,
  activityById: Map<number, TimeActivity>,
  variantById: Map<number, TimeVariant>,
): Segment[] {
  const withoutDragged = segments.filter((segment) => segment.entryId !== adjustment.entry.id);
  const dayAbsBase = dayIsoToDayNumber(dayIso) * MINUTES_PER_DAY;
  const segStart = Math.max(adjustment.startAbs, dayAbsBase);
  const segEnd = Math.min(adjustment.endAbs, dayAbsBase + MINUTES_PER_DAY);
  if (segStart >= segEnd) return withoutDragged;

  const overlay: Segment = {
    entryId: adjustment.entry.id,
    startMinute: segStart - dayAbsBase,
    endMinute: segEnd - dayAbsBase,
    isTrueStart: segStart === adjustment.startAbs,
    isTrueEnd: segEnd === adjustment.endAbs,
    durationMinutes: adjustment.endAbs - adjustment.startAbs,
    ...describeEntry(adjustment.entry, activityById, variantById),
  };
  return [...withoutDragged, overlay].sort((a, b) => a.startMinute - b.startMinute);
}

// Segment lists compare by value: an edit elsewhere rebuilds this day's list, but an equal list
// leaves the row's DOM alone.
export function sameSegments(a: Segment[], b: Segment[]): boolean {
  return a.length === b.length && a.every((segment, i) => sameSegment(segment, b[i]));
}

function sameSegment(a: Segment, b: Segment | undefined): boolean {
  return (
    b !== undefined &&
    a.entryId === b.entryId &&
    a.startMinute === b.startMinute &&
    a.endMinute === b.endMinute &&
    a.isTrueStart === b.isTrueStart &&
    a.isTrueEnd === b.isTrueEnd &&
    a.durationMinutes === b.durationMinutes &&
    a.activityId === b.activityId &&
    a.label === b.label &&
    a.backgroundLabel === b.backgroundLabel &&
    a.backgroundActivityId === b.backgroundActivityId &&
    a.backgroundColor === b.backgroundColor &&
    a.color === b.color
  );
}

export function isShortSegment(segment: Segment): boolean {
  return segment.endMinute - segment.startMinute < SHORT_SEGMENT_MINUTES;
}

// Label: the variant's name alone. Color: its activity's — the activity only groups and colors.
// The background is a narrow band along the bottom, named and colored by its own activity.
function describeEntry(
  entry: TimeEntry,
  activityById: Map<number, TimeActivity>,
  variantById: Map<number, TimeVariant>,
): Pick<Segment, 'activityId' | 'label' | 'backgroundLabel' | 'backgroundActivityId' | 'backgroundColor' | 'color'> {
  const variant = variantById.get(entry.variantId);
  const activity = variant && activityById.get(variant.activityId);
  const background = entry.backgroundVariantId === null ? null : variantById.get(entry.backgroundVariantId);
  const backgroundActivity = background && activityById.get(background.activityId);
  return {
    activityId: variant?.activityId ?? null,
    label: variant?.name ?? '…',
    backgroundLabel: entry.backgroundVariantId === null ? null : (background?.name ?? '…'),
    backgroundActivityId: background?.activityId ?? null,
    backgroundColor: backgroundActivity?.color ?? FALLBACK_SEGMENT_COLOR,
    color: activity?.color ?? FALLBACK_SEGMENT_COLOR,
  };
}

// Back-to-back segments of one activity (Series, then Youtube — both Media) read as one stretch.
// A sorted day's segments grouped by stretch, in order; a lone segment is a stretch of one.
export function stretchesOf(segments: Segment[]): Segment[][] {
  const stretches: Segment[][] = [];
  for (const segment of segments) {
    const current = stretches.at(-1);
    const previous = current?.at(-1);
    const goesOn =
      previous !== undefined &&
      segment.activityId !== null &&
      previous.activityId === segment.activityId &&
      previous.endMinute === segment.startMinute;
    if (current && goesOn) {
      current.push(segment);
    } else {
      stretches.push([segment]);
    }
  }
  return stretches;
}

export function durationLabel(durationMinutes: number, units: DurationUnits): string {
  const totalMinutes = Math.round(durationMinutes);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (hours === 0) return `${minutes}${units.min}`;
  if (minutes === 0) return `${hours}${units.h}`;
  return `${hours}${units.h} ${minutes}${units.min}`;
}

//                                                            ~~~ LABEL LAYOUT ~~~

export type MeasureText = (text: string) => number;

// A day's labels. A stretch tells its total duration once: in its last segment with room for it,
// looking back from the end (a short wake-up after a long sleep leaves it to the sleep).
export function layoutDayLabels(
  segments: Segment[],
  units: DurationUnits,
  laneWidthPx: number,
  rowHeightPx: number,
  measure: MeasureText | null,
): { segment: Segment; layout: SegmentLabelLayout }[] {
  const layout = (segment: Segment, shownMinutes: number | null) => ({
    segment,
    layout: layoutSegmentLabel(segment, units, laneWidthPx, rowHeightPx, measure, shownMinutes),
  });
  return stretchesOf(segments).flatMap((stretch) => {
    const total = stretch.reduce((sum, segment) => sum + segment.durationMinutes, 0);
    let isTotalPlaced = false;
    const fromTheEnd = [...stretch].reverse().map((segment) => {
      const withTotal = isTotalPlaced ? null : layout(segment, total);
      if (withTotal?.layout.durationPlacement) {
        isTotalPlaced = true;
        return withTotal;
      }
      return layout(segment, null);
    });
    return fromTheEnd.reverse();
  });
}

// The duration goes to the right of a one-line name, or below it if both fit on separate lines.
// A name too wide for one line wraps by words onto as many lines as the height holds (two or
// more), never breaking a word: a word too wide for a line is cut with an ellipsis by CSS, and
// the last line takes all the words left, cut the same way.
export function layoutSegmentLabel(
  segment: Segment,
  units: DurationUnits,
  laneWidthPx: number,
  rowHeightPx: number,
  measure: MeasureText | null,
  shownMinutes: number | null = segment.durationMinutes,
): SegmentLabelLayout {
  // NBSP after the arrow keeps it glued to the first word when the name wraps.
  const name = (segment.isTrueStart ? '' : `◂${NBSP}`) + segment.label;
  const duration = shownMinutes === null ? '' : durationLabel(shownMinutes, units) + (segment.isTrueEnd ? '' : ' ▸');
  const single: SegmentLabelLayout = { name, duration, durationPlacement: null, lines: null, isVertical: false };
  if (laneWidthPx <= 0) return single;

  const blockWidth = ((segment.endMinute - segment.startMinute) / MINUTES_PER_DAY) * laneWidthPx;
  // A block taller than it is wide reads better with its first word turned sideways.
  if (blockWidth > 0 && blockWidth < rowHeightPx) {
    return { ...single, name: name.split(' ')[0] ?? name, isVertical: true };
  }
  if (!measure) return single;

  const padding = isShortSegment(segment) ? SHORT_SEGMENT_PADDING_PX : SEGMENT_PADDING_PX;
  const width = blockWidth - 2 * padding;
  const height = rowHeightPx - (segment.backgroundLabel === null ? 0 : BACKGROUND_BAND_PX);
  const nameWidth = measure(name);
  const maxLines = Math.floor(height / LINE_HEIGHT_PX);

  if (nameWidth <= width) {
    if (duration === '') return single;
    const durationWidth = measure(duration);
    if (nameWidth + MIN_GAP_PX + durationWidth <= width) {
      return { ...single, durationPlacement: DurationPlacement.Inline };
    }
    if (maxLines >= 2 && durationWidth <= width) {
      return { ...single, durationPlacement: DurationPlacement.Below };
    }
    return single;
  }
  if (maxLines < 2) return single;

  const lines: string[] = [];
  for (const word of name.split(' ')) {
    const last = lines.at(-1);
    if (last !== undefined && measure(`${last} ${word}`) <= width) {
      lines[lines.length - 1] = `${last} ${word}`;
    } else {
      lines.push(word);
    }
  }
  if (lines.length < 2) return single;
  return { ...single, lines: [...lines.slice(0, maxLines - 1), lines.slice(maxLines - 1).join(' ')] };
}

// Text measurement cached per font: the same names and durations repeat on every day.
export function cachedMeasure(font: string): MeasureText {
  const widths = new Map<string, number>();
  return (text) => {
    let width = widths.get(text);
    if (width === undefined) {
      width = measureTextWidthPx(text, font);
      widths.set(text, width);
    }
    return width;
  };
}
