import { FULL_TURN, lerp } from '@app/holidays/core/canvas/motion';
import { drawGlow, fillCircle } from '@app/holidays/core/canvas/paint';
import { DecorationFactory, MeasuredAnchor, Point, Rect, StageLayer } from '@app/holidays/core/theme';

const LAMP_STEP = 13;
const CORNER = 3;
const WAVES = 3;
// How close to the card's top edge somebody's feet must be to sit on it.
const SEAT_TOLERANCE = 3;

const NIGHT = { light: '#ffc566', lamp: '#fff2cf', glow: 0.85 };
const DAY = { light: '#f0980f', lamp: '#e98a00', glow: 0.6 };

// A warm thread of small lights around a card, with slow waves running along it. The step between the lamps
// is constant, so a card that opens gets more of them.
export function createCardLights(card: MeasuredAnchor): DecorationFactory {
  return (stage) => {
    let time = 0;

    return {
      layer: StageLayer.Middle,

      step(seconds) {
        time += seconds;
      },

      draw(brush) {
        const colors = stage.facts.isDark ? NIGHT : DAY;
        const lamps = placeLamps(stage.anchors[card], stage.takenAreas);
        lamps.forEach(({ x, y }, index) => {
          const wave = Math.sin((index / lamps.length) * FULL_TURN * WAVES - time * 1.5) ** 2;
          const brightness = 0.42 + 0.4 * wave;
          drawGlow(brush, x, y, 7 + brightness * 5, colors.light, brightness * colors.glow);
          fillCircle(brush, x, y, 1.35 + brightness * 0.5, colors.lamp);
        });
      },
    };
  };
}

// Clockwise from the top left corner, without the part of the top edge where somebody sits.
export function placeLamps(card: Rect, takenAreas: readonly Rect[]): Point[] {
  const { x, y, width, height } = card;
  const right = x + width;
  const bottom = y + height;
  const seats = takenAreas.filter((area) => Math.abs(area.y + area.height - y) <= SEAT_TOLERANCE);
  const isFree = (lamp: Point): boolean => seats.every((seat) => lamp.x < seat.x || lamp.x > seat.x + seat.width);

  return [
    ...placeAlong({ x: x + CORNER, y }, { x: right - CORNER, y }).filter(isFree),
    ...placeAlong({ x: right, y: y + CORNER }, { x: right, y: bottom - CORNER }),
    ...placeAlong({ x: right - CORNER, y: bottom }, { x: x + CORNER, y: bottom }),
    ...placeAlong({ x, y: bottom - CORNER }, { x, y: y + CORNER }),
  ];
}

function placeAlong(from: Point, to: Point): Point[] {
  const count = Math.round(Math.hypot(to.x - from.x, to.y - from.y) / LAMP_STEP);
  return Array.from({ length: count }, (_, index) => {
    const share = (index + 0.5) / count;
    return { x: lerp(from.x, to.x, share), y: lerp(from.y, to.y, share) };
  });
}
