import { mixColors } from '@app/holidays/core/canvas/color';
import {
  cycleItem,
  easeOut,
  lerp,
  Particles,
  randomBetween,
  seededRandom,
  Spring,
} from '@app/holidays/core/canvas/motion';
import {
  Brush,
  createSprite,
  drawAt,
  drawGlow,
  drawSprite,
  fillCircle,
  fillEllipse,
  fillStar,
  Sprite,
  verticalGradient,
} from '@app/holidays/core/canvas/paint';
import { DecorationFactory, Point, Size, Stage, StageEventType, StageLayer } from '@app/holidays/core/theme';
import { clamp } from '@app/shared/utils';
import { drawFir, firHalfWidth } from './fir';
import { NewYearPalette, newYearPalette } from './palette';
import { BallLook, BallPattern, drawTreeBall } from './tree-ball';

const TREE_HEIGHT = 226;
const TREE_SPRITE = { width: 260, height: 260, trunkX: 130, groundY: 250, pixelsPerUnit: 3 };
// From the bottom of the screen: the row of the round buttons lies below.
const GROUND_HEIGHT = 88;
// From the left, a share of the width: the column of the round buttons is on the right.
const TREE_X_SHARE = 0.34;
const STAR_Y = -TREE_HEIGHT - 2;
const FLIGHT_SPEED = 1.7;
const FLIGHT_GAP = 0.2;

const BALL_COLORS = ['#d8383f', '#e9b44c', '#4b83d8', '#f28a2e', '#e8799a'] as const;
const BALL_PATTERNS = [BallPattern.Dots, BallPattern.Zigzag, BallPattern.Snowflake, BallPattern.Stripes] as const;
// The rows of balls and lamps, from the lowest branch up; at = a share of the tree's height.
const BALL_ROWS = [
  { at: 0.1, count: 6 },
  { at: 0.215, count: 5 },
  { at: 0.33, count: 5 },
  { at: 0.45, count: 4 },
  { at: 0.57, count: 3 },
  { at: 0.69, count: 1 },
];
const LAMP_ROWS = [
  { at: 0.12, count: 8 },
  { at: 0.24, count: 7 },
  { at: 0.36, count: 6 },
  { at: 0.48, count: 5 },
  { at: 0.6, count: 4 },
  { at: 0.72, count: 3 },
];

interface Ball extends Point {
  radius: number;
  look: BallLook;
  // 0 = at the start of its flight, 1 = hangs on the branch. Below 0 it waits for its turn.
  flight: number;
  angle: number;
  angleVelocity: number;
}

// How bright a lamp is at a moment, 0-1. A tap on the tree switches to the next one.
type LightMode = (lamp: Point, index: number, time: number) => number;
const LIGHT_MODES: readonly [LightMode, ...LightMode[]] = [
  (_lamp, index, time) => 0.2 + 0.8 * Math.max(0, Math.sin(time * 1.9 + index * 2.39)),
  (_lamp, index, time) => (Math.floor(time * 1.8) % 3 === index % 3 ? 1 : 0.15),
  ({ y }, _index, time) => 0.2 + 0.8 * Math.max(0, Math.sin(time * 3 - y * 0.05)),
  () => 0.85,
];

