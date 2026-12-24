import { withAlpha } from '@app/holidays/core/canvas/color';
import { FULL_TURN, seededRandom } from '@app/holidays/core/canvas/motion';
import { Brush, fillRoundRect, verticalGradient } from '@app/holidays/core/canvas/paint';

const TIERS = 6;
const SEED = 4;

const NIGHT = {
  dark: '#143f33',
  middle: '#1e5a46',
  light: '#2c7a5e',
  trunk: '#4c3425',
  snow: 'rgba(226, 238, 252, 0.85)',
};
const DAY = { dark: '#1c6146', middle: '#28805c', light: '#46a279', trunk: '#6d4a33', snow: '#ffffff' };

// Half of the tree's width at a distance above the ground.
export function firHalfWidth(treeHeight: number, aboveGround: number): number {
  const share = (aboveGround / treeHeight - 0.07) / 0.8;
  return treeHeight * 0.44 * Math.max(0.02, 1 - share) ** 0.86 + 3;
}

// A bare snowy fir. The origin is the middle of the trunk on the ground.
export function drawFir(brush: Brush, height: number, isDark: boolean): void {
  const colors = isDark ? NIGHT : DAY;
  const random = seededRandom(SEED);
  const trunk = { x: -height * 0.032, y: -height * 0.1, width: height * 0.064, height: height * 0.1 };
  fillRoundRect(brush, trunk, 1, colors.trunk);

  for (let index = 0; index < TIERS; index++) {
    const share = index / TIERS;
    const tier: Tier = {
      bottom: -height * (0.07 + share * 0.8),
      halfWidth: height * 0.44 * (1 - share) ** 0.86 + height * 0.03,
      height: height * (0.3 - share * 0.1),
      scallops: 7 - Math.floor(index * 0.7),
    };

    traceTier(brush, tier, height, random);
    const green = brush.createLinearGradient(-tier.halfWidth, 0, tier.halfWidth, 0);
    green.addColorStop(0, colors.light);
    green.addColorStop(0.4, colors.middle);
    green.addColorStop(1, colors.dark);
    brush.fillStyle = green;
    brush.fill();

    brush.save();
    brush.clip();
    drawNeedles(brush, tier, height, withAlpha(colors.light, 0.55), random);
    // The shade under the branches, on top of the next tier.
    const shadeTop = tier.bottom - height * 0.015;
    const shadeBottom = tier.bottom + height * 0.05;
    brush.fillStyle = verticalGradient(brush, shadeTop, shadeBottom, 'rgba(5, 25, 25, 0)', 'rgba(5, 25, 25, 0.35)');
    brush.fillRect(-tier.halfWidth, shadeTop, tier.halfWidth * 2, height * 0.07);
    brush.restore();

    drawSnowPatches(brush, tier, height, colors.snow, random);
  }
}

type Random = ReturnType<typeof seededRandom>;

interface Tier {
  bottom: number;
  halfWidth: number;
  height: number;
  scallops: number;
}

function traceTier(brush: Brush, tier: Tier, treeHeight: number, random: Random): void {
  const { bottom, halfWidth, scallops } = tier;
  const top = bottom - tier.height;
  const shoulder = bottom - tier.height * 0.35;
  // The lower edge sags in the middle.
  const sag = (x: number): number => 1 - Math.abs(x / halfWidth);

  brush.beginPath();
  brush.moveTo(0, top);
  brush.quadraticCurveTo(halfWidth * 0.3, shoulder, halfWidth, bottom);
  for (let index = scallops; index > -scallops; index--) {
    const from = (halfWidth * index) / scallops;
    const to = (halfWidth * (index - 1)) / scallops;
    const dip = bottom + treeHeight * 0.035 * random(0.7, 1.3) + sag(to) * treeHeight * 0.02;
    const end = bottom - treeHeight * 0.012 + sag(to) * treeHeight * 0.022;
    brush.quadraticCurveTo((from + to) / 2 + random(-1, 1), dip, to, end);
  }
  brush.quadraticCurveTo(-halfWidth * 0.3, shoulder, 0, top);
  brush.closePath();
}

function drawNeedles(brush: Brush, tier: Tier, treeHeight: number, color: string, random: Random): void {
  const length = treeHeight * 0.035;
  brush.strokeStyle = color;
  brush.lineWidth = treeHeight * 0.005 + 0.3;
  for (let index = 0; index < treeHeight * 0.22; index++) {
    const side = random(-1, 1);
    const depth = random(0, 1);
    const x = side * tier.halfWidth * (0.25 + depth * 0.75);
    const y = tier.bottom - tier.height * (1 - depth) * 0.9;
    brush.beginPath();
    brush.moveTo(x, y);
    brush.lineTo(x + side * length, y + length);
    brush.stroke();
  }
}

function drawSnowPatches(brush: Brush, tier: Tier, treeHeight: number, color: string, random: Random): void {
  brush.fillStyle = color;
  for (let index = 0; index < 3; index++) {
    const side = random(-0.86, 0.86);
    const y = tier.bottom - (1 - Math.abs(side)) * tier.height * 0.3;
    const radius = treeHeight * 0.028 * random(0.7, 1.5);
    brush.beginPath();
    brush.ellipse(side * tier.halfWidth, y, radius, treeHeight * 0.009, side * 0.55, 0, FULL_TURN);
    brush.fill();
  }
}
