import { c, line, ellipse, circle, tri, shade, mod } from "./graphics";
import { W, G } from "./config";
import { beachDolphins } from "./beach-dolphins";
const wings = new Path2D();
wings.moveTo(0, 0);
wings.quadraticCurveTo(-13, -17, -32, -8);
wings.quadraticCurveTo(-18, -8, -3, 3);
wings.lineTo(4, 2);
wings.quadraticCurveTo(16, -10, 28, -7);
wings.quadraticCurveTo(14, -16, 0, 0);
wings.closePath();
export function beachLife(dark: number, time: number, travel: number) {
  beachDolphins(dark, time, travel);
  const feathers = shade("#f9f4df", "#b4bed1", dark),
    wing = shade("#e1e5da", "#9eabc3", dark);
  for (let i = 0; i < 3; i++) {
    const direction = i % 2 ? -1 : 1,
      x =
        mod(
          170 + i * 730 + time * (38 + i * 8) * direction - travel * 0.025,
          W + 1400,
        ) - 120;
    if (x < -45 || x > W + 45) continue;
    c.save();
    c.translate(x, 135 + i * 37);
    c.scale(direction * 0.75, 0.75);
    c.save();
    c.scale(1, 0.4 + Math.sin(time * 3.2 + i) * 0.6);
    c.fillStyle = wing;
    c.fill(wings);
    c.restore();
    ellipse(0, 1, 10, 4, feathers);
    circle(10, -2, 4, feathers);
    tri(13, -2, 22, 0, 13, 1, "#d8ad67");
    circle(11, -3, 1, "#35445c");
    c.restore();
  }
  for (let i = 0; i < 2; i++) {
    const x =
      mod(400 + i * 970 - travel + time * (i ? -19 : 19), W + 1600) - 70;
    if (x < -25 || x > W + 25) continue;
    const stride = Math.sin(time * 15 + i) * 2,
      body = shade(i ? "#c77c60" : "#d89264", "#9b7889", dark);
    c.save();
    c.translate(x, G + 4);
    for (const side of [-1, 1]) {
      for (let leg = 0; leg < 3; leg++)
        line(
          side * 4,
          leg,
          side * (10 + leg * 2),
          4 + stride * (leg % 2 ? 1 : -1),
          1.3,
          body,
        );
      line(side * 5, -1, side * 12, -7 + stride, 2, body);
      ellipse(side * 13, -8 + stride, 3, 2.5, body);
    }
    ellipse(0, 0, 8, 5, body);
    line(-3, -2, -4, -6, 1.2, body);
    line(3, -2, 4, -6, 1.2, body);
    circle(-4, -6, 1, "#354158");
    circle(4, -6, 1, "#354158");
    c.restore();
  }
}
