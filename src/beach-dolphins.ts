import { c, ellipse, shade, mod } from "./graphics";
import { W } from "./config";
const body = new Path2D();
body.moveTo(-21, 1);
body.bezierCurveTo(-11, -10, 9, -10, 18, -3);
body.lineTo(29, 0);
body.lineTo(18, 3);
body.bezierCurveTo(7, 8, -7, 7, -21, 1);
body.closePath();
const fins = new Path2D();
fins.moveTo(-3, -5);
fins.lineTo(1, -16);
fins.lineTo(8, -5);
fins.closePath();
fins.moveTo(2, 4);
fins.lineTo(-4, 13);
fins.lineTo(11, 5);
fins.closePath();
fins.moveTo(-19, 1);
fins.lineTo(-32, -5);
fins.lineTo(-28, 2);
fins.lineTo(-33, 8);
fins.lineTo(-18, 4);
fins.closePath();
function splash(x: number, y: number, age: number, dark: number) {
  if (age < 0 || age > 1 || x < -50 || x > W + 50) return;
  c.save();
  c.globalAlpha = (1 - age) * 0.65;
  c.strokeStyle = shade("#e3f5ef", "#9cb8cf", dark);
  c.lineWidth = 1;
  c.beginPath();
  c.ellipse(x, y, 5 + age * 30, 1 + age * 5, 0, 0, Math.PI * 2);
  c.stroke();
  const drops = new Path2D();
  for (let i = 0; i < 6; i++) {
    const dx = (i - 2.5) * age * 13,
      dy = -Math.sin(age * Math.PI) * (13 + (i % 3) * 4);
    drops.moveTo(x + dx, y + dy);
    drops.lineTo(x + dx - 1, y + dy - 3);
  }
  c.stroke(drops);
  c.restore();
}
export function beachDolphins(dark: number, time: number, travel: number) {
  for (let i = 0; i < 2; i++) {
    const age = mod(time + i * 6.5, 13),
      duration = 1.65,
      direction = i ? -1 : 1;
    const start = mod(245 + i * 580 - travel * 0.1, W + 1100) - 60,
      water = 294 + i * 25;
    if (age < duration) {
      const u = age / duration,
        height = 44 + i * 15,
        x = start + direction * u * 115,
        y = water - 4 * height * u * (1 - u);
      if (x > -50 && x < W + 50) {
        c.save();
        c.translate(x, y);
        c.scale(direction * 0.8, 0.8);
        c.rotate(Math.atan2(-4 * height * (1 - 2 * u), 115) * 0.7);
        c.fillStyle = shade("#587f91", "#536c8a", dark);
        c.fill(fins);
        c.fillStyle = shade("#83a9b4", "#718ba7", dark);
        c.fill(body);
        ellipse(5, 3, 10, 2, shade("#bdd2cd", "#9fadc2", dark));
        ellipse(17, -2, 1, 1, "#283e53");
        c.restore();
      }
      if (age < 0.25) splash(start, water, age / 0.25, dark);
    }
    splash(start + direction * 115, water, (age - duration) / 0.7, dark);
  }
}
