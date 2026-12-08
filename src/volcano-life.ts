import { c, line, ellipse, circle, shade, mod, tri } from "./graphics";
import { G, W } from "./config";

export function volcanoLife(dark: number, time: number, travel: number) {
  const x = mod(850 - time * 31 - travel * 0.12, W + 1700) - 100;
  c.save();
  c.translate(x, G - 7);
  c.scale(-1, 1);
  const body = shade("#49434b", "#514858", dark),
    spots = shade("#f4ad57", "#e8a068", dark),
    stride = Math.sin(time * 13) * 3;
  c.strokeStyle = body;
  c.lineWidth = 4;
  c.lineCap = "round";
  c.beginPath();
  c.moveTo(-7, 0);
  c.quadraticCurveTo(-20, -5, -29 + Math.sin(time * 4) * 2, 1);
  c.stroke();
  for (const side of [-1, 1]) {
    line(-5, 0, -10 + stride * side, side * 6, 2.5, body);
    line(5, 0, 8 - stride * side, side * 6, 2.5, body);
  }
  ellipse(0, 0, 11, 4, body);
  ellipse(12, -1, 6, 4, body);
  for (let i = 0; i < 4; i++) circle(-6 + i * 5, -1 + (i % 2) * 2, 1.4, spots);
  circle(15, -3, 1, spots);
  c.restore();
  if (dark < 0.35) return;
  for (let i = 0; i < 2; i++) {
    const direction = i % 2 ? -1 : 1;
    const bx =
        mod(200 + i * 1100 + time * (46 + i * 8) * direction, W + 1800) - 150,
      by = 141 + i * 42,
      flap = Math.sin(time * 6 + i) * 9;
    if (bx < -35 || bx > W + 35) continue;
    c.save();
    c.globalAlpha = dark * 0.85;
    c.translate(bx, by);
    c.scale(direction, 1);
    c.fillStyle = "#242336";
    c.beginPath();
    c.moveTo(0, 0);
    c.quadraticCurveTo(-4, -12 - flap, -19, -10 - flap);
    c.lineTo(-15, -2);
    c.lineTo(-10, -4);
    c.lineTo(-8, 1);
    c.lineTo(-3, 0);
    c.lineTo(0, 3);
    c.lineTo(4, 0);
    c.quadraticCurveTo(9, -9 - flap * 0.65, 4, -11 - flap * 0.65);
    c.quadraticCurveTo(0, -5, 0, 0);
    c.fill();
    ellipse(0, 1, 6, 3, "#242336");
    circle(6, -1, 3, "#242336");
    ellipse(9, 0, 3, 1.5, "#242336");
    tri(4, -2, 5, -7, 7, -3, "#242336");
    c.restore();
  }
}
