import { mixColors } from '@app/holidays/core/canvas/color';
import { FULL_TURN } from '@app/holidays/core/canvas/motion';
import {
  Brush,
  createSprite,
  drawAt,
  drawSprite,
  fillCircle,
  fillEllipse,
  fillRoundRect,
  Sprite,
} from '@app/holidays/core/canvas/paint';
import { Point } from '@app/holidays/core/theme';

export const BallPattern = {
  Dots: 'dots',
  Zigzag: 'zigzag',
  Snowflake: 'snowflake',
  Stripes: 'stripes',
} as const;

export type BallPattern = (typeof BallPattern)[keyof typeof BallPattern];

export interface BallLook {
  color: string;
  pattern: BallPattern;
}

// All balls are drawn once at this size and scaled down when hung.
const RADIUS = 11;
const PADDING = 4;
const CAP_HEIGHT = 11;
const SPRITE_PIXELS_PER_UNIT = 3;
const PAINT = 'rgba(255, 250, 235, 0.85)';

const sprites = new Map<string, Sprite>();

// The ball hangs from the point.
export function drawTreeBall(brush: Brush, point: Point, radius: number, look: BallLook, angle: number): void {
  const key = `${look.color} ${look.pattern}`;
  let sprite = sprites.get(key);
  if (!sprite) {
    sprite = createBallSprite(look);
    sprites.set(key, sprite);
  }
  const ball = sprite;
  drawAt(brush, point, angle, radius / RADIUS, () => drawSprite(brush, ball, -RADIUS - PADDING, -2));
}

function createBallSprite({ color, pattern }: BallLook): Sprite {
  const side = (RADIUS + PADDING) * 2;
  return createSprite({ width: side, height: side + CAP_HEIGHT - PADDING }, SPRITE_PIXELS_PER_UNIT, (brush) => {
    brush.translate(RADIUS + PADDING, RADIUS + CAP_HEIGHT);
    drawLoop(brush);

    const glass = brush.createRadialGradient(-RADIUS * 0.35, -RADIUS * 0.4, RADIUS * 0.08, 0, 0, RADIUS * 1.08);
    glass.addColorStop(0, mixColors(color, '#ffffff', 0.45));
    glass.addColorStop(0.2, mixColors(color, '#ffffff', 0.1));
    glass.addColorStop(0.6, color);
    glass.addColorStop(1, mixColors(color, '#120a20', 0.45));
    fillCircle(brush, 0, 0, RADIUS, glass);

    brush.save();
    brush.clip();
    drawPattern(brush, pattern);
    brush.restore();

    fillEllipse(brush, -RADIUS * 0.36, -RADIUS * 0.44, RADIUS * 0.24, RADIUS * 0.13, 'rgba(255, 255, 255, 0.85)', -0.7);
    drawCap(brush);
  });
}

function drawLoop(brush: Brush): void {
  brush.strokeStyle = '#d9b566';
  brush.lineWidth = 1.2;
  brush.beginPath();
  brush.arc(0, 4 - RADIUS - CAP_HEIGHT, 2.4, 0, FULL_TURN);
  brush.stroke();
}

function drawCap(brush: Brush): void {
  const width = 6;
  const gold = brush.createLinearGradient(-width / 2, 0, width / 2, 0);
  gold.addColorStop(0, '#9b7430');
  gold.addColorStop(0.35, '#ffe9ac');
  gold.addColorStop(1, '#a87d35');
  fillRoundRect(brush, { x: -width / 2, y: 6 - RADIUS - CAP_HEIGHT, width, height: 6 }, 1.5, gold);
}

function drawPattern(brush: Brush, pattern: BallPattern): void {
  brush.strokeStyle = PAINT;
  brush.lineWidth = RADIUS * 0.09;
  brush.lineCap = 'round';
  switch (pattern) {
    case BallPattern.Dots:
      drawDots(brush);
      break;
    case BallPattern.Zigzag:
      drawZigzag(brush);
      break;
    case BallPattern.Snowflake:
      drawSnowflake(brush);
      break;
    case BallPattern.Stripes:
      drawStripes(brush);
      break;
  }
}

function drawDots(brush: Brush): void {
  const step = RADIUS * 0.42;
  for (let row = -1; row <= 1; row++) {
    for (let column = -2; column <= 2; column++) {
      const shift = row === 0 ? 0 : step / 2;
      fillCircle(brush, column * step + shift, row * step + RADIUS * 0.1, RADIUS * 0.07, PAINT);
    }
  }
}

function drawZigzag(brush: Brush): void {
  brush.beginPath();
  for (let index = -4; index <= 4; index++) {
    brush.lineTo(index * RADIUS * 0.27, index % 2 ? RADIUS * 0.2 : -RADIUS * 0.1);
  }
  brush.stroke();
}

function drawSnowflake(brush: Brush): void {
  const arms = 6;
  for (let arm = 0; arm < arms; arm++) {
    drawAt(brush, { x: 0, y: RADIUS * 0.08 }, (arm * FULL_TURN) / arms, 1, () => {
      brush.beginPath();
      brush.moveTo(0, 0);
      brush.lineTo(0, -RADIUS * 0.56);
      brush.moveTo(-RADIUS * 0.16, -RADIUS * 0.5);
      brush.lineTo(0, -RADIUS * 0.34);
      brush.lineTo(RADIUS * 0.16, -RADIUS * 0.5);
      brush.stroke();
    });
  }
}

function drawStripes(brush: Brush): void {
  for (const y of [-RADIUS * 0.28, RADIUS * 0.28]) {
    brush.beginPath();
    brush.ellipse(0, y, RADIUS * 1.05, RADIUS * 0.3, 0, 0, Math.PI);
    brush.stroke();
  }
}
