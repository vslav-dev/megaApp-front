import {
  cursorAfterRecalculation,
  earliestHistoryBucket,
  nextHistorySinceBucket,
  parseMetricsCursorMap,
  splitScopeIntoBatches,
} from '@app/shared/metrics-history-range';
import { MetricsScopeEntry } from '@app/shared/types';

function names(prefix: string, count: number): string[] {
  return Array.from({ length: count }, (_, index) => `${prefix}${index}`);
}

function metricCount(batch: MetricsScopeEntry[]): number {
  return batch.reduce((total, entry) => total + entry.metricNames.length, 0);
}

describe('splitScopeIntoBatches', () => {
  it('keeps a scope within the limit as a single batch', () => {
    const scope = [{ service: 'api', metricNames: names('m', 3) }];
    expect(splitScopeIntoBatches(scope, 5)).toEqual([scope]);
  });

  it('returns no batches for an empty scope', () => {
    expect(splitScopeIntoBatches([], 5)).toEqual([]);
  });

  it('splits one large service across batches without losing or duplicating a metric', () => {
    const all = names('m', 12);
    const batches = splitScopeIntoBatches([{ service: 'api', metricNames: all }], 5);

    expect(batches.map(metricCount)).toEqual([5, 5, 2]);
    expect(batches.flatMap((batch) => batch.flatMap((entry) => entry.metricNames))).toEqual(all);
    expect(batches.every((batch) => batch.every((entry) => entry.service === 'api'))).toBe(true);
  });

  it('packs several small services into a batch and cuts a service at the batch boundary', () => {
    const batches = splitScopeIntoBatches(
      [
        { service: 'a', metricNames: names('a', 3) },
        { service: 'b', metricNames: names('b', 4) },
        { service: 'c', metricNames: names('c', 2) },
      ],
      5,
    );

    expect(batches).toEqual([
      [
        { service: 'a', metricNames: names('a', 3) },
        { service: 'b', metricNames: ['b0', 'b1'] },
      ],
      [
        { service: 'b', metricNames: ['b2', 'b3'] },
        { service: 'c', metricNames: names('c', 2) },
      ],
    ]);
  });

  it('starts a fresh batch when a batch fills up exactly at the end of a service', () => {
    const batches = splitScopeIntoBatches(
      [
        { service: 'a', metricNames: names('a', 5) },
        { service: 'b', metricNames: names('b', 1) },
      ],
      5,
    );

    expect(batches.map(metricCount)).toEqual([5, 1]);
  });
});

describe('nextHistorySinceBucket', () => {
  const latest = 1_000_000 * 60;

  it('starts at the window start for a metric that was never fetched', () => {
    expect(nextHistorySinceBucket('minute', 0, latest)).toBe(earliestHistoryBucket('minute', latest));
  });

  it('resumes right after a cursor that is inside the window', () => {
    const cursor = latest - 10 * 60;
    expect(nextHistorySinceBucket('minute', cursor, latest)).toBe(cursor + 60);
  });

  it('reports nothing to fetch once the cursor has caught up', () => {
    expect(nextHistorySinceBucket('minute', latest, latest)).toBe(latest + 60);
  });

  it.each(['minute', 'hour', 'day'] as const)(
    'never reaches back past the window start for a stale %s cursor',
    (granularity) => {
      const staleCursor = latest - 10_000 * 86_400;
      expect(nextHistorySinceBucket(granularity, staleCursor, latest)).toBe(earliestHistoryBucket(granularity, latest));
    },
  );
});

describe('cursorAfterRecalculation', () => {
  const loaded = { minute: 300, hour: 200, day: 100 };
  const notLoaded = { hour: 0, day: 0 };

  it.each([
    ['never recalculated', loaded, undefined, loaded],
    ['recalculated after it was loaded', loaded, 5, { ...loaded, ...notLoaded }],
    ['recalculated once more', { ...loaded, recalculatedAt: 5 }, 9, { ...loaded, ...notLoaded, recalculatedAt: 5 }],
    ['loaded after the recalculation', { ...loaded, recalculatedAt: 5 }, 5, { ...loaded, recalculatedAt: 5 }],
    ['no catalog yet', { ...loaded, recalculatedAt: 5 }, undefined, { ...loaded, recalculatedAt: 5 }],
    ['nothing loaded', undefined, 5, undefined],
  ])('%s', (_case, cursor, recalculatedAt, expected) => {
    expect(cursorAfterRecalculation(cursor, recalculatedAt)).toEqual(expected);
  });
});

describe('parseMetricsCursorMap', () => {
  it('reads cursors stored before and after recalculation marks appeared', () => {
    expect(
      parseMetricsCursorMap({ old: { minute: 1, hour: 2, day: 3 }, marked: { minute: 1, recalculatedAt: 5 }, bad: null }),
    ).toEqual({
      old: { minute: 1, hour: 2, day: 3 },
      marked: { minute: 1, hour: 0, day: 0, recalculatedAt: 5 },
      bad: { minute: 0, hour: 0, day: 0 },
    });
  });
});
