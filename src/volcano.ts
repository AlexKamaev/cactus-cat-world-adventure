import {
  c,
  rect,
  line,
  ellipse,
  circle,
  shade,
  createLinearGradientCache,
} from "./graphics";
import { W, H, G } from "./config";
import { parallax } from "./parallax";

function polygon(points: readonly (readonly number[])[]) {
  const path = new Path2D();
  points.forEach(([x, y], i) => (i ? path.lineTo(x, y) : path.moveTo(x, y)));
  path.closePath();
  return path;
}
const peaks = Array.from({ length: 6 }, (_, i) => {
  const width = 390 + (i % 3) * 75,
    height = 137 + (i % 3) * 27;
  return {
    width,
    height,
    body: polygon([
      [-width / 2, 0],
      [-width * 0.23, -height * 0.6],
      [-42, -height],
      [27, -height + 7],
      [width * 0.21, -height * 0.52],
      [width / 2, 0],
    ]),
    face: polygon([
      [27, -height + 7],
      [width * 0.21, -height * 0.52],
      [width / 2, 0],
      [width * 0.02, 0],
      [-5, -height + 10],
    ]),
    lava: polygon([
      [-24, -height + 4],
      [-4, -height + 8],
      [-14, -height * 0.65],
      [18, -height * 0.48],
      [7, -height * 0.21],
      [29, -2],
      [9, -2],
      [-11, -height * 0.23],
      [0, -height * 0.46],
      [-29, -height * 0.66],
    ]),
    rim: polygon([
      [-43, -height],
      [-20, -height - 4],
      [28, -height + 6],
      [14, -height + 13],
      [-23, -height + 8],
    ]),
  };
});
const rocks = Array.from({ length: 7 }, (_, i) =>
  polygon([
    [-68, 0],
    [-48, -37 - (i % 3) * 13],
    [-15, -65 - (i % 2) * 28],
    [14, -50],
    [46, -30],
    [69, 0],
  ]),
);
const burned = new Path2D();
burned.moveTo(0, 0);
burned.lineTo(-3, -94);
burned.moveTo(-2, -55);
burned.lineTo(-24, -76);
burned.moveTo(-2, -66);
burned.lineTo(23, -90);
burned.moveTo(12, -80);
burned.lineTo(10, -105);
const cracks = Array.from({ length: 6 }, (_, i) => {
  const path = new Path2D();
  path.moveTo(-50, 0);
  path.lineTo(-18, 3 + i);
  path.lineTo(-3, -2);
  path.lineTo(15, 5);
  path.lineTo(51, 1);
  path.moveTo(-3, -2);
  path.lineTo(8, -9);
  return path;
});
const glow = createLinearGradientCache(0, 175, 0, G, [0, 0.7, 1]);
const ground = createLinearGradientCache(0, G, 0, H, [0, 0.55, 1]);
function mountain(
  x: number,
  index: number,
  layer: number,
  dark: number,
  time: number,
) {
  const model = peaks[index % peaks.length],
    scale = layer ? 0.98 : 0.78;
  if (x + model.width * scale * 0.5 < 0 || x - model.width * scale * 0.5 > W)
    return;
  c.save();
  c.translate(x, layer ? G - 17 : G - 45);
  c.scale(scale, scale);
  c.fillStyle = shade(
    layer ? "#635568" : "#8e7a8f",
    layer ? "#302b45" : "#46415a",
    dark,
  );
  c.fill(model.body);
  c.fillStyle = shade(
    layer ? "#4d4358" : "#796d83",
    layer ? "#25253b" : "#38364d",
    dark,
  );
  c.fill(model.face);
  c.save();
  c.globalAlpha = 0.6 + dark * 0.3 + Math.sin(time * 1.2 + index) * 0.07;
  c.fillStyle = "#ed704d";
  c.fill(model.lava);
  c.restore();
  c.fillStyle = shade("#c17d69", "#b1696b", dark);
  c.fill(model.rim);
  c.save();
  c.globalAlpha = 0.2 + dark * 0.18;
  ellipse(-5, -model.height + 3, 32, 5, "#ffb077");
  c.restore();
  for (let puff = 0; puff < 6; puff++) {
    const rise = (time * 0.12 + puff / 6 + index * 0.13) % 1;
    c.save();
    c.globalAlpha = (1 - rise) * 0.2;
    ellipse(
      -5 + rise * 35 + Math.sin(time * 0.6 + puff) * 7,
      -model.height - 8 - rise * 100,
      15 + rise * 30,
      9 + rise * 18,
      shade("#766c7c", "#7c697c", dark),
    );
    c.restore();
  }
  c.restore();
}
export function volcanoLandscape(
  dark: number,
  phase: number,
  time: number,
  travel: number,
) {
  const view = parallax.sample(240 + phase, travel);
  rect(
    0,
    175,
    W,
    G - 175,
    glow(c, [
      "#d2715500",
      shade("#dc927644", "#be63594d", dark),
      shade("#ce846155", "#b9696255", dark),
    ]),
  );
  for (let layer = 0; layer < 2; layer++)
    for (let i = 0; i < 6; i++)
      mountain(view.x("volcanoPeaks" + layer, i * 520), i, layer, dark, time);
  rect(0, G - 22, W, 30, shade("#a45041", "#7f3f49", dark));
  c.save();
  c.globalAlpha = 0.65 + Math.sin(time * 1.6) * 0.08;
  for (let i = 0; i < 12; i++) {
    const x = view.x("volcanoLava", i * 110);
    ellipse(
      x,
      G - 10 + Math.sin(time * 0.8 + i) * 1.5,
      65,
      5,
      shade("#f6a35c", "#ef8c61", dark),
    );
  }
  c.restore();
  for (let i = 0; i < 11; i++) {
    const x = view.x("volcanoRocks", i * 185);
    if (x < -90 || x > W + 90) continue;
    c.save();
    c.translate(x, G + 1);
    c.fillStyle = shade(i % 2 ? "#574854" : "#68565a", "#323044", dark);
    c.fill(rocks[i % rocks.length]);
    if (i % 3 === 0) {
      c.translate(22, -20);
      c.strokeStyle = shade("#4b3b42", "#272a38", dark);
      c.lineWidth = 7;
      c.lineCap = "round";
      c.stroke(burned);
    }
    c.restore();
  }
  rect(
    0,
    G,
    W,
    H - G,
    ground(c, [
      shade("#554553", "#302c40", dark),
      shade("#3e3747", "#242638", dark),
      shade("#5b424b", "#30283d", dark),
    ]),
  );
  rect(0, G, W, 4, shade("#8b6c70", "#685064", dark));
  for (let i = 0; i < 16; i++) {
    const x = view.x("volcanoGround", i * 79),
      y = G + 13 + ((i * 19) % 75);
    c.save();
    c.translate(x, y);
    c.strokeStyle = "#291f3455";
    c.lineWidth = 4;
    c.stroke(cracks[i % 6]);
    c.globalAlpha = 0.5 + dark * 0.3 + Math.sin(time * 1.3 + i) * 0.09;
    c.strokeStyle = i % 3 ? "#ed8454" : "#ffb367";
    c.lineWidth = 1.1;
    c.stroke(cracks[i % 6]);
    c.restore();
  }
}
export function volcanoForeground(
  dark: number,
  time: number,
  travel: number,
  phase = 0,
) {
  const view = parallax.sample(240 + phase, travel);
  for (let i = 0; i < 8; i++) {
    const x = view.x("volcanoForeground", i * 210);
    if (x < -90 || x > W + 90) continue;
    c.save();
    c.translate(x, H + 18);
    c.scale(0.8, 0.55);
    c.fillStyle = shade("#483946", "#242535", dark);
    c.fill(rocks[i % rocks.length]);
    c.restore();
  }
  for (let i = 0; i < 4; i++) {
    const x = view.x("volcanoGround", 170 + i * 340),
      rise = (time * 0.35 + i * 0.25) % 1;
    c.save();
    c.globalAlpha = (1 - rise) * 0.1;
    ellipse(
      x + rise * 10,
      G + 4 - rise * 36,
      5 + rise * 11,
      3 + rise * 7,
      shade("#ddbbad", "#9a8b9f", dark),
    );
    c.restore();
  }
}
