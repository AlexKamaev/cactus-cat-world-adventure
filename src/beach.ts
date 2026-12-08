import {
  c,
  rect,
  line,
  ellipse,
  shade,
  mod,
  createLinearGradientCache,
} from "./graphics";
import { W, H, G } from "./config";
import { parallax } from "./parallax";
import { beachShips } from "./beach-ships";
import { wind } from "./wind";

function polygon(points: number[][]) {
  const p = new Path2D();
  points.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y)));
  p.closePath();
  return p;
}
const islands = Array.from({ length: 5 }, (_, i) =>
  polygon([
    [-120, 0],
    [-82, -16 - i * 4],
    [-38, -31 - (i % 2) * 20],
    [3, -21],
    [35, -38 + i * 3],
    [87, -13],
    [130, 0],
  ]),
);
const headland = polygon([
  [-110, 30],
  [-73, -3],
  [-35, -14],
  [19, -9],
  [69, 5],
  [119, 30],
]);
const tower = polygon([
  [-21, 0],
  [-13, -128],
  [13, -128],
  [21, 0],
]);
const stripes = new Path2D();
for (const y of [-108, -70, -32]) {
  const w = 21 + y * 0.0625;
  stripes.rect(-w, y, w * 2, 15);
}
const roof = polygon([
  [-26, -146],
  [0, -162],
  [26, -146],
]);
const beam = polygon([
  [0, 0],
  [420, -42],
  [420, 35],
]);
const beamGradient = createLinearGradientCache(0, 0, 420, 0, [0, 1]);
const waves = Array.from({ length: 4 }, (_, i) => {
  const p = new Path2D();
  p.moveTo(-90, 0);
  p.bezierCurveTo(-55, -5 - i, -25, 5 + i, 0, 0);
  p.bezierCurveTo(30, -5 - i, 61, 5 + i, 94, 0);
  return p;
});
const shore = new Path2D();
shore.moveTo(-30, 20);
shore.lineTo(-30, 0);
for (let x = -30; x <= W + 30; x += 30)
  shore.lineTo(x, Math.sin(x * 0.014) * 3 + Math.cos(x * 0.027) * 1.5);
shore.lineTo(W + 30, 20);
shore.closePath();
const seaGradient = createLinearGradientCache(0, 220, 0, G, [0, 0.6, 1]);
const sandGradient = createLinearGradientCache(0, G, 0, H, [0, 0.4, 1]);
function lighthouse(x: number, dark: number, time: number) {
  if (x < -150 || x > W + 150) return;
  c.save();
  c.translate(x, G - 43);
  c.fillStyle = shade("#8c8d7b", "#49566c", dark);
  c.fill(headland);
  if (dark > 0.05) {
    c.save();
    c.translate(0, -138);
    c.rotate(Math.sin(time * 0.3) * 0.25);
    c.globalAlpha = dark * 0.55;
    c.fillStyle = beamGradient(c, ["#ffe7a866", "#ffe7a800"]);
    c.fill(beam);
    c.restore();
  }
  c.fillStyle = shade("#f1e7d3", "#a3adc5", dark);
  c.fill(tower);
  c.save();
  c.clip(tower);
  c.fillStyle = shade("#b85b56", "#87516b", dark);
  c.fill(stripes);
  c.restore();
  rect(-25, 0, 50, 5, shade("#79777c", "#48546c", dark));
  rect(-8, -26, 16, 26, shade("#6b6571", "#333e58", dark));
  rect(-7, -91, 14, 19, shade("#6c9cab", "#ddc58e", dark));
  rect(-20, -146, 40, 19, shade("#d6c59d", "#f2d590", dark));
  for (const dx of [-20, -7, 7, 20])
    line(dx, -146, dx, -127, 2, shade("#5d5868", "#3a405a", dark));
  c.fillStyle = shade("#a55559", "#6e435c", dark);
  c.fill(roof);
  line(-26, -126, 26, -126, 3, shade("#5c5665", "#383d56", dark));
  c.restore();
}
export function beachLandscape(
  dark: number,
  phase: number,
  time: number,
  travel: number,
  humans = { ships: true, motorShips: true, lighthouse: true },
) {
  const view = parallax.sample(300 + phase, travel);
  rect(
    0,
    222,
    W,
    G - 222,
    seaGradient(c, [
      shade("#599bb6", "#253f64", dark),
      shade("#55b9c7", "#315f81", dark),
      shade("#8fd0c6", "#4c7b8f", dark),
    ]),
  );
  for (let i = 0; i < 8; i++) {
    const x = view.x("beachIslands", i * 280);
    if (x < -150 || x > W + 150) continue;
    c.save();
    c.translate(x, 236 + (i % 2) * 5);
    c.fillStyle = shade(i % 2 ? "#7f9e9b" : "#6f9294", "#3e506d", dark);
    c.fill(islands[i % 5]);
    c.restore();
  }
  if (humans.ships) beachShips(dark, phase, time, travel, humans.motorShips);
  for (let i = 0; i < 22; i++) {
    const x = view.x("beachWaves", i * 97) + Math.sin(time * 0.3 + i) * 8,
      y =
        253 +
        (i % 5) * 22 +
        Math.sin(time * 0.9 + i) * (1.5 + wind.current.gust * 0.5);
    if (x < -110 || x > W + 110) continue;
    c.save();
    c.translate(x, y);
    c.globalAlpha = 0.18 + (i % 3) * 0.06;
    c.strokeStyle = shade("#dcf5e8", "#8da9c5", dark);
    c.lineWidth = 1 + (i % 2) * 0.5;
    c.stroke(waves[i % 4]);
    c.restore();
  }
  if (humans.lighthouse) lighthouse(view.x("beachLighthouse", 780), dark, time);
  const surge = Math.sin(time * 0.8) * (2 + wind.current.gust);
  c.save();
  c.translate(0, G - 18 + surge);
  c.fillStyle = shade("#c5c69c", "#6a7e8f", dark);
  c.fill(shore);
  c.translate(0, -3);
  c.globalAlpha = 0.65;
  c.fillStyle = shade("#e8f5dc", "#a6b9c9", dark);
  c.fill(shore);
  c.restore();
  rect(
    0,
    G,
    W,
    H - G,
    sandGradient(c, [
      shade("#ead9aa", "#8d8aa0", dark),
      shade("#e1c591", "#75768e", dark),
      shade("#d3b183", "#626780", dark),
    ]),
  );
  rect(0, G, W, 3, shade("#efe3b9", "#a29ab0", dark));
  for (let i = 0; i < 23; i++) {
    const x = view.x("beachSand", i * 53),
      y = G + 16 + ((i * 17) % 72);
    ellipse(x, y, 8 + (i % 3) * 3, 1, shade("#bc9d793b", "#46536b3b", dark));
    if (i % 5 === 0) {
      ellipse(x + 6, y - 1, 3, 1.5, shade("#f6ebcf", "#b4b4c9", dark));
      line(x + 4, y - 1, x + 7, y - 2, 0.7, shade("#bb9b87", "#737c99", dark));
    }
  }
}
