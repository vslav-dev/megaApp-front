import { Particles, randomBetween } from '@app/holidays/core/canvas/motion';
import { Brush, drawAt, fillCircle, fillEllipse, verticalGradient } from '@app/holidays/core/canvas/paint';
import { DecorationFactory, HolidayAnchor, Point, Rect, Stage, StageLayer } from '@app/holidays/core/theme';
import { drawSantaHat } from './santa-hat';

const FUR = '#e98b3c';
const FUR_LIGHT = '#f4a355';
const FUR_FACE = '#f29c4b';
const FUR_DARK = '#c4682a';
const CREAM = '#fbe3c4';

// The cat's own size, tail and hat included; the origin is under its middle.
const CAT_BOX: Rect = { x: -56, y: -38, width: 108, height: 39 };
// Below this the cat would be too small to recognise.
const MIN_SCALE = 0.6;
const GAP_PADDING = 6;
const AWAKE_SECONDS = 3.5;

const SleepSign = {
  Letter: 'letter',
  Heart: 'heart',
} as const;

interface CatPlace extends Point {
  scale: number;
}

// Sleeps on the day card, between the weekday and the date. Wakes up for a while when stroked.
export const createCat: DecorationFactory = (stage) => {
  // The letters and the hearts live in the cat's own coordinates, so they follow it.
  const signs = new Particles<{ sign: (typeof SleepSign)[keyof typeof SleepSign] }>();
  let awakeSeconds = 0;
  let time = 0;

  const takenArea = (): Rect | null => {
    const place = findCatPlace(stage);
    return (
      place && {
        x: place.x + CAT_BOX.x * place.scale,
        y: place.y + CAT_BOX.y * place.scale,
        width: CAT_BOX.width * place.scale,
        height: CAT_BOX.height * place.scale,
      }
    );
  };

  return {
    layer: StageLayer.Middle,
    takenArea,

    step(seconds) {
      time += seconds;
      awakeSeconds = Math.max(0, awakeSeconds - seconds);
      signs.step(seconds);
      if (awakeSeconds === 0 && Math.random() < seconds * 0.5) {
        signs.add({ x: 46, y: -28, velocityX: 5, velocityY: -9, lifeSeconds: 2, sign: SleepSign.Letter });
      }
    },

    onTap(point) {
      const area = takenArea();
      if (!area || !isInside(point, area)) return false;

      awakeSeconds = AWAKE_SECONDS;
      for (let index = 0; index < 5; index++) {
        signs.add({
          x: randomBetween(12, 52),
          y: -26,
          velocityX: randomBetween(-14, 14),
          velocityY: randomBetween(-26, -12),
          lifeSeconds: randomBetween(1, 1.8),
          sign: SleepSign.Heart,
        });
      }
      return true;
    },

    draw(brush) {
      const place = findCatPlace(stage);
      if (!place) return;

      const { isDark } = stage.facts;
      drawAt(brush, place, 0, place.scale, () => {
        drawCat(brush, { time, isAwake: awakeSeconds > 0, isDark });
        signs.forEach(({ x, y, sign }, age) => {
          brush.globalAlpha = Math.sin(Math.PI * age);
          if (sign === SleepSign.Heart) drawHeart(brush, { x, y });
          else drawSleepLetter(brush, { x, y }, 8 + age * 4, isDark);
        });
      });
    },
  };
};

// In the free room of the date row, on the top edge of the day card. Null = there is no room.
function findCatPlace({ anchors }: Stage): CatPlace | null {
  const weekday = anchors[HolidayAnchor.DateRowStart];
  const date = anchors[HolidayAnchor.DateRowEnd];
  const left = weekday.x + weekday.width + GAP_PADDING;
  const right = date.x - GAP_PADDING;
  const scale = Math.min(1, (right - left) / CAT_BOX.width);
  if (scale < MIN_SCALE) return null;

  const boxMiddle = CAT_BOX.x + CAT_BOX.width / 2;
  return { x: (left + right) / 2 - boxMiddle * scale, y: anchors[HolidayAnchor.DayCard].y + 1, scale };
}

function isInside({ x, y }: Point, area: Rect): boolean {
  return x >= area.x && x <= area.x + area.width && y >= area.y && y <= area.y + area.height;
}

interface CatPose {
  time: number;
  isAwake: boolean;
  isDark: boolean;
}

function drawCat(brush: Brush, pose: CatPose): void {
  const breath = Math.sin(pose.time * 1.7) * 0.7;
  drawTail(brush, Math.sin(pose.time * (pose.isAwake ? 4 : 1.1)) * 5);
  drawBody(brush, breath);
  const head = { x: 33, y: -12 + (pose.isAwake ? -3 : breath * 0.4) };
  drawAt(brush, head, pose.isAwake ? -0.03 : 0.1, 1, () => drawHead(brush, pose));
}

