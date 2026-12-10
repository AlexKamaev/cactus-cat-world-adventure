import { drawRiverTree as tree } from "./river-trees";
import { c, rect, line, ellipse, circle, tri, shade, mod } from "./graphics";
import { W, H, G } from "./config";
import { parallax } from "./parallax";
import type { WeatherFrame } from "./types";
import { wind } from "./wind";
import { sampleRiverWater } from "./river-water";
import { drawRiverUnderwater, drawRiverMist } from "./river-water-details";
import { drawRiverSurface } from "./river-surface";
import { riverShoreLife } from "./river-life";
import { game } from "./state";
import { drawRiverStatic, riverVolume } from "./river-art-style";

export const RIVER_REED_COUNT = 20;
export const RIVER_REED_SPACING = 96;

function grassPath(dark: number, time: number, travel: number) {
  const view = parallax.sample(180, travel);
  const grass = shade("#6c9848", "#365849", dark),
    light = shade("#91b962", "#537664", dark);
  rect(0, G, W, 13, shade("#577943", "#304b41", dark));
  rect(0, G + 11, W, 5, shade("#776c47", "#424e49", dark));
  rect(0, G, W, 4, grass);
  const blades = [new Path2D(), new Path2D(), new Path2D(), new Path2D()];
  const patches = new Path2D();
  for (let i = 0; i < 46; i++) {
    const x = view.x("riverGrass", i * 23),
      height = 4 + ((i * 7) % 6),
      sway = riverGrassSway(time, i);
    const left = blades[i % 3 ? 0 : 1],
      right = blades[i % 3 ? 3 : 2];
    left.moveTo(x, G + 2);
    left.lineTo(x - 3 + sway, G - height);
    right.moveTo(x, G + 2);
    right.lineTo(x + 3 + sway, G - height + 2);
    if (i % 4 === 0) {
      patches.moveTo(x + 12, G + 6);
      patches.ellipse(x + 8, G + 6, 4, 1, 0, 0, Math.PI * 2);
    }
  }
  c.lineCap = "round";
  for (let i = 0; i < blades.length; i++) {
    c.strokeStyle = i % 2 ? light : grass;
    c.lineWidth = i < 2 ? 1.4 : 1.2;
    c.stroke(blades[i]);
  }
  c.fillStyle = light;
  c.fill(patches);
}

