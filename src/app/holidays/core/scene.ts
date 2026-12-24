import {
  Decoration,
  HolidayTheme,
  MeasuredAnchor,
  Point,
  Rect,
  Size,
  Stage,
  StageEvent,
  StageEventType,
  StageFacts,
  StageLayer,
} from '@app/holidays/core/theme';

export interface SceneLayout {
  // The size of a fixed layer.
  size: Size;
  // In the coordinates of the middle layer.
  anchors: Readonly<Record<MeasuredAnchor, Rect>>;
}

const GOAL_PERCENT = 100;
const SETTLE_STEPS = 90;
const SETTLE_STEP_SECONDS = 1 / 30;

// Runs the decorations of one theme: gives them the facts, the time, the events and the taps.
// Knows nothing about the page: the stage component measures it and owns the canvases.
export class HolidayScene implements Stage {
  // Where the top left corner of the fixed layers is now, in the coordinates of the middle layer.
  public fixedOrigin: Point = { x: 0, y: 0 };
  public pointer: Point | null = null;

  // Empty while the decorations are being created: a factory may already look at the stage.
  private readonly decorations: readonly Decoration[] = [];

  public constructor(
    theme: HolidayTheme,
    private layout: SceneLayout,
    private currentFacts: StageFacts,
    // One still picture instead of motion.
    private readonly isStill: boolean,
  ) {
    const decorations = (theme.decorations ?? []).map((create) => create(this));
    this.decorations = isStill ? decorations.filter((decoration) => !decoration.isMotionOnly) : decorations;
    this.settle();
  }

  public get size(): Size {
    return this.layout.size;
  }

  public get anchors(): SceneLayout['anchors'] {
    return this.layout.anchors;
  }

  public get facts(): StageFacts {
    return this.currentFacts;
  }

  public get takenAreas(): Rect[] {
    return this.decorations.flatMap((decoration) => {
      const area = decoration.takenArea?.();
      if (!area) return [];
      const origin = this.originOf(decoration.layer);
      return [{ ...area, x: area.x + origin.x, y: area.y + origin.y }];
    });
  }

  public setLayout(layout: SceneLayout): void {
    this.layout = layout;
    this.settle();
  }

  public setFacts(facts: StageFacts): void {
    const previous = this.currentFacts;
    this.currentFacts = facts;
    for (const type of findEvents(previous, facts)) this.emit({ type });
    this.settle();
  }

  // The point is in the coordinates of the middle layer. The top decoration gets the tap first.
  public tap(point: Point): void {
    const topDown = [...this.decorations].reverse();
    if (topDown.some((decoration) => decoration.onTap?.(this.toLayer(point, decoration.layer)))) return;

    for (const decoration of this.decorations) {
      decoration.onEvent?.({ type: StageEventType.BackgroundTapped, point: this.toLayer(point, decoration.layer) });
    }
  }

  public step(seconds: number): void {
    for (const decoration of this.decorations) decoration.step?.(seconds);
  }

  public draw(layer: StageLayer, brush: CanvasRenderingContext2D): void {
    for (const decoration of this.decorations) {
      if (decoration.layer !== layer) continue;
      brush.save();
      decoration.draw(brush);
      brush.restore();
    }
  }

  // The still picture shows where the motion would come to rest.
  private settle(): void {
    if (!this.isStill) return;
    for (let index = 0; index < SETTLE_STEPS; index++) this.step(SETTLE_STEP_SECONDS);
  }

  private emit(event: StageEvent): void {
    for (const decoration of this.decorations) decoration.onEvent?.(event);
  }

  private toLayer(point: Point, layer: StageLayer): Point {
    const origin = this.originOf(layer);
    return { x: point.x - origin.x, y: point.y - origin.y };
  }

  private originOf(layer: StageLayer): Point {
    return layer === StageLayer.Middle ? { x: 0, y: 0 } : this.fixedOrigin;
  }
}

type FactsEventType = Exclude<StageEventType, typeof StageEventType.BackgroundTapped>;

function findEvents(previous: StageFacts, next: StageFacts): FactsEventType[] {
  if (previous.dayIso !== next.dayIso || previous.entryCount === null || next.entryCount === null) {
    const isSame = previous.dayIso === next.dayIso && previous.entryCount === next.entryCount;
    return isSame ? [] : [StageEventType.EntriesReplaced];
  }
  if (next.entryCount < previous.entryCount) return [StageEventType.EntriesRemoved];
  if (next.entryCount === previous.entryCount) return [];

  const isGoalReached = previous.goalPercent < GOAL_PERCENT && next.goalPercent >= GOAL_PERCENT;
  return isGoalReached ? [StageEventType.EntriesAdded, StageEventType.GoalReached] : [StageEventType.EntriesAdded];
}
