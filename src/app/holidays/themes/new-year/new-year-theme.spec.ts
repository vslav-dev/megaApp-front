import { HolidayScene, SceneLayout } from '@app/holidays/core/scene';
import { HolidayAnchor, StageFacts, StageLayer } from '@app/holidays/core/theme';
import { createFakeBrush, FakeBrush, stubCanvas } from '@app/testing/canvas.fake';
import { placeLamps } from './card-lights';
import { newYearTheme } from './new-year-theme';

const card = { x: 8, y: 48, width: 374, height: 42 };
const layout: SceneLayout = {
  size: { width: 390, height: 844 },
  anchors: {
    [HolidayAnchor.DateRowStart]: { x: 16, y: 8, width: 74, height: 28 },
    [HolidayAnchor.DateRowEnd]: { x: 270, y: 8, width: 104, height: 28 },
    [HolidayAnchor.DayCard]: card,
    [HolidayAnchor.EntryList]: { x: 8, y: 102, width: 374, height: 82 },
  },
};
const facts: StageFacts = {
  dayIso: '2026-12-24',
  entryCount: 2,
  goalPercent: 40,
  isDark: true,
  today: new Date(2026, 11, 24),
};

function createScene(change: Partial<StageFacts> = {}, isStill = false): HolidayScene {
  return new HolidayScene(newYearTheme, layout, { ...facts, ...change }, isStill);
}

function run(scene: HolidayScene, seconds: number): void {
  for (let time = 0; time < seconds; time += 0.03) scene.step(0.03);
}

function drawAll(scene: HolidayScene): Record<StageLayer, FakeBrush['calls']> {
  const draw = (layer: StageLayer): FakeBrush['calls'] => {
    const { brush, calls } = createFakeBrush();
    scene.draw(layer, brush);
    return calls;
  };
  return { back: draw(StageLayer.Back), middle: draw(StageLayer.Middle), front: draw(StageLayer.Front) };
}

function countShapes(calls: FakeBrush['calls']): number {
  return calls.filter(({ method }) => method === 'beginPath').length;
}

describe('New Year theme', () => {
  beforeEach(() => stubCanvas());
  afterEach(() => vi.restoreAllMocks());

  it.each([
    ['dark', { isDark: true }, false],
    ['light', { isDark: false }, false],
    ['an empty day', { entryCount: 0, goalPercent: 0 }, false],
    ['a day that is not loaded', { entryCount: null }, false],
    ['more entries than the tree holds', { entryCount: 60, goalPercent: 250 }, false],
    ['after the New Year', { today: new Date(2027, 0, 3) }, false],
    ['reduced motion', {}, true],
  ])('draws: %s', (_name, change, isStill) => {
    const scene = createScene(change, isStill);
    run(scene, 1);
    const { back, middle } = drawAll(scene);
    expect(back.length).toBeGreaterThan(0);
    expect(middle.length).toBeGreaterThan(0);
  });

  it.each([
    [0, 0],
    [2, 2],
    [24, 24],
    [60, 24],
  ])('%i entries hang %i balls', (entryCount, expected) => {
    // Every ball is one picture more than on a bare tree.
    const countPictures = (scene: HolidayScene): number =>
      drawAll(scene).back.filter(({ method }) => method === 'drawImage').length;
    expect(countPictures(createScene({ entryCount })) - countPictures(createScene({ entryCount: 0 }))).toBe(expected);
  });

  it('launches a rocket from a tap on the background only', () => {
    const scene = createScene();
    const tapAndDraw = (x: number, y: number): number => {
      scene.tap({ x, y });
      scene.step(0.03);
      return countShapes(drawAll(scene).front);
    };
    // The cat, then the tree.
    expect(tapAndDraw(180, 40)).toBe(0);
    expect(tapAndDraw(133, 700)).toBe(0);
    expect(tapAndDraw(300, 400)).toBeGreaterThan(0);
  });

  it('fires a volley when a new entry reaches the daily norm', () => {
    const scene = createScene({ goalPercent: 95 });
    scene.setFacts({ ...facts, entryCount: 3, goalPercent: 104 });
    scene.step(0.03);
    expect(countShapes(drawAll(scene).front)).toBeGreaterThan(0);
  });

  it('hides the cat when the date row has no room for it', () => {
    const narrow = { ...layout.anchors[HolidayAnchor.DateRowEnd], x: 130 };
    const scene = createScene();
    const areasBefore = scene.takenAreas.length;
    scene.setLayout({ ...layout, anchors: { ...layout.anchors, [HolidayAnchor.DateRowEnd]: narrow } });
    expect(scene.takenAreas).toHaveLength(areasBefore - 1);
  });
});

describe('placeLamps', () => {
  const countOnSide = (height: number): number =>
    placeLamps({ ...card, height }, []).filter(({ x }) => x === card.x).length;

  it('keeps the step between the lamps, so an open card has more of them', () => {
    expect(countOnSide(42)).toBe(3);
    expect(countOnSide(420)).toBe(32);
  });

  it('leaves out the place where the cat sits and nothing else', () => {
    const cat = { x: 120, y: 11, width: 108, height: 38 };
    const tree = { x: 30, y: -20, width: 200, height: 400 };
    const all = placeLamps(card, []);
    const isUnderCat = ({ x, y }: { x: number; y: number }): boolean => y === card.y && x >= 120 && x <= 228;
    expect(placeLamps(card, [cat, tree])).toEqual(all.filter((lamp) => !isUnderCat(lamp)));
    expect(all.some(isUnderCat)).toBe(true);
  });
});