export function riverGrassSway(time: number, index: number) {
  return (
    Math.sin(time * 1.8 + index) * (0.85 + 0.3 * wind.current.gust) +
    wind.current.bend * 0.6
  );
}
export function drawRiverGrassBlade(index: number, dark: number, sway: number) {
  const height = 4 + ((index * 7) % 6);
  const grass = shade("#6c9848", "#365849", dark),
    light = shade("#91b962", "#537664", dark);
  line(0, 0, -3 + sway, -height - 2, 1.4, index % 3 ? grass : light);
  line(0, 0, 3 + sway, -height, 1.2, index % 3 ? light : grass);
}
export function drawRiverCabin(x: number, dark: number, variant: number) {
  if (x < -180 || x > W + 40) return;
  c.save();
  c.translate(x, G - 29);
  drawRiverStatic(`cabin-${variant}`, 168, 128, 16, 118, dark, (light) => {
    c.save();
    c.translate(0, -(G - 29));
    paintRiverCabin(0, light, variant);
    c.restore();
  });
  c.restore();
}
function paintRiverCabin(x: number, dark: number, variant: number) {
  if (x < -180 || x > W + 40) return;
  const base = G - 29,
    wood = shade("#80644f", "#4a4554", dark),
    edge = shade("#4e453d", "#303446", dark);
  c.save();
  c.translate(x, base);
  c.rotate(variant ? -0.035 : 0.025);
  rect(4, -67, 124, 67, riverVolume("#8d7458", "#4a4554", dark, -67, 0));
  for (let row = 0; row < 6; row++)
    line(5, -61 + row * 11, 126, -59 + row * 11, 2, edge);
  tri(-10, -65, 49, -111, 141, -65, edge);
  for (let i = 0; i < 6; i++)
    line(
      5 + i * 22,
      -69,
      45 + i * 9,
      -101,
      3,
      shade("#a48b68", "#686075", dark),
    );
  rect(78, -45, 27, 45, edge);
  rect(19, -45, 30, 24, edge);
  line(21, -44, 47, -22, 5, wood);
  line(48, -44, 21, -21, 4, wood);
  rect(97, -100, 13, 26, wood);
  rect(-3, -4, 139, 5, edge);
  line(116, -58, 128, -7, 3, shade("#b09575", "#6e6579", dark));
  for (let row = 0; row < 6; row++) {
    const y = -61 + row * 11;
    for (let plank = 0; plank < 4; plank++) {
      const px = 8 + plank * 29 + (row % 2) * 3;
      line(
        px,
        y + 3,
        px + 22,
        y + 2 + ((row + plank) % 3),
        0.55,
        shade("#b09976", "#756c77", dark),
      );
      line(px + 7, y + 7, px + 19, y + 7, 0.55, edge);
      circle(px + 1, y, 0.65, shade("#45433b", "#303947", dark));
    }
  }
  // Layered worn shingles follow the existing roof silhouette.
  c.save();
  c.beginPath();
  c.moveTo(-10, -65);
  c.lineTo(49, -111);
  c.lineTo(141, -65);
  c.closePath();
  c.clip();
  for (let row = 0; row < 5; row++)
    for (let tile = 0; tile < 9; tile++) {
      const px = -11 + tile * 19 + (row % 2) * 8,
        y = -108 + row * 10;
      const roof = shade(
        (row + tile) % 3 ? "#7c7058" : "#a08b66",
        "#575567",
        dark,
      );
      line(px, y, px - 6, y + 9, 6, roof);
      line(px - 2, y + 8, px + 6, y + 8, 0.75, edge);
      line(px, y + 1, px - 4, y + 6, 0.45, shade("#c0aa7c", "#81798a", dark));
    }
  c.restore();
  // Recessed glass, uneven boarding and iron fittings.
  rect(21, -43, 26, 20, shade("#6e9290", "#354958", dark));
  line(23, -41, 32, -37, 0.8, shade("#bdc9b2", "#798a9f", dark));
  line(34, -43, 34, -23, 1.5, edge);
  line(21, -33, 47, -33, 1.5, edge);
  line(21, -43, 47, -24, 4, wood);
  line(25, -42, 44, -27, 0.65, shade("#c5ad86", "#8b7d8b", dark));
  rect(81, -43, 20, 41, shade("#665440", "#3b3d4c", dark));
  for (let plank = 0; plank < 4; plank++)
    line(82 + plank * 5, -42, 83 + plank * 5, -3, 0.75, edge);
  line(80, -36, 86, -36, 2, "#4d5148");
  line(80, -9, 86, -9, 2, "#4d5148");
  circle(97, -23, 1.5, shade("#baa879", "#7f8190", dark));
  for (let row = 0; row < 4; row++) {
    line(98, -96 + row * 7, 109, -96 + row * 7, 0.9, edge);
    line(
      103 + (row % 2) * 3,
      -100 + row * 7,
      103 + (row % 2) * 3,
      -96 + row * 7,
      0.7,
      edge,
    );
  }
  for (let i = 0; i < 11; i++) {
    const px = 5 + i * 11;
    ellipse(
      px,
      -2 + (i % 2),
      6,
      2,
      shade(i % 3 ? "#627c48" : "#8d9b5c", "#3f5b50", dark),
    );
    if (i % 3 === 0)
      ellipse(
        px + 2,
        -65 + (i % 2) * 2,
        5,
        2,
        shade("#7e8d50", "#4b6558", dark),
      );
  }
  c.restore();
}
function reeds(x: number, dark: number, time: number, index: number) {
  if (x < -60 || x > W + 60) return;
  drawRiverReeds(
    x,
    dark,
    index,
    time * 1.4 + index,
    wind.current.gust,
    wind.current.bend,
  );
}
const REED_PALETTES = [
  ["#647c43", "#3b514b", "#a1ad72", "#6a8473", "#75964f"],
  ["#8c954b", "#4b5d48", "#c1bd76", "#7e8d70", "#a5ad63"],
  ["#aa955a", "#5e5c49", "#d7c18b", "#92907a", "#c2a96e"],
  ["#376f52", "#2b494b", "#7aa57b", "#57796e", "#4d8964"],
] as const;

