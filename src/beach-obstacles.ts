import { c, shade } from "./graphics";
import { G } from "./config";
import type { Obstacle, LightingState } from "./types";
function polygon(points: number[][]) {
  const p = new Path2D();
  points.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y)));
  p.closePath();
  return p;
}
const driftwood = polygon([
  [-0.9, 0],
  [-0.44, -0.24],
  [-0.7, -0.58],
  [-0.51, -0.66],
  [-0.12, -0.4],
  [-0.17, -0.94],
  [0.05, -1],
  [0.2, -0.74],
  [0.15, -0.43],
  [0.75, -0.63],
  [0.92, -0.48],
  [0.17, -0.22],
  [0.75, 0],
]);
const crate = polygon([
  [-0.92, 0],
  [-0.92, -1],
  [0.92, -1],
  [0.92, 0],
]);
const shell = new Path2D();
shell.moveTo(-0.92, 0);
shell.bezierCurveTo(-1, -0.45, -0.55, -1, 0, -1);
shell.bezierCurveTo(0.55, -1, 1, -0.45, 0.92, 0);
shell.closePath();
const ribs = new Path2D();
for (let i = -2; i <= 2; i++) {
  ribs.moveTo(0, -0.06);
  ribs.quadraticCurveTo(i * 0.22, -0.5, i * 0.3, -0.87 + Math.abs(i) * 0.1);
}
const seams = new Path2D();
for (let i = 1; i < 5; i++) {
  seams.moveTo(-0.9, -i * 0.2);
  seams.lineTo(0.9, -i * 0.2);
}
seams.moveTo(-0.78, -0.1);
seams.lineTo(0.78, -0.9);
seams.moveTo(-0.78, -0.9);
seams.lineTo(0.78, -0.1);
export function createBeachObstacle(x: number, variant: number): Obstacle {
  const r = Math.floor(Math.random() * 4),
    kind = variant % 3;
  const h =
    kind === 0
      ? [36, 55, 75, 100][r]
      : kind === 1
        ? [30, 42, 55, 68][r]
        : [38, 46, 56, 65][r];
  return {
    type: "beachCargo",
    x,
    h,
    w: kind === 0 ? (h < 60 ? 18 : 28) : h * (kind === 1 ? 0.85 : 0.55),
    variant,
  };
}
export function beachObstacle(
  o: Obstacle,
  light: LightingState,
  shadow = false,
) {
  const kind = (o.variant ?? 0) % 3;
  c.save();
  c.translate(o.x, G);
  c.scale(o.w, o.h);
  c.fillStyle = shadow
    ? "#39303c"
    : shade(
        kind === 1 ? "#e5ba9c" : kind === 2 ? "#b68a5e" : "#9c8065",
        kind === 1 ? "#a89bb7" : kind === 2 ? "#796c84" : "#665f79",
        light.dark,
      );
  c.fill(kind === 0 ? driftwood : kind === 1 ? shell : crate);
  if (!shadow) {
    c.strokeStyle = shade(
      kind === 1 ? "#ba877d" : "#715943",
      kind === 1 ? "#7a7a9d" : "#484c64",
      light.dark,
    );
    c.lineWidth = kind === 1 ? 0.035 : 0.045;
    if (kind === 1) c.stroke(ribs);
    else if (kind === 2) c.stroke(seams);
  }
  c.restore();
}
