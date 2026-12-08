import { c, line, ellipse, circle, shade, mod } from "./graphics";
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
    const bx = mod(200 + i * 1100 + time * (46 + i * 8), W + 1800) - 150,
      by = 141 + i * 42 + Math.sin(time * 0.9 + i) * 8,
      flap = Math.sin(time * 6 + i) * 9;
    c.save();
    c.globalAlpha = dark * 0.85;
    c.translate(bx, by);
    c.fillStyle = "#242336";
    c.beginPath();
    c.moveTo(0, 1);
    c.quadraticCurveTo(-10, -14 - flap, -24, -5 - flap);
    c.lineTo(-17, 4);
    c.lineTo(-9, 1);
    c.lineTo(-4, 6);
    c.lineTo(0, 2);
    c.lineTo(4, 6);
    c.lineTo(9, 1);
    c.lineTo(17, 4);
    c.lineTo(24, -5 - flap);
    c.quadraticCurveTo(10, -14 - flap, 0, 1);
    c.fill();
    ellipse(0, 2, 3, 5, "#242336");
    circle(0, -3, 3, "#242336");
    c.restore();
  }
}