function drawTail(brush: Brush, swing: number): void {
  brush.lineCap = 'round';
  brush.lineWidth = 7.5;
  brush.strokeStyle = FUR_DARK;
  brush.beginPath();
  brush.moveTo(-28, -5);
  brush.bezierCurveTo(-46, -1, -50, -4 - Math.abs(swing) * 0.4, -52, -13 - swing);
  brush.stroke();

  brush.lineWidth = 6;
  brush.strokeStyle = CREAM;
  brush.beginPath();
  brush.moveTo(-51.6, -11 - swing);
  brush.lineTo(-52, -13 - swing);
  brush.stroke();
}

function drawBody(brush: Brush, breath: number): void {
  brush.fillStyle = verticalGradient(brush, -26, 0, FUR_LIGHT, FUR);
  brush.beginPath();
  brush.moveTo(-34, 0);
  brush.bezierCurveTo(-41, -16 - breath, -24, -26 - breath * 1.6, -5, -23 - breath * 1.5);
  brush.bezierCurveTo(14, -22 - breath, 24, -12, 24, 0);
  brush.closePath();
  brush.fill();

  brush.strokeStyle = FUR_DARK;
  brush.lineWidth = 2.6;
  [-25, -16, -7, 2].forEach((x, index) => {
    brush.beginPath();
    brush.moveTo(x, -21 - breath * 1.4 + Math.abs(index - 1.6) * 1.6);
    brush.quadraticCurveTo(x - 2, -16, x - 1, -12);
    brush.stroke();
  });

  // The front paw.
  fillEllipse(brush, 14, -3, 12, 3.6, FUR_LIGHT);
  fillEllipse(brush, 24, -2.6, 4.5, 3, CREAM);
}

function drawHead(brush: Brush, { time, isAwake, isDark }: CatPose): void {
  const earTwitch = Math.sin(time * 9) > 0.93 ? 2 : 0;
  drawEar(brush, -9, -1, earTwitch);
  drawEar(brush, 8, 1, earTwitch);
  fillEllipse(brush, 0, 0, 14.5, 11.5, FUR_FACE);
  fillEllipse(brush, 0, 5, 7.5, 5, CREAM);

  for (const x of [-5.6, 5.6]) {
    if (isAwake) drawOpenEye(brush, x);
    else drawClosedEye(brush, x);
  }

  fillTriangle(brush, '#d9685c', { x: -1.7, y: 2.2 }, { x: 1.7, y: 2.2 }, { x: 0, y: 4 });
  drawWhiskers(brush, isDark ? 'rgba(255, 240, 220, 0.7)' : 'rgba(90, 50, 20, 0.6)');
  drawAt(brush, { x: -5, y: -10.5 }, -0.24, 0.47, () => drawSantaHat(brush, Math.sin(time * 1.7) * 0.1, isDark));
}

// side: -1 = left, 1 = right.
function drawEar(brush: Brush, x: number, side: number, twitch: number): void {
  fillTriangle(brush, FUR, { x: x - 5, y: -6 }, { x: x + side * (3 + twitch), y: -18 }, { x: x + 5, y: -7 });
  fillTriangle(
    brush,
    '#f7b6a0',
    { x: x - 2.4, y: -7.5 },
    { x: x + side * (2 + twitch), y: -14.5 },
    { x: x + 2.8, y: -8 },
  );
}

function drawOpenEye(brush: Brush, x: number): void {
  fillEllipse(brush, x, -1.4, 2.9, 3.3, '#d8f08a');
  fillEllipse(brush, x, -1.4, 1.1, 2.7, '#1b1208');
  fillCircle(brush, x + 0.8, -2.6, 0.7, '#ffffff');
}

function drawClosedEye(brush: Brush, x: number): void {
  brush.strokeStyle = '#5c3216';
  brush.lineWidth = 1.4;
  brush.beginPath();
  brush.arc(x, -2, 2.9, 0.2, Math.PI - 0.2);
  brush.stroke();
}

function drawWhiskers(brush: Brush, color: string): void {
  brush.lineWidth = 0.7;
  brush.strokeStyle = color;
  for (const side of [-1, 1]) {
    for (const drop of [0, 2.6]) {
      brush.beginPath();
      brush.moveTo(side * 8, 3 + drop);
      brush.lineTo(side * 18, 1.6 + drop * 1.6);
      brush.stroke();
    }
  }
}

function drawHeart(brush: Brush, center: Point): void {
  drawAt(brush, center, 0, 1, () => {
    brush.fillStyle = '#ef5a6f';
    brush.beginPath();
    brush.moveTo(0, 3);
    brush.bezierCurveTo(-7, -2, -3, -7, 0, -3);
    brush.bezierCurveTo(3, -7, 7, -2, 0, 3);
    brush.fill();
  });
}

function drawSleepLetter(brush: Brush, { x, y }: Point, size: number, isDark: boolean): void {
  brush.fillStyle = isDark ? '#94a3b8' : '#64748b';
  brush.font = `600 ${size}px system-ui`;
  brush.textAlign = 'center';
  brush.fillText('z', x, y);
}

function fillTriangle(brush: Brush, fill: string, a: Point, b: Point, c: Point): void {
  brush.fillStyle = fill;
  brush.beginPath();
  brush.moveTo(a.x, a.y);
  brush.lineTo(b.x, b.y);
  brush.lineTo(c.x, c.y);
  brush.fill();
}
