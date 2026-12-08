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
const chest = new Path2D();
chest.moveTo(-0.95, 0);
chest.lineTo(-0.95, -0.62);
chest.bezierCurveTo(-0.95, -1.12, 0.95, -1.12, 0.95, -0.62);
chest.lineTo(0.95, 0);
chest.closePath();
const bands = new Path2D();
bands.rect(-0.62, -1.05, 0.13, 1.05);
bands.rect(0.49, -1.05, 0.13, 1.05);
bands.rect(-1, -0.53, 2, 0.07);
bands.rect(-0.15, -0.53, 0.3, 0.28);
const keyhole = new Path2D();
keyhole.arc(0, -0.41, 0.05, 0, Math.PI * 2);
keyhole.rect(-0.025, -0.41, 0.05, 0.1);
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
    kind = variant % 4;
  const h =
    kind === 0
      ? [36, 55, 75, 100][r]
      : kind === 1
        ? [30, 42, 55, 68][r]
        : kind === 2
          ? [38, 46, 56, 65][r]
          : [36, 44, 54, 64][r];
  return {
    type: "beachCargo",
    x,
    h,
    w:
      kind === 0
        ? h < 60
          ? 18
          : 28
        : h * (kind === 1 ? 0.85 : kind === 2 ? 0.55 : 0.7),
    variant,
  };
}
export function beachObstacle(
  o: Obstacle,
  light: LightingState,
  shadow = false,
) {
  const kind = (o.variant ?? 0) % 4;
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
  c.fill(
    kind === 0 ? driftwood : kind === 1 ? shell : kind === 2 ? crate : chest,
  );
  if (!shadow) {
    c.strokeStyle = shade(
      kind === 1 ? "#ba877d" : "#715943",
      kind === 1 ? "#7a7a9d" : "#484c64",
      light.dark,
    );
    c.lineWidth = kind === 1 ? 0.035 : 0.045;
    if (kind === 1) c.stroke(ribs);
    else if (kind === 2) c.stroke(seams);
    else if (kind === 3) {
      c.save();
      c.clip(chest);
      c.fillStyle = shade("#e4bf68", "#b4a57b", light.dark);
      c.fill(bands);
      c.fillStyle = shade("#6d513e", "#46465e", light.dark);
      c.fill(keyhole);
      c.restore();
    }
  }
  c.restore();
}