export function drawRiverReeds(
  x: number,
  dark: number,
  index: number,
  phase: number,
  gust: number,
  bend: number,
) {
  const variant = index % 4;
  const palette = REED_PALETTES[variant];
  const root = G - 19,
    green = shade(palette[0], palette[1], dark),
    highlight = shade(palette[2], palette[3], dark);
  const stalks = [7, 8, 6, 7][variant];
  for (let j = 0; j < stalks; j++) {
    const base = x + j * 5,
      height = 24 + ((j * 13 + variant * 7) % 28),
      sway = Math.sin(phase + j * 0.4) * (2 + gust) + bend * 2;
    line(base, root, base + sway, root - height, 1.5, green);
    line(base, root - 2, base - 9 + sway, root - height * 0.65, 2, green);
    line(
      base + 0.6,
      root - 2,
      base + sway + 0.6,
      root - height + 3,
      0.45,
      highlight,
    );
    c.fillStyle = riverVolume(
      palette[4],
      palette[1],
      dark,
      root - height,
      root,
    );
    c.beginPath();
    c.moveTo(base, root - 5);
    c.quadraticCurveTo(
      base + (variant === 1 ? 8 : 12) + sway,
      root - height * 0.72,
      base + (variant === 1 ? 9 : 13) + sway,
      root - height * 0.85,
    );
    c.quadraticCurveTo(base + 4 + sway, root - height * 0.6, base, root - 5);
    c.fill();
    if ((j + variant) % (variant === 1 ? 3 : 2) === 0)
      line(
        base + sway,
        root - height,
        base + sway,
        root - height - 8,
        4,
        shade(variant === 2 ? "#a78c61" : "#725344", "#44404c", dark),
      );
    if ((j + variant) % (variant === 1 ? 3 : 2) === 0) {
      line(
        base + sway - 0.6,
        root - height - 7,
        base + sway - 0.6,
        root - height - 1,
        0.8,
        shade("#b09b70", "#807c83", dark),
      );
      for (let seed = 0; seed < (variant === 2 ? 6 : 3); seed++)
        circle(
          base + sway + ((seed % 3) - 1) * (variant === 2 ? 1.6 : 0.5),
          root - height - 2 - (seed % 3) * 2,
          0.55,
          shade("#baaa7d", "#898b91", dark),
        );
    }
  }
}
export function drawRiverLily(dark: number, index: number, closed = dark) {
  const variant = index % 3 ? 1 : index % 2 ? 3 : 0,
    pose = Math.round(closed * 5);
  drawRiverStatic(`lily-${variant}-${pose}`, 36, 24, 17, 13, dark, (light) =>
    paintRiverLily(light, variant, pose / 5),
  );
}
function paintRiverLily(dark: number, index: number, closed: number) {
  ellipse(0, 0.8, 13, 4.5, shade("#315c4a", "#2a464e", dark));
  ellipse(0, 0, 13, 4.5, riverVolume("#69975c", "#355c57", dark, -4.5, 4.5));
  for (let vein = 0; vein < 7; vein++) {
    const a = 0.55 + vein * 0.8;
    line(
      0,
      0,
      Math.cos(a) * 11,
      Math.sin(a) * 3.5,
      0.45,
      shade("#a1bc7a", "#618874", dark),
    );
  }
  tri(0, 0, 11, -3, 15, 1, shade("#49a9c9", "#294d77", dark));
  line(-9, -1, -1, 0, 1, shade("#8cb276", "#56796e", dark));
  if (index % 3 === 0) {
    const open = 1 - closed * 0.9;
    const petal = shade(index % 2 ? "#f2eee0" : "#efc7df", "#aaa5bd", dark);
    for (let p = 0; p < 9; p++) {
      const angle = (p * Math.PI * 2) / 9;
      ellipse(
        Math.cos(angle) * 3 * open,
        -4 + Math.sin(angle) * 1.4 * open - closed,
        1 + 2.5 * open,
        2.5 + closed,
        petal,
      );
      line(
        Math.cos(angle) * 2 * open,
        -4 + Math.sin(angle) * open,
        Math.cos(angle) * 4 * open,
        -4 + Math.sin(angle) * 2 * open,
        0.4,
        shade(index % 2 ? "#d8d2bc" : "#cd97bd", "#8b87a4", dark),
      );
    }
    if (closed < 0.8) circle(0, -5, 1.8 * open, "#e7c879");
  }
  circle(-6, -1.8, 0.8, shade("#c0ded1", "#83a4a8", dark));
}
function waterMotion(
  dark: number,
  time: number,
  travel: number,
  weather: WeatherFrame | null,
) {
  const tint = shade("#b1e6ec", "#7798b8", dark);
  const water = sampleRiverWater(time, travel, weather);
  c.save();
  c.strokeStyle = tint;
  c.lineWidth = 1;
  c.globalAlpha = 0.22;
  for (let lane = 0; lane < 3; lane++) {
    const y = G + 24 + lane * 26;
    c.beginPath();
    for (let x = -20; x <= W + 20; x += 16) {
      const wy = y + Math.sin(x / 65 + water.phase + lane) * water.amplitude;
      if (x === -20) c.moveTo(x, wy);
      else c.lineTo(x, wy);
    }
    c.stroke();
  }
  for (let i = 0; i < water.count; i++) {
    const { x, y, radius, alpha } = water.rings[i];
    c.globalAlpha = alpha;
    c.beginPath();
    c.ellipse(x, y, radius, radius * 0.23, 0, 0, Math.PI * 2);
    c.stroke();
  }
  c.restore();
}
export function riverLandscape(
  dark: number,
  phase: number,
  time: number,
  travel: number,
  weather: WeatherFrame | null,
  cabins = true,
  trees = true,
  reflections?: () => void,
) {
  const view = parallax.sample(180 + phase, travel);
  for (let layer = 0; trees && layer < 3; layer++) {
    if (layer === 2 && cabins) riverHuts(dark, travel);
    for (let i = 0; i < 24; i++)
      tree(
        view.x("riverForest" + layer, i * 135 + (i % 3) * 21),
        i,
        layer,
        dark,
        time,
      );
  }
  rect(0, G - 28, W, 13, shade("#7a9958", "#3f5b54", dark));
  riverShoreLife(dark, time, travel);
  for (let i = 0; i < RIVER_REED_COUNT; i++)
    reeds(view.x("riverReeds", i * RIVER_REED_SPACING), dark, time, i);
  rect(0, G - 22, W, H - G + 22, shade("#49a9c9", "#294d77", dark));
  reflections?.();
  drawRiverUnderwater(dark, time, travel, game.elapsed);
  waterMotion(dark, time, travel, weather);
  drawRiverSurface(dark, time, travel, game.elapsed, drawRiverLily, () => {
    drawRiverMist(dark, time, travel, game.elapsed);
    grassPath(dark, time, travel);
  });
}

export function riverHuts(dark: number, travel: number) {
  const view = parallax.sample(180, travel);
  for (let i = 0; i < 2; i++)
    drawRiverCabin(view.x("riverHuts", 650 + i * 3300), dark, i);
}
