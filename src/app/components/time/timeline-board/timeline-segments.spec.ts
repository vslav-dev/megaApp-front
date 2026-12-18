import { en } from '@app/shared/i18n/en';
import { ru } from '@app/shared/i18n/ru';
import { TimeActivity, TimeEntry, TimeVariant } from '@app/shared/time-types';
import {
  applyAdjustment,
  buildDaySegments,
  dayIsoToDayNumber,
  dayLabel,
  dayNumberToDayIso,
  durationLabel,
  DurationPlacement,
  isWeekend,
  layoutSegmentLabel,
  MeasureText,
  sameSegments,
  Segment,
  layoutDayLabels,
  stretchesOf,
  toAbsoluteMinutes,
} from './timeline-segments';

const media: TimeActivity = { id: 1, name: 'Media', color: '#aa00aa', isArchived: false, createdAt: '', updatedAt: '' };
const sleepActivity: TimeActivity = { id: 2, name: 'Sleep', color: '#0000ff', isArchived: false, createdAt: '', updatedAt: '' };

function variant(id: number, activityId: number, name: string): TimeVariant {
  return { id, activityId, name, isBackground: false, isArchived: false, createdAt: '', updatedAt: '' };
}

const youtube = variant(10, media.id, 'Youtube');
const sleep = variant(20, sleepActivity.id, 'Sleep');
const activityById = new Map([media, sleepActivity].map((item) => [item.id, item]));
const variantById = new Map([youtube, sleep].map((item) => [item.id, item]));

function entry(id: number, variantId: number, startAt: string, endAt: string, backgroundVariantId: number | null = null): TimeEntry {
  return { id, variantId, backgroundVariantId, startAt, endAt, createdAt: '', updatedAt: '' };
}

function index(entries: TimeEntry[]): Map<string, TimeEntry[]> {
  const map = new Map<string, TimeEntry[]>();
  for (const item of entries) {
    const day = item.startAt.slice(0, 10);
    map.set(day, [...(map.get(day) ?? []), item]);
  }
  return map;
}

function segment(overrides: Partial<Segment>): Segment {
  return {
    entryId: 1,
    startMinute: 0,
    endMinute: 720,
    isTrueStart: true,
    isTrueEnd: true,
    durationMinutes: 720,
    activityId: media.id,
    label: 'Youtube',
    backgroundLabel: null,
    backgroundActivityId: null,
    backgroundColor: '#868E96',
    color: '#aa00aa',
    ...overrides,
  };
}

const sleepLook = { activityId: sleepActivity.id, label: 'Sleep', color: '#0000ff' };

// 6px per character: easy to reason about widths.
const measure: MeasureText = (text) => text.length * 6;