// Stands behind the list, in the empty room under it. Every diary entry of the day is a ball.
export const createTree: DecorationFactory = (stage) => {
  const balls = placeBalls();
  const lamps = placeLamps();
  const sway = new Spring(60, 2.4);
  const snowBits = new Particles<{ radius: number }>();
  const sprites = new Map<boolean, Sprite>();
  let hungCount = countBalls(stage);
  let modeIndex = 0;
  let time = 0;

  const getSprite = (isDark: boolean): Sprite => {
    const sprite = sprites.get(isDark) ?? createTreeSprite(isDark);
    sprites.set(isDark, sprite);
    return sprite;
  };

  return {
    layer: StageLayer.Back,

    takenArea() {
      const { x, y } = findTreePlace(stage.size);
      const halfWidth = firHalfWidth(TREE_HEIGHT, 0);
      const top = TREE_HEIGHT + 14;
      return { x: x - halfWidth, y: y - top, width: halfWidth * 2, height: top };
    },

    step(seconds) {
      time += seconds;
      sway.step(seconds);
      snowBits.step(seconds);
      for (const ball of balls) {
        if (ball.flight < 1) {
          ball.flight = Math.min(1, ball.flight + seconds * FLIGHT_SPEED);
          if (ball.flight === 1) {
            ball.angleVelocity = 5;
            sway.push(0.25);
          }
        }
        ball.angleVelocity += (-ball.angle * 70 - ball.angleVelocity * 1.6) * seconds;
        ball.angle = clamp(ball.angle + ball.angleVelocity * seconds, -0.8, 0.8);
      }
    },

    onEvent({ type }) {
      const previousCount = hungCount;
      hungCount = countBalls(stage);
      const isFlying = type === StageEventType.EntriesAdded;
      balls.slice(previousCount, hungCount).forEach((ball, index) => {
        ball.flight = isFlying ? -index * FLIGHT_GAP : 1;
      });
    },

    onTap(point) {
      const place = findTreePlace(stage.size);
      const aboveGround = place.y - point.y;
      const isOnTree =
        aboveGround > 0 &&
        aboveGround < TREE_HEIGHT + 20 &&
        Math.abs(point.x - place.x) < firHalfWidth(TREE_HEIGHT, aboveGround) + 8;
      if (!isOnTree) return false;

      modeIndex++;
      sway.push(0.5);
      for (let index = 0; index < 16; index++) snowBits.add(createSnowBit(point));
      return true;
    },

    draw(brush) {
      const { isDark, goalPercent } = stage.facts;
      const palette = newYearPalette(isDark);
      const place = findTreePlace(stage.size);
      const goalShare = Math.min(1, goalPercent / 100);

      if (isDark) drawGlow(brush, place.x, place.y - 95, 190, '#f0b45a', 0.13 + goalShare * 0.12);
      drawGround(brush, stage.size, isDark);
      const shade = isDark ? 'rgba(5, 14, 26, 0.45)' : 'rgba(90, 125, 170, 0.25)';
      fillEllipse(brush, place.x + 14, place.y + 1, 84, 9, shade);

      drawAt(brush, place, sway.position * 0.05, 1, () => {
        drawSprite(brush, getSprite(isDark), -TREE_SPRITE.trunkX, -TREE_SPRITE.groundY);
        const lightMode = cycleItem(LIGHT_MODES, modeIndex);
        lamps.forEach((lamp, index) => {
          drawTreeLamp(brush, lamp, cycleItem(palette.lights, index), lightMode(lamp, index, time), palette);
        });
        for (const ball of balls.slice(0, hungCount)) drawBall(brush, ball);
        drawTopStar(brush, 0.35 + 0.65 * goalShare, time, isDark);
        drawSnowdrift(brush, isDark ? '#8fabcb' : '#f5faff');
      });

      snowBits.forEach(({ x, y, radius }, age) => {
        brush.globalAlpha = 1 - age;
        fillCircle(brush, x, y, radius, isDark ? '#ffffff' : '#9dbde0');
      });
    },
  };
};

function findTreePlace({ width, height }: Size): Point {
  return { x: width * TREE_X_SHARE, y: height - GROUND_HEIGHT };
}

const MAX_BALLS = BALL_ROWS.reduce((total, { count }) => total + count, 0);

function countBalls(stage: Stage): number {
  return Math.min(MAX_BALLS, stage.facts.entryCount ?? 0);
}

// The balls are hung in a random order, so that the first few are already spread over the tree.
function placeBalls(): Ball[] {
  const random = seededRandom(21);
  return BALL_ROWS.flatMap(({ at, count }) =>
    Array.from({ length: count }, (_, index) => {
      const side = count > 1 ? ((index / (count - 1)) * 2 - 1) * 0.8 + random(-0.05, 0.05) : 0.1;
      const aboveGround = TREE_HEIGHT * at;
      return {
        x: side * firHalfWidth(TREE_HEIGHT, aboveGround),
        y: -aboveGround + random(-3, 3) + (1 - Math.abs(side)) * 5,
        radius: 9.6 - at * 5.2,
        order: random(0, 1),
      };
    }),
  )
    .sort((a, b) => a.order - b.order)
    .map(({ x, y, radius }, index) => ({
      x,
      y,
      radius,
      look: { color: cycleItem(BALL_COLORS, index), pattern: cycleItem(BALL_PATTERNS, index) },
      flight: 1,
      angle: 0,
      angleVelocity: 0,
    }));
}

