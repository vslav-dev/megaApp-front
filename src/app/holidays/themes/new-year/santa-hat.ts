import { Brush, fillCircle, fillRoundRect, verticalGradient } from '@app/holidays/core/canvas/paint';

// The origin is the middle of the fur edge; the hat is 40 wide. lean moves the tip.
export function drawSantaHat(brush: Brush, lean: number, isDark: boolean): void {
  const tipX = 23 + lean * 14;
  const tipY = -13 + Math.abs(lean) * 5;

  const cloth = brush.createLinearGradient(-18, -30, 18, 0);
  cloth.addColorStop(0, '#ef5358');
  cloth.addColorStop(0.55, '#d2313a');
  cloth.addColorStop(1, '#97182a');
  brush.fillStyle = cloth;
  brush.beginPath();
  brush.moveTo(-17, -2);
  brush.bezierCurveTo(-15, -20, -4, -34, 8, -30);
  brush.bezierCurveTo(17, -27, 21, -21, tipX, tipY);
  brush.bezierCurveTo(17, -17, 14, -18, 12, -17);
  brush.bezierCurveTo(16, -11, 17, -6, 17, -2);
  brush.closePath();
  brush.fill();

  // The fold.
  brush.strokeStyle = 'rgba(90, 5, 20, 0.35)';
  brush.lineWidth = 1.3;
  brush.beginPath();
  brush.moveTo(12, -17);
  brush.quadraticCurveTo(4, -22, 0, -19);
  brush.stroke();

  // White fur needs an outline on a light background.
  const fur = verticalGradient(brush, -5, 7, '#ffffff', '#d5deea');
  const outlineFur = (): void => {
    if (isDark) return;
    brush.strokeStyle = '#b9c9dc';
    brush.lineWidth = 0.8;
    brush.stroke();
  };
  fillRoundRect(brush, { x: -20, y: -5, width: 40, height: 11 }, 5.5, fur);
  outlineFur();
  fillCircle(brush, tipX, tipY + 2, 5.4, fur);
  outlineFur();
  fillCircle(brush, tipX - 1.5, tipY + 0.4, 2.2, '#ffffff');
}
