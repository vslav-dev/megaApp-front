import { withAlpha } from '@app/holidays/core/canvas/color';
import { FULL_TURN } from '@app/holidays/core/canvas/motion';
import { Point, Rect, Size } from '@app/holidays/core/theme';

export type Brush = CanvasRenderingContext2D;
export type Fill = string | CanvasGradient;

export function fillCircle(brush: Brush, x: number, y: number, radius: number, fill: Fill): void {
  fillEllipse(brush, x, y, radius, radius, fill);
}

export function fillEllipse(
  brush: Brush,
  x: number,
  y: number,
  radiusX: number,
  radiusY: number,
  fill: Fill,
  rotation = 0,
): void {
  brush.beginPath();
  brush.ellipse(x, y, radiusX, radiusY, rotation, 0, FULL_TURN);
  brush.fillStyle = fill;
  brush.fill();
}

export function fillRoundRect(brush: Brush, { x, y, width, height }: Rect, radius: number, fill: Fill): void {
  brush.beginPath();
  brush.roundRect(x, y, width, height, radius);
  brush.fillStyle = fill;
  brush.fill();
}

export function fillStar(brush: Brush, radius: number, innerRadius: number, fill: Fill): void {
  const tips = 5;
  brush.beginPath();
  for (let index = 0; index < tips * 2; index++) {
    const angle = -Math.PI / 2 + (index * Math.PI) / tips;
    const distance = index % 2 ? innerRadius : radius;
    brush.lineTo(Math.cos(angle) * distance, Math.sin(angle) * distance);
  }
  brush.closePath();
  brush.fillStyle = fill;
  brush.fill();
}

export function verticalGradient(brush: Brush, top: number, bottom: number, from: string, to: string): CanvasGradient {
  const gradient = brush.createLinearGradient(0, top, 0, bottom);
  gradient.addColorStop(0, from);
  gradient.addColorStop(1, to);
  return gradient;
}

// Draws with the origin moved, turned and scaled, then puts everything back.
export function drawAt(brush: Brush, { x, y }: Point, rotation: number, scale: number, draw: () => void): void {
  brush.save();
  brush.translate(x, y);
  brush.rotate(rotation);
  brush.scale(scale, scale);
  draw();
  brush.restore();
}

// A picture drawn once and then only copied to the screen.
export interface Sprite extends Size {
  canvas: HTMLCanvasElement;
}

export function createSprite(size: Size, pixelsPerUnit: number, draw: (brush: Brush) => void): Sprite {
  const canvas = document.createElement('canvas');
  canvas.width = Math.ceil(size.width * pixelsPerUnit);
  canvas.height = Math.ceil(size.height * pixelsPerUnit);
  const brush = getBrush(canvas);
  brush.scale(pixelsPerUnit, pixelsPerUnit);
  draw(brush);
  return { canvas, ...size };
}

export function drawSprite(brush: Brush, sprite: Sprite, x: number, y: number): void {
  brush.drawImage(sprite.canvas, x, y, sprite.width, sprite.height);
}

export function getBrush(canvas: HTMLCanvasElement): Brush {
  const brush = canvas.getContext('2d');
  if (!brush) throw new Error('2D canvas is not available');
  return brush;
}

const GLOW_RADIUS = 32;
const GLOW_FADE = [
  { offset: 0, alpha: 1 },
  { offset: 0.25, alpha: 0.5 },
  { offset: 0.6, alpha: 0.13 },
  { offset: 1, alpha: 0 },
];
const glowSprites = new Map<string, Sprite>();

// A soft round light. The gradient of a color is built once: there are hundreds of lights in a frame.
export function drawGlow(brush: Brush, x: number, y: number, radius: number, color: string, opacity: number): void {
  if (opacity <= 0) return;
  let sprite = glowSprites.get(color);
  if (!sprite) {
    sprite = createGlowSprite(color);
    glowSprites.set(color, sprite);
  }
  const previousAlpha = brush.globalAlpha;
  brush.globalAlpha = previousAlpha * Math.min(1, opacity);
  brush.drawImage(sprite.canvas, x - radius, y - radius, radius * 2, radius * 2);
  brush.globalAlpha = previousAlpha;
}

function createGlowSprite(color: string): Sprite {
  const side = GLOW_RADIUS * 2;
  return createSprite({ width: side, height: side }, 1, (brush) => {
    const gradient = brush.createRadialGradient(GLOW_RADIUS, GLOW_RADIUS, 0, GLOW_RADIUS, GLOW_RADIUS, GLOW_RADIUS);
    for (const { offset, alpha } of GLOW_FADE) gradient.addColorStop(offset, withAlpha(color, alpha));
    brush.fillStyle = gradient;
    brush.fillRect(0, 0, side, side);
  });
}