// Each row hangs like a thread between the two ends of a branch.
function placeLamps(): Point[] {
  return LAMP_ROWS.flatMap(({ at, count }) => {
    const aboveGround = TREE_HEIGHT * at;
    const halfWidth = firHalfWidth(TREE_HEIGHT, aboveGround) * 0.93;
    return Array.from({ length: count }, (_, index) => {
      const side = (index / (count - 1)) * 2 - 1;
      return { x: side * halfWidth, y: -aboveGround + 9 * (1 - side ** 2) + side * 5 };
    });
  });
}

function createTreeSprite(isDark: boolean): Sprite {
  return createSprite(TREE_SPRITE, TREE_SPRITE.pixelsPerUnit, (brush) => {
    brush.translate(TREE_SPRITE.trunkX, TREE_SPRITE.groundY);
    drawFir(brush, TREE_HEIGHT, isDark);
  });
}

function createSnowBit({ x, y }: Point): Parameters<Particles<{ radius: number }>['add']>[0] {
  return {
    x: x + randomBetween(-26, 26),
    y: y + randomBetween(-10, 10),
    velocityX: randomBetween(-12, 12),
    velocityY: randomBetween(0, 30),
    gravity: 70,
    drag: 0.8,
    lifeSeconds: randomBetween(1, 2),
    radius: randomBetween(1, 2.4),
  };
}

// A low snowy hill along the bottom of the screen.
function drawGround(brush: Brush, { width, height }: Size, isDark: boolean): void {
  const base = height - GROUND_HEIGHT - 4;
  const [top, bottom, edge] = isDark ? ['#3b5372', '#1c2b3e', '#6d8bb0'] : ['#ffffff', '#dbe7f4', '#aac3df'];
  const amplitude = 7;
  brush.beginPath();
  brush.moveTo(-5, height + 5);
  for (let x = -5; x <= width + 13; x += 8) {
    brush.lineTo(x, base + Math.sin(x * 0.011 + 2.2) * amplitude + Math.sin(x * 0.027 + 4.4) * amplitude * 0.3);
  }
  brush.lineTo(width + 13, height + 5);
  brush.closePath();
  brush.fillStyle = verticalGradient(brush, base - amplitude, height, top, bottom);
  brush.fill();
  brush.strokeStyle = edge;
  brush.lineWidth = 1.2;
  brush.stroke();
}

function drawTreeLamp(brush: Brush, { x, y }: Point, color: string, brightness: number, palette: NewYearPalette): void {
  if (brightness > 0.3) drawGlow(brush, x, y, 10, color, brightness * palette.glow);
  fillCircle(brush, x, y, 1.9, mixColors('#5a6a62', mixColors(color, '#ffffff', 0.5), brightness));
}

// A flying ball comes in an arc from the side of the "add" button.
function drawBall(brush: Brush, ball: Ball): void {
  if (ball.flight <= 0) return;
  const progress = easeOut(ball.flight);
  const position = {
    x: lerp(220, ball.x, progress),
    y: lerp(-110, ball.y, progress) - Math.sin(progress * Math.PI) * 120,
  };
  drawTreeBall(brush, position, ball.radius, ball.look, ball.angle);
}

function drawTopStar(brush: Brush, brightness: number, time: number, isDark: boolean): void {
  const pulse = 0.8 + 0.2 * Math.sin(time * 2.4);
  drawGlow(brush, 0, STAR_Y, 34, '#ffd15c', (brightness - 0.1) * pulse * (isDark ? 1 : 0.8));
  drawAt(brush, { x: 0, y: STAR_Y }, Math.sin(time) * 0.05, 1, () => {
    fillStar(brush, 12.5, 5.6, isDark ? '#d9962b' : '#cf8718');
    fillStar(brush, 10.4, 4.4, mixColors('#c9a765', '#ffe28a', brightness));
  });
}

function drawSnowdrift(brush: Brush, color: string): void {
  brush.fillStyle = color;
  brush.beginPath();
  brush.moveTo(-42, 4);
  brush.quadraticCurveTo(-24, -9, 2, -5);
  brush.quadraticCurveTo(26, -9, 46, 5);
  brush.closePath();
  brush.fill();
}