describe('timeline-segments', () => {
  describe('buildDaySegments', () => {
    it('builds own entries sorted, with labels and colors from the catalogue', () => {
      const entries = [
        entry(2, youtube.id, '2026-12-10T20:00:00', '2026-12-10T21:30:00', sleep.id),
        entry(1, sleep.id, '2026-12-10T01:00:00', '2026-12-10T08:00:00'),
      ];
      const segments = buildDaySegments('2026-12-10', index(entries), activityById, variantById, 15);

      expect(segments.map((item) => item.entryId)).toEqual([1, 2]);
      expect(segments[0]).toEqual(
        segment({ entryId: 1, startMinute: 60, endMinute: 480, durationMinutes: 420, ...sleepLook }),
      );
      expect(segments[1]).toEqual(
        segment({
          entryId: 2,
          startMinute: 1200,
          endMinute: 1290,
          durationMinutes: 90,
          backgroundLabel: 'Sleep',
          backgroundActivityId: sleepActivity.id,
          backgroundColor: '#0000ff',
        }),
      );
    });

    it('splits an entry crossing midnight between its day and the next', () => {
      const entries = [entry(1, sleep.id, '2026-12-10T23:00:00', '2026-12-11T07:00:00')];
      const first = buildDaySegments('2026-12-10', index(entries), activityById, variantById, 15);
      const second = buildDaySegments('2026-12-11', index(entries), activityById, variantById, 15);

      expect(first).toEqual([
        segment({ startMinute: 1380, endMinute: 1440, isTrueEnd: false, durationMinutes: 480, ...sleepLook }),
      ]);
      expect(second).toEqual([
        segment({ startMinute: 0, endMinute: 420, isTrueStart: false, durationMinutes: 480, ...sleepLook }),
      ]);
    });

    it('drops the midnight stub when the next day starts within one snap step', () => {
      const entries = [
        entry(1, sleep.id, '2026-12-10T22:00:00', '2026-12-11T00:00:00'),
        entry(2, youtube.id, '2026-12-11T00:20:00', '2026-12-11T01:00:00'),
      ];
      expect(buildDaySegments('2026-12-11', index(entries), activityById, variantById, 30).map((item) => item.entryId)).toEqual([2]);
      expect(buildDaySegments('2026-12-11', index(entries), activityById, variantById, 15).map((item) => item.entryId)).toEqual([1, 2]);
    });
  });

  describe('applyAdjustment', () => {
    it('moves the dragged entry to its live range and drops it where it no longer reaches', () => {
      const dragged = entry(1, youtube.id, '2026-12-10T10:00:00', '2026-12-10T11:00:00');
      const base = buildDaySegments('2026-12-10', index([dragged]), activityById, variantById, 15);
      const startAbs = toAbsoluteMinutes('2026-12-11T09:00:00');
      const adjustment = { entry: dragged, startAbs, endAbs: startAbs + 60 };

      expect(applyAdjustment(base, '2026-12-10', adjustment, activityById, variantById)).toEqual([]);
      expect(applyAdjustment([], '2026-12-11', adjustment, activityById, variantById)).toEqual([
        segment({ startMinute: 540, endMinute: 600, durationMinutes: 60 }),
      ]);
    });
  });

  describe('sameSegments', () => {
    it('compares by value', () => {
      expect(sameSegments([segment({})], [segment({})])).toBe(true);
      expect(sameSegments([segment({})], [segment({ color: '#000' })])).toBe(false);
      expect(sameSegments([segment({})], [])).toBe(false);
    });
  });

  describe('stretches', () => {
    // A 1440px lane: one pixel per minute.
    const shown = (segments: Segment[]) =>
      layoutDayLabels(segments, en.metrics.units, 1440, 28, measure).map(({ layout }) =>
        layout.durationPlacement ? layout.duration : null,
      );

    it('groups back-to-back segments of one activity', () => {
      const segments = [
        segment({ entryId: 1, startMinute: 600, endMinute: 720 }),
        segment({ entryId: 2, startMinute: 720, endMinute: 840, label: 'Series' }),
        segment({ entryId: 3, startMinute: 840, endMinute: 900, ...sleepLook }),
        segment({ entryId: 4, startMinute: 910, endMinute: 960, ...sleepLook }),
      ];
      expect(stretchesOf(segments).map((stretch) => stretch.map((item) => item.entryId))).toEqual([[1, 2], [3], [4]]);
    });

    it('keeps a segment of an unknown variant on its own', () => {
      const unknown = segment({ startMinute: 600, endMinute: 720, activityId: null });
      expect(stretchesOf([unknown, { ...unknown, startMinute: 720, endMinute: 840 }])).toHaveLength(2);
    });

    it('shows the total once, in the last segment of the stretch', () => {
      const segments = [
        segment({ entryId: 1, startMinute: 600, endMinute: 720, durationMinutes: 120 }),
        segment({ entryId: 2, startMinute: 720, endMinute: 840, durationMinutes: 120, label: 'Series' }),
      ];
      expect(shown(segments)).toEqual([null, '4h']);
    });

    it('uses the last segment even when its total goes on the second line', () => {
      const sleep = segment({ entryId: 1, startMinute: 0, endMinute: 480, durationMinutes: 480, ...sleepLook });
      const wakeUp = segment({ entryId: 2, startMinute: 480, endMinute: 540, durationMinutes: 60, ...sleepLook, label: 'Wake up' });
      expect(shown([sleep, wakeUp])).toEqual([null, '9h']);
      expect(shown([sleep, { ...wakeUp, backgroundLabel: 'Youtube' }])).toEqual(['9h', null]);
    });
  });

  describe('durationLabel', () => {
    it('writes hours and minutes with the language units', () => {
      expect(durationLabel(45, en.metrics.units)).toBe('45m');
      expect(durationLabel(120, en.metrics.units)).toBe('2h');
      expect(durationLabel(90, en.metrics.units)).toBe('1h 30m');
      expect(durationLabel(90, ru.metrics.units)).toBe('1ч 30м');
    });
  });

  describe('layoutSegmentLabel', () => {
    // A lane of 1440px: a minute is a pixel.
    const lane = 1440;
    const units = en.metrics.units;

    it.each([
      [60, '1ч', DurationPlacement.Below],
      [90, '1ч 30м', DurationPlacement.Below],
      [120, '2ч', DurationPlacement.Inline],
    ])('places the duration for a %i-minute Youtube block', (durationMinutes, duration, durationPlacement) => {
      const block = segment({ endMinute: durationMinutes, durationMinutes });
      expect(layoutSegmentLabel(block, ru.metrics.units, 1200, 32, measure)).toEqual({
        name: 'Youtube',
        duration,
        durationPlacement,
        lines: null,
        isVertical: false,
      });
    });

    // The lane is 1 px per minute and the row 38 px tall: a block narrower than that is turned sideways.
    it.each([15, 30, 37])('renders the first word vertically for a block %i px wide', (minutes) => {
      const layout = layoutSegmentLabel(segment({ label: 'Youtube video', endMinute: minutes }), units, lane, 38, measure);
      expect(layout.name).toBe('Youtube');
      expect(layout.isVertical).toBe(true);
      expect(layout.durationPlacement).toBeNull();
    });

    it('keeps the label horizontal once the block is as wide as the row is tall', () => {
      const layout = layoutSegmentLabel(segment({ label: 'Youtube video', endMinute: 38 }), units, lane, 38, measure);
      expect(layout.isVertical).toBe(false);
    });

    it('stays horizontal while the lane is unmeasured', () => {
      const layout = layoutSegmentLabel(segment({ label: 'Youtube video', endMinute: 15 }), units, 0, 38, measure);
      expect(layout.isVertical).toBe(false);
    });

    it('uses the second line only when the full name fits above it', () => {
      const label = 'Личные проекты (практика)';
      const threeHours = segment({ label, endMinute: 180, durationMinutes: 180 });
      const wrapped = layoutSegmentLabel(threeHours, ru.metrics.units, 1200, 32, measure);
      expect(wrapped.lines).toEqual(['Личные проекты', '(практика)']);
      expect(wrapped.durationPlacement).toBeNull();

      const wider = layoutSegmentLabel({ ...threeHours, endMinute: 210, durationMinutes: 210 }, ru.metrics.units, 1200, 32, measure);
      expect(wider).toEqual({ name: label, duration: '3ч 30м', durationPlacement: DurationPlacement.Below, lines: null, isVertical: false });
    });

    it('requires enough height above the background band for both lines', () => {
      const block = segment({ endMinute: 90, durationMinutes: 90, label: 'Decube', backgroundLabel: 'Youtube' });
      expect(layoutSegmentLabel(block, units, 1200, 36, measure).durationPlacement).toBeNull();
      expect(layoutSegmentLabel(block, units, 1200, 37, measure).durationPlacement).toBe(DurationPlacement.Below);
    });

    it('hides the duration when either label is too wide on its own', () => {
      const truncatedName = segment({ endMinute: 45, durationMinutes: 45 });
      const longDuration = segment({ label: 'A', endMinute: 30, durationMinutes: 750 });
      expect(layoutSegmentLabel(truncatedName, units, lane, 28, measure).durationPlacement).toBeNull();
      expect(layoutSegmentLabel(longDuration, units, lane, 28, measure).durationPlacement).toBeNull();
    });

    it('marks day-boundary edges with arrows', () => {
      const layout = layoutSegmentLabel(segment({ isTrueStart: false, isTrueEnd: false }), units, lane, 28, measure);
      expect(layout.name).toBe('◂ Youtube');
      expect(layout.duration).toBe('12h ▸');
    });

    it('wraps a long name by words onto as many lines as the height holds', () => {
      // A short block: 104 - 2 × 2px padding = 100px of text. 'Personal', 'projects', 'practice'
      // are 48px each; two words with a space (102) never fit on one line.
      const long = segment({ label: 'Personal projects practice', endMinute: 104 });
      expect(layoutSegmentLabel(long, units, lane, 28, measure).lines).toEqual(['Personal', 'projects practice']);
      expect(layoutSegmentLabel(long, units, lane, 40, measure).lines).toEqual(['Personal', 'projects', 'practice']);
      // A background band takes 11px: 28 - 11 leaves one line, so no wrapping.
      expect(layoutSegmentLabel({ ...long, backgroundLabel: 'Sleep' }, units, lane, 28, measure).lines).toBeNull();
    });

    it('stays single-line until the lane width is known', () => {
      expect(layoutSegmentLabel(segment({}), units, 0, 28, measure)).toEqual({
        name: 'Youtube',
        duration: '12h',
        durationPlacement: null,
        lines: null,
        isVertical: false,
      });
    });
  });

  describe('days', () => {
    it('formats the day label and tells weekends', () => {
      expect(dayLabel('2026-12-12', en.time.board)).toEqual({ weekday: 'Sat', month: 'Dec', day: '12', year: '2026' });
      expect(dayLabel('2026-12-14', ru.time.board)).toEqual({ weekday: 'пн', month: 'дек', day: '14', year: '2026' });
      expect(isWeekend('2026-12-12')).toBe(true);
      expect(isWeekend('2026-12-14')).toBe(false);
    });
  });
});

describe('day numbers', () => {
  it('map every day of a year back to itself, DST switches included', () => {
    const first = dayIsoToDayNumber('2026-01-01');
    for (let dayNumber = first; dayNumber < first + 365; dayNumber++) {
      expect(dayIsoToDayNumber(dayNumberToDayIso(dayNumber))).toBe(dayNumber);
    }
    expect(dayNumberToDayIso(first + 364)).toBe('2026-12-31');
  });
});
