import { c, shade } from "./graphics";
import { G } from "./config";
import type { Obstacle, LightingState } from "./types";

function path(points: number[][]) {
  const p = new Path2D();
  points.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y)));
  p.closePath();
  return p;
}
const crystals = [
  path([
    [-0.65, 0],
    [-0.5, -0.5],
    [-0.15, -1],
    [0.24, -0.88],
    [0.6, -0.36],
    [0.65, 0],
  ]),
  path([
    [-0.6, 0],
    [-0.56, -0.68],
    [-0.12, -0.84],
    [0.18, -1],
    [0.5, -0.46],
    [0.65, 0],
  ]),
  path([
    [-0.65, 0],
    [-0.42, -0.76],
    [0, -1],
    [0.37, -0.7],
    [0.3, -0.3],
    [0.65, 0],
  ]),
];
const facets = [
  path([
    [-0.15, -1],
    [0.24, -0.88],
    [0.08, 0],
    [-0.22, 0],
  ]),
  path([
    [0.18, -1],
    [0.5, -0.46],
    [0.65, 0],
    [0.05, 0],
  ]),
  path([
    [0, -1],
    [0.37, -0.7],
    [0.3, -0.3],
    [0.05, 0],
    [-0.15, -0.52],
  ]),
];
const snag = path([
  [-0.62, 0],
  [-0.35, -0.28],
  [-0.57, -0.55],
  [-0.42, -0.62],
  [-0.12, -0.45],
  [-0.18, -0.92],
  [0.04, -1],
  [0.21, -0.83],
  [0.11, -0.57],
  [0.5, -0.76],
  [0.6, -0.61],
  [0.11, -0.35],
  [0.42, 0],
]);
const scorch = path([
  [-0.13, -0.84],
  [-0.03, -0.91],
  [0.01, -0.45],
  [-0.08, -0.11],
  [-0.16, -0.1],
]);
export function volcanicObstacle(
  o: Obstacle,
  light: LightingState,
  shadow = false,
) {
  const variant = o.variant ?? 0,
    wood = variant % 2 === 1,
    index = Math.floor(variant / 2) % 3;
  c.save();
  c.translate(o.x, G);
  c.scale(o.w, o.h);
  c.fillStyle = shadow
    ? "#39303c"
    : shade(
        wood ? "#68504b" : "#46404f",
        wood ? "#3f3340" : "#29283c",
        light.dark,
      );
  c.fill(wood ? snag : crystals[index]);
  if (!shadow) {
    c.fillStyle = shade(
      wood ? "#9a6b56" : "#7d718b",
      wood ? "#795053" : "#55506e",
      light.dark,
    );
    c.fill(wood ? scorch : facets[index]);
  }
  c.restore();
}
