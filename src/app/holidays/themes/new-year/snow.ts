import { FULL_TURN, randomBetween } from '@app/holidays/core/canvas/motion';
import { fillCircle } from '@app/holidays/core/canvas/paint';
import { DecorationFactory, StageLayer } from '@app/holidays/core/theme';
import { newYearPalette } from './palette';

const PIXELS_PER_FLAKE = 2300;
const MAX_FLAKES = 200;
const EDGE = 5;

interface Flake {
  // In shares of the screen, so that a turned phone keeps the snow even.
  x: number;
  y: number;
  // 0.35 = far, small and slow; 1.1 = close, big and fast.
  closeness: number;
  phase: number;
}

// Falls behind the cards and lies on nothing.
export const createSnow: DecorationFactory = (stage) => {
  const flakes = Array.from({ length: MAX_FLAKES }, (): Flake => ({
    x: Math.random(),
    y: Math.random(),
    closeness: randomBetween(0.35, 1.1),
    phase: randomBetween(0, FULL_TURN),
  }));
  let time = 0;

  return {
    layer: StageLayer.Back,
    isMotionOnly: true,

    step(seconds) {
      time += seconds;
      const { width, height } = stage.size;
      for (const flake of flakes) {
        flake.x += (Math.sin(time * 0.8 + flake.phase) * 13 * flake.closeness * seconds) / width;
        flake.y += ((26 + 48 * flake.closeness) * seconds) / height;
        if (flake.y > 1) {
          flake.y = 0;
          flake.x = Math.random();
        }
      }
    },

    draw(brush) {
      const { width, height } = stage.size;
      const { snow, snowOpacity } = newYearPalette(stage.facts.isDark);
      const count = Math.min(MAX_FLAKES, Math.round((width * height) / PIXELS_PER_FLAKE));
      for (const { x, y, closeness } of flakes.slice(0, count)) {
        brush.globalAlpha = Math.min(1, snowOpacity + closeness * 0.5);
        fillCircle(brush, x * width, y * (height + EDGE * 2) - EDGE, 0.7 + closeness ** 2 * 2.3, snow);
      }
    },
  };
};
