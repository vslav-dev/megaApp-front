import { colorRamp } from '@app/holidays/core/canvas/color';
import { FULL_TURN, randomBetween } from '@app/holidays/core/canvas/motion';
import { Brush, drawGlow } from '@app/holidays/core/canvas/paint';
import { DecorationFactory, HolidayAnchor, Point, Rect, Stage, StageLayer } from '@app/holidays/core/theme';
import { clamp, itemAt } from '@app/shared/utils';

const THREAD_GAP = 5.45;
const NODES = 8;
// The buttons under the list stay clear.
const LEFT_INSET = 54;
const RIGHT_INSET = 6;
const FULL_LENGTH = 133;
const MIN_LENGTH_SHARE = 0.34;
const GOLD_SHARE = 0.22;

const GRAVITY = 700;
const SLOWDOWN = 0.975;
const LENGTH_PASSES = 3;
const FINGER_RADIUS = 26;

const SHADES = 16;
interface Metal {
  shades: string[];
  sparkle: string;
}
const NIGHT = {
  silver: { shades: colorRamp('#6f86a3', '#ffffff', SHADES), sparkle: '#e6f1ff' },
  gold: { shades: colorRamp('#a57c2c', '#ffe9a8', SHADES), sparkle: '#ffdf8a' },
};
const DAY = {
  silver: { shades: colorRamp('#7f97b6', '#dbe8f7', SHADES), sparkle: '#e6f1ff' },
  gold: { shades: colorRamp('#bb8420', '#ffd873', SHADES), sparkle: '#ffdf8a' },
};

// y starts at the bottom edge of the list.
interface Node extends Point {
  previousX: number;
  previousY: number;
}

interface Thread {
  segment: number;
  isGold: boolean;
  phase: number;
  nodes: Node[];
}

// Shiny threads hanging from the list. Each one is a small rope: it swings and a finger moves it aside.
export const createTinsel: DecorationFactory = (stage) => {
  let list = stage.anchors[HolidayAnchor.EntryList];
  let threads = hangThreads(list);
  let lengthShare = findLengthShare(stage);
  let time = 0;

  return {
    layer: StageLayer.Middle,

    step(seconds) {
      time += seconds;
      const nextList = stage.anchors[HolidayAnchor.EntryList];
      if (nextList.width !== list.width) threads = hangThreads(nextList);
      list = nextList;
      lengthShare += (findLengthShare(stage) - lengthShare) * Math.min(1, seconds * 4);

      const finger = stage.pointer && { x: stage.pointer.x, y: stage.pointer.y - (list.y + list.height) };
      for (const thread of threads) {
        swing(thread, time, seconds);
        if (finger) pushAside(thread, finger);
        keepLength(thread, thread.segment * lengthShare);
      }
    },

    draw(brush) {
      const { silver, gold } = stage.facts.isDark ? NIGHT : DAY;
      const { y, height } = stage.anchors[HolidayAnchor.EntryList];
      brush.translate(0, y + height);
      brush.lineCap = 'round';
      for (const thread of threads) drawThread(brush, thread, thread.isGold ? gold : silver, time);
    },
  };
};

function hangThreads({ x, width }: Rect): Thread[] {
  const count = Math.max(0, Math.floor((width - LEFT_INSET - RIGHT_INSET) / THREAD_GAP));
  return Array.from({ length: count }, (_, index) => {
    const segment = randomBetween(9, 19);
    const threadX = x + LEFT_INSET + index * THREAD_GAP + randomBetween(-1.5, 1.5);
    return {
      segment,
      isGold: Math.random() < GOLD_SHARE,
      phase: randomBetween(0, FULL_TURN),
      nodes: Array.from({ length: NODES }, (_node, nodeIndex) => {
        const y = nodeIndex * segment;
        return { x: threadX, y, previousX: threadX, previousY: y };
      }),
    };
  });
}

// Shorter when something stands close under the list.
function findLengthShare(stage: Stage): number {
  const { y, height } = stage.anchors[HolidayAnchor.EntryList];
  const listMiddle = y + height / 2;
  const roomBelow = stage.takenAreas
    .filter((area) => area.y > listMiddle)
    .map((area) => area.y - (y + height));
  return clamp(Math.min(FULL_LENGTH, ...roomBelow) / FULL_LENGTH, MIN_LENGTH_SHARE, 1);
}

// Verlet: the speed of a node is the way it made in the last step. The first node is pinned to the list.
function swing({ nodes }: Thread, time: number, seconds: number): void {
  nodes.forEach((node, index) => {
    if (index === 0) return;
    const speedX = (node.x - node.previousX) * SLOWDOWN;
    const speedY = (node.y - node.previousY) * SLOWDOWN;
    const wind = Math.sin(time * 0.9 + node.x * 0.008) * 0.0016 * index;
    node.previousX = node.x;
    node.previousY = node.y;
    node.x += speedX + wind;
    node.y += speedY + GRAVITY * seconds ** 2;
  });
}

function pushAside({ nodes }: Thread, finger: Point): void {
  for (const node of nodes.slice(1)) {
    const distance = Math.hypot(finger.x - node.x, finger.y - node.y);
    if (distance < FINGER_RADIUS) {
      node.x += ((node.x - finger.x) / (distance + 1)) * (FINGER_RADIUS - distance) * 0.35;
    }
  }
}

function keepLength({ nodes }: Thread, segment: number): void {
  for (let pass = 0; pass < LENGTH_PASSES; pass++) {
    for (let index = 1; index < nodes.length; index++) {
      const upper = itemAt(nodes, index - 1);
      const lower = itemAt(nodes, index);
      const deltaX = lower.x - upper.x;
      const deltaY = lower.y - upper.y;
      const distance = Math.hypot(deltaX, deltaY) || 1;
      const excess = (distance - segment) / distance;
      // The pinned node does not move, so the second one takes the whole correction.
      const lowerShare = index === 1 ? 1 : 0.5;
      lower.x -= deltaX * excess * lowerShare;
      lower.y -= deltaY * excess * lowerShare;
      upper.x += deltaX * excess * (1 - lowerShare);
      upper.y += deltaY * excess * (1 - lowerShare);
    }
  }
}

function drawThread(brush: Brush, { nodes, phase }: Thread, { shades, sparkle }: Metal, time: number): void {
  for (let index = 1; index < nodes.length; index++) {
    const upper = itemAt(nodes, index - 1);
    const lower = itemAt(nodes, index);
    const shine = 0.5 + 0.5 * Math.sin((lower.x - upper.x) * 0.9 + index * 1.3 + phase + time * 1.2);
    brush.beginPath();
    brush.moveTo(upper.x, upper.y);
    brush.lineTo(lower.x, lower.y);
    brush.lineWidth = 1.1 + shine * 0.9;
    brush.strokeStyle = itemAt(shades, Math.round(shine ** 3 * (SHADES - 1)));
    brush.stroke();
    if (shine > 0.985) drawGlow(brush, lower.x, lower.y, 7, sparkle, 0.9);
  }
}
