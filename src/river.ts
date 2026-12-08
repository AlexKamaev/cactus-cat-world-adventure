import { c, rect, line, ellipse, circle, tri, shade, mod } from "./graphics";
import { W, H, G } from "./config";
import { parallax } from "./parallax";
import type { WeatherFrame } from "./types";

function tree(
  x: number,
  index: number,
  layer: number,
  dark: number,
  time: number,
) {
  if (x < -120 || x > W + 120) return;
  const seed = index * 47 + layer * 113,
    variant = seed % 5;
  const scale = [0.56, 0.78, 1][layer],
    height = 115 + ((seed * 13) % 72);
  const palette = [
    "#4f8053",
    "#729456",
    "#39775c",
    "#7c9f65",
    "#518b73",
    "#879854",
  ];
  const green = shade(
    shade(palette[seed % palette.length], "#a4c0ae", (2 - layer) * 0.17),
    "#263f43",
    dark,
  );
  const highlight = shade(green, shade("#adc58a", "#4a6860", dark), 0.3);
  const trunk = shade(
    variant === 3 ? "#c2c3a4" : "#746047",
    variant === 3 ? "#748384" : "#3f4545",
    dark,
  );
  c.save();
  c.translate(x, G - 25 - (2 - layer) * 8);
  c.scale(scale, scale);
  const lean = Math.sin(time * 0.55 + seed) * 1.2;
  line(0, 0, lean, -height + 26, variant === 3 ? 7 : 11, trunk);
  line(0, -height * 0.45, -25, -height * 0.72, 4, trunk);
  line(0, -height * 0.55, 28, -height * 0.8, 4, trunk);
  if (variant === 0) {
    ellipse(-25, -height + 22, 42, 31, green);
    ellipse(24, -height + 17, 43, 35, green);
    ellipse(0, -height - 9, 43, 36, highlight);
  } else if (variant === 1) {
    ellipse(0, -height + 10, 58, 35, green);
    ellipse(-30, -height + 5, 34, 28, highlight);
    ellipse(17, -height - 12, 36, 29, green);
  } else if (variant === 2) {
    ellipse(0, -height + 10, 51, 33, green);
    for (let branch = 0; branch < 7; branch++) {
      const bx = -43 + branch * 14;
      c.strokeStyle = branch % 2 ? highlight : green;
      c.lineWidth = 7;
      c.beginPath();
      c.moveTo(bx * 0.7, -height + 1);
      c.quadraticCurveTo(
        bx + lean,
        -height + 30,
        bx + lean * 2,
        -height + 63 + Math.abs(branch - 3) * 3,
      );
      c.stroke();
    }
  } else if (variant === 3) {
    ellipse(-14, -height + 22, 26, 40, green);
    ellipse(13, -height - 5, 30, 42, highlight);
    for (let k = 0; k < 4; k++)
      line(
        -3,
        -18 - k * 21,
        3,
        -19 - k * 21,
        2,
        shade("#756d60", "#465558", dark),
      );
  } else {
    ellipse(0, -height + 17, 24, 65, green);
    ellipse(-7, -height - 6, 19, 39, highlight);
  }
  c.restore();
}
function grassPath(dark: number, time: number, travel: number) {
  const view = parallax.sample(180, travel);
  const grass = shade("#6c9848", "#365849", dark),
    light = shade("#91b962", "#537664", dark);
  rect(0, G, W, 13, shade("#577943", "#304b41", dark));
  rect(0, G + 11, W, 5, shade("#776c47", "#424e49", dark));
  rect(0, G, W, 4, grass);
  for (let i = 0; i < 46; i++) {
    const x = view.x("riverGrass", i * 23),
      height = 4 + ((i * 7) % 6),
      sway = Math.sin(time * 1.8 + i) * 1.1;
    line(x, G + 2, x - 3 + sway, G - height, 1.4, i % 3 ? grass : light);
    line(x, G + 2, x + 3 + sway, G - height + 2, 1.2, i % 3 ? light : grass);
    if (i % 4 === 0) ellipse(x + 8, G + 6, 4, 1, light);
  }
}

