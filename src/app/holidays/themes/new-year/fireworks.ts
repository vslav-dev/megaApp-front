import { withAlpha } from '@app/holidays/core/canvas/color';
import { easeOut, FULL_TURN, lerp, Particles, randomBetween, randomItem } from '@app/holidays/core/canvas/motion';
import { Brush, drawGlow, fillCircle } from '@app/holidays/core/canvas/paint';
import { DecorationFactory, Point, StageEventType, StageLayer } from '@app/holidays/core/theme';
import { newYearPalette } from './palette';

const ROCKET_SPEED = 1.35;
const ROCKET_TAIL = 46;
const SPARKS = 64;
const VOLLEY = 6;
const VOLLEY_GAP = 0.35;

// How fast a spark flies away: the speeds draw the figure of the burst.
type Burst = (index: number, angle: number) => number;
const BURSTS: readonly [Burst, ...Burst[]] = [
  // A ball.
  () => randomBetween(50, 165),
  // Two rings.
  (index) => (index % 2 ? 150 : 82),
  // A star.
  (_index, angle) => 105 + 48 * Math.sin(angle * 5),
];

interface Rocket {
  startX: number;
  target: Point;
  color: string;
  // 0 = on the ground, 1 = bursts. Below 0 it waits for its turn.
  flight: number;
}

// A tap on the background launches a rocket there; reaching the daily norm launches a volley.
export const createFireworks: DecorationFactory = (stage) => {
  const sparks = new Particles<{ color: string }>();
  const flashes = new Particles<{ color: string }>();
  let rockets: Rocket[] = [];

  const launch = (target: Point, delay = 0): void => {
    const { lights } = newYearPalette(stage.facts.isDark);
    rockets.push({ startX: target.x + randomBetween(-26, 26), target, color: randomItem(lights), flight: -delay });
  };

  const burst = ({ target: { x, y }, color }: Rocket): void => {
    const getSpeed = randomItem(BURSTS);
    for (let index = 0; index < SPARKS; index++) {
      const angle = (index / SPARKS) * FULL_TURN;
      const speed = getSpeed(index, angle);
      sparks.add({
        x,
        y,
        velocityX: Math.cos(angle) * speed,
        velocityY: Math.sin(angle) * speed,
        gravity: 62,
        drag: 1.5,
        lifeSeconds: randomBetween(1, 1.9),
        color,
      });
    }
    flashes.add({ x, y, velocityX: 0, velocityY: 0, lifeSeconds: 0.35, color });
  };

  return {
    layer: StageLayer.Front,
    isMotionOnly: true,

    onEvent(event) {
      if (event.type === StageEventType.BackgroundTapped) launch(event.point);
      if (event.type === StageEventType.GoalReached) {
        const { width, height } = stage.size;
        for (let index = 0; index < VOLLEY; index++) {
          const target = { x: width * randomBetween(0.15, 0.85), y: height * randomBetween(0.17, 0.55) };
          launch(target, index * VOLLEY_GAP);
        }
      }
    },

    step(seconds) {
      sparks.step(seconds);
      flashes.step(seconds);
      for (const rocket of rockets) rocket.flight += seconds * ROCKET_SPEED;
      rockets.filter(({ flight }) => flight >= 1).forEach(burst);
      rockets = rockets.filter(({ flight }) => flight < 1);
    },

    draw(brush) {
      const { isDark } = stage.facts;
      for (const rocket of rockets) {
        if (rocket.flight > 0) drawRocket(brush, rocket, stage.size.height, isDark);
      }
      flashes.forEach(({ x, y, color }, age) => {
        if (isDark) drawGlow(brush, x, y, 90, color, 1 - age);
        else drawGlow(brush, x, y, 55, color, (1 - age) / 2);
      });
      sparks.forEach((spark, age) => {
        if (isDark) drawNightSpark(brush, spark, age);
        else drawDaySpark(brush, spark, age);
      });
    },
  };
};

function drawRocket(brush: Brush, { startX, target, color, flight }: Rocket, groundY: number, isDark: boolean): void {
  const progress = easeOut(flight);
  const x = lerp(startX, target.x, progress);
  const y = lerp(groundY, target.y, progress);
  const tail = brush.createLinearGradient(0, y, 0, y + ROCKET_TAIL);
  tail.addColorStop(0, color);
  tail.addColorStop(1, withAlpha(color, 0));
  drawLine(brush, { x, y }, { x, y: y + ROCKET_TAIL }, tail, 2.2);
  fillCircle(brush, x, y, 2, isDark ? '#ffffff' : color);
}

interface Spark extends Point {
  velocityX: number;
  velocityY: number;
  color: string;
}

// At night a spark glows and leaves a short trace.
function drawNightSpark(brush: Brush, { x, y, velocityX, velocityY, color }: Spark, age: number): void {
  const brightness = 1 - age;
  drawGlow(brush, x, y, 6.5, color, brightness * 0.8);
  brush.globalAlpha = brightness;
  drawLine(brush, { x, y }, { x: x - velocityX * 0.035, y: y - velocityY * 0.035 }, color, 2);
  brush.globalAlpha = 1;
}

// Light cannot be seen in the daytime: a spark is a grain of colored powder in a growing cloud.
function drawDaySpark(brush: Brush, { x, y, color }: Spark, age: number): void {
  brush.globalAlpha = (1 - age) * 0.22;
  fillCircle(brush, x, y, 3 + age * 8, color);
  brush.globalAlpha = 1 - age;
  fillCircle(brush, x, y, 1.8, color);
  brush.globalAlpha = 1;
}

function drawLine(brush: Brush, from: Point, to: Point, stroke: string | CanvasGradient, width: number): void {
  brush.strokeStyle = stroke;
  brush.lineWidth = width;
  brush.lineCap = 'round';
  brush.beginPath();
  brush.moveTo(from.x, from.y);
  brush.lineTo(to.x, to.y);
  brush.stroke();
}
