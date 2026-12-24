import { createFakeBrush } from '@app/testing/canvas.fake';
import { HolidayScene, SceneLayout } from './scene';
import { Decoration, HolidayAnchor, Rect, Stage, StageEvent, StageEventType, StageFacts, StageLayer } from './theme';

const rect: Rect = { x: 0, y: 0, width: 10, height: 10 };
const layout: SceneLayout = {
  size: { width: 390, height: 800 },
  anchors: {
    [HolidayAnchor.DateRowStart]: rect,
    [HolidayAnchor.DateRowEnd]: rect,
    [HolidayAnchor.DayCard]: rect,
    [HolidayAnchor.EntryList]: rect,
  },
};
const facts: StageFacts = {
  dayIso: '2026-10-31',
  entryCount: 2,
  goalPercent: 40,
  isDark: true,
  today: new Date(2026, 9, 31),
};

function createScene(decorations: Decoration[], { isStill = false, startFacts = facts } = {}): HolidayScene {
  const theme = { decorations: decorations.map((decoration) => () => decoration) };
  return new HolidayScene(theme, layout, startFacts, isStill);
}

function createListener(layer: StageLayer = StageLayer.Middle) {
  const events: StageEvent[] = [];
  const decoration: Decoration = { layer, draw: vi.fn(), onEvent: (event) => events.push(event) };
  return { decoration, events };
}

describe('HolidayScene events', () => {
  it.each<[string, Partial<StageFacts>, StageEventType[]]>([
    ['an added entry', { entryCount: 3 }, [StageEventType.EntriesAdded]],
    ['a removed entry', { entryCount: 1 }, [StageEventType.EntriesRemoved]],
    ['an edited entry', { goalPercent: 50 }, []],
    ['another day', { dayIso: '2026-10-30', entryCount: 9 }, [StageEventType.EntriesReplaced]],
    [
      'the entry that reaches the goal',
      { entryCount: 3, goalPercent: 100 },
      [StageEventType.EntriesAdded, StageEventType.GoalReached],
    ],
    ['an edit that reaches the goal', { goalPercent: 120 }, []],
    ['a theme switch', { isDark: false }, []],
  ])('%s', (_name, change, expected) => {
    const { decoration, events } = createListener();
    createScene([decoration]).setFacts({ ...facts, ...change });
    expect(events.map(({ type }) => type)).toEqual(expected);
  });

  it('takes the entries that have just been loaded for replaced, not added', () => {
    const { decoration, events } = createListener();
    const scene = createScene([decoration], { startFacts: { ...facts, entryCount: null, goalPercent: 0 } });
    scene.setFacts({ ...facts, goalPercent: 130 });
    expect(events).toEqual([{ type: StageEventType.EntriesReplaced }]);
  });

  it('does not celebrate the goal twice', () => {
    const { decoration, events } = createListener();
    const scene = createScene([decoration], { startFacts: { ...facts, goalPercent: 110 } });
    scene.setFacts({ ...facts, entryCount: 3, goalPercent: 130 });
    expect(events).toEqual([{ type: StageEventType.EntriesAdded }]);
  });
});

describe('HolidayScene taps', () => {
  it('gives the tap to the top decoration only', () => {
    const lower: Decoration = { layer: StageLayer.Back, draw: vi.fn(), onTap: vi.fn(() => true) };
    const upper: Decoration = { layer: StageLayer.Middle, draw: vi.fn(), onTap: vi.fn(() => true) };
    const { decoration, events } = createListener();
    createScene([lower, upper, decoration]).tap({ x: 5, y: 5 });
    expect(upper.onTap).toHaveBeenCalledOnce();
    expect(lower.onTap).not.toHaveBeenCalled();
    expect(events).toEqual([]);
  });

  it('reports a tap nobody took, in the coordinates of each layer', () => {
    const middle = createListener(StageLayer.Middle);
    const front = createListener(StageLayer.Front);
    const scene = createScene([middle.decoration, front.decoration]);
    scene.fixedOrigin = { x: 0, y: 300 };
    scene.tap({ x: 50, y: 400 });
    expect(middle.events).toEqual([{ type: StageEventType.BackgroundTapped, point: { x: 50, y: 400 } }]);
    expect(front.events).toEqual([{ type: StageEventType.BackgroundTapped, point: { x: 50, y: 100 } }]);
  });
});

describe('HolidayScene drawing', () => {
  it('draws each decoration on its own layer', () => {
    const back = createListener(StageLayer.Back).decoration;
    const front = createListener(StageLayer.Front).decoration;
    createScene([back, front]).draw(StageLayer.Back, createFakeBrush().brush);
    expect(back.draw).toHaveBeenCalledOnce();
    expect(front.draw).not.toHaveBeenCalled();
  });

  it('gives the taken areas in the coordinates of the middle layer', () => {
    const tree: Decoration = { layer: StageLayer.Back, draw: vi.fn(), takenArea: () => ({ ...rect, y: 500 }) };
    const scene = createScene([tree]);
    scene.fixedOrigin = { x: 0, y: 200 };
    expect(scene.takenAreas).toEqual([{ ...rect, y: 700 }]);
  });

  it('lets a decoration look at the stage while it is being created', () => {
    const seen: number[] = [];
    const create = (stage: Stage): Decoration => {
      seen.push(stage.takenAreas.length);
      return { layer: StageLayer.Back, draw: vi.fn() };
    };
    new HolidayScene({ decorations: [create] }, layout, facts, false);
    expect(seen).toEqual([0]);
  });

  it('a still picture has no motion-only decorations and is already at rest', () => {
    const motionOnly: Decoration = { layer: StageLayer.Back, isMotionOnly: true, draw: vi.fn(), step: vi.fn() };
    const lamp: Decoration = { layer: StageLayer.Back, draw: vi.fn(), step: vi.fn() };
    const scene = createScene([motionOnly, lamp], { isStill: true });
    scene.draw(StageLayer.Back, createFakeBrush().brush);
    expect(motionOnly.step).not.toHaveBeenCalled();
    expect(motionOnly.draw).not.toHaveBeenCalled();
    expect(lamp.step).toHaveBeenCalled();
    expect(lamp.draw).toHaveBeenCalledOnce();
  });
});
