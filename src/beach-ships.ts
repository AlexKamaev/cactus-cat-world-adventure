import { c, rect, line, ellipse, shade, mod } from "./graphics";
import { parallax } from "./parallax";
import { W } from "./config";
function polygon(points: number[][]) {
  const p = new Path2D();
  points.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y)));
  p.closePath();
  return p;
}
const hull = polygon([
  [-52, -8],
  [-43, 7],
  [31, 7],
  [54, -8],
]);
const sail = polygon([
  [-2, -62],
  [-2, -12],
  [-38, -12],
]);
const jib = polygon([
  [4, -57],
  [31, -12],
  [4, -12],
]);
const cabin = polygon([
  [-19, -8],
  [-19, -30],
  [10, -30],
  [17, -8],
]);
export function beachShips(
  dark: number,
  phase: number,
  time: number,
  travel: number,
  motorShips = true,
) {
  const view = parallax.sample(300 + phase, travel);
  for (let i = 0; i < 3; i++) {
    if (!motorShips && i !== 1) continue;
    const direction = i % 2 ? -1 : 1,
      x = view.x(
        "beachShips",
        390 + i * 1050 + mod(time * (5 + i * 2) * direction, 3300),
      );
    if (x < -95 || x > W + 95) continue;
    c.save();
    c.translate(x, 249 + i * 9 + Math.sin(time * 0.7 + i) * 0.7);
    c.scale(direction * (i === 2 ? 1 : 0.72), i === 2 ? 0.85 : 0.65);
    c.save();
    c.globalAlpha = 0.24;
    ellipse(-5, 10, 65, 2, shade("#d4ede4", "#879ebc", dark));
    c.restore();
    c.fillStyle = shade(i === 1 ? "#947b73" : "#6d8290", "#4b526d", dark);
    c.fill(hull);
    if (i === 1) {
      line(0, -9, 0, -66, 2, shade("#7b7c79", "#626981", dark));
      c.fillStyle = shade("#eee5cc", "#a7adc2", dark);
      c.fill(sail);
      c.fill(jib);
    } else {
      c.fillStyle = shade("#dfd5bb", "#9199b1", dark);
      c.fill(cabin);
      rect(-14, -25, 9, 8, shade("#718f9c", "#d0bd8d", dark));
      rect(0, -25, 9, 8, shade("#718f9c", "#9aabc0", dark));
      if (i === 0) {
        line(8, -30, 8, -52, 1.3, shade("#727784", "#69738b", dark));
        line(8, -47, 22, -41, 1, shade("#727784", "#69738b", dark));
      } else {
        for (let k = 0; k < 3; k++)
          rect(
            -40 + k * 19,
            -21,
            17,
            12,
            shade(
              k % 2 ? "#b28a70" : "#859d95",
              k % 2 ? "#806d83" : "#63768d",
              dark,
            ),
          );
        rect(24, -39, 15, 31, shade("#ded2bc", "#979cb2", dark));
      }
    }
    c.restore();
  }
}