function cabin(x: number, dark: number, variant: number) {
  if (x < -180 || x > W + 40) return;
  const base = G - 29,
    wood = shade("#80644f", "#4a4554", dark),
    edge = shade("#4e453d", "#303446", dark);
  c.save();
  c.translate(x, base);
  c.rotate(variant ? -0.035 : 0.025);
  rect(4, -67, 124, 67, wood);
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
  c.restore();
}
function reeds(x: number, dark: number, time: number, index: number) {
  if (x < -60 || x > W + 60) return;
  const root = G - 19,
    green = shade("#647c43", "#3b514b", dark);
  for (let j = 0; j < 7; j++) {
    const base = x + j * 5,
      height = 24 + ((j * 13 + index * 7) % 28),
      sway = Math.sin(time * 1.4 + index + j * 0.4) * 3;
    line(base, root, base + sway, root - height, 1.5, green);
    line(base, root - 2, base - 9 + sway, root - height * 0.65, 2, green);
    if (j % 2 === 0)
      line(
        base + sway,
        root - height,
        base + sway,
        root - height - 8,
        4,
        shade("#725344", "#44404c", dark),
      );
  }
}
function lily(x: number, y: number, dark: number, time: number, index: number) {
  const bob = Math.sin(time * 1.9 + index) * 0.9;
  c.save();
  c.translate(x, y + bob);
  c.rotate(Math.sin(time * 0.65 + index) * 0.04);
  ellipse(0, 0, 13, 4.5, shade("#527f54", "#355c57", dark));
  tri(0, 0, 11, -3, 15, 1, shade("#49a9c9", "#294d77", dark));
  line(-9, -1, -1, 0, 1, shade("#8cb276", "#56796e", dark));
  if (index % 3 === 0) {
    for (let p = 0; p < 5; p++) {
      const angle = (p * Math.PI * 2) / 5;
      ellipse(
        Math.cos(angle) * 3,
        -4 + Math.sin(angle) * 1.4,
        3.5,
        2.5,
        shade("#efc7df", "#bba6cd", dark),
      );
    }
    circle(0, -5, 1.8, "#e7c879");
  }
  c.restore();
}
function waterMotion(
  dark: number,
  time: number,
  travel: number,
  weather: WeatherFrame | null,
) {
  const tint = shade("#b1e6ec", "#7798b8", dark),
    boost = weather?.boost ?? 0,
    gust = weather?.gust ?? 0.5;
  c.save();
  c.strokeStyle = tint;
  c.lineWidth = 1;
  c.globalAlpha = 0.22;
  for (let lane = 0; lane < 3; lane++) {
    const y = G + 24 + lane * 26;
    c.beginPath();
    for (let x = -20; x <= W + 20; x += 16) {
      const wy =
        y +
        Math.sin((x + travel * 0.45 - time * 23) / 65 + lane) *
          (1.2 + boost * 1.2);
      if (x === -20) c.moveTo(x, wy);
      else c.lineTo(x, wy);
    }
    c.stroke();
  }
  const count = Math.ceil((weather?.count ?? 150) / 16);
  for (let i = 0; i < count; i++) {
    const age = mod(time * (1.5 + gust * 0.25) + i * 0.618, 1),
      radius = 2 + age * (10 + boost * 7);
    const x = mod(i * 137.51 - travel * 0.45, W),
      y = G + 12 + ((i * 31.73) % (H - G - 22));
    c.globalAlpha = (1 - age) * 0.4;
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
) {
  const view = parallax.sample(180 + phase, travel);
  for (let layer = 0; layer < 3; layer++)
    for (let i = 0; i < 24; i++)
      tree(
        view.x("riverForest" + layer, i * 135 + (i % 3) * 21),
        i,
        layer,
        dark,
        time,
      );
  for (let i = 0; i < 2; i++)
    cabin(view.x("riverHuts", 650 + i * 3300), dark, i);
  rect(0, G - 28, W, 13, shade("#7a9958", "#3f5b54", dark));
  for (let i = 0; i < 12; i++)
    reeds(view.x("riverReeds", i * 160), dark, time, i);
  rect(0, G - 22, W, H - G + 22, shade("#49a9c9", "#294d77", dark));
  waterMotion(dark, time, travel, weather);
  for (let i = 0; i < 10; i++)
    lily(view.x("riverLilies", i * 190), G + 18 + (i % 4) * 21, dark, time, i);
  grassPath(dark, time, travel);
}
