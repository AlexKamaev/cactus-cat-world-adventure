import { house, storefront, burningBin } from "./city-buildings";
import {
  c,
  rect,
  line,
  circle,
  ellipse,
  tri,
  shade,
  mod,
  createLinearGradientCache,
} from "./graphics";
import { W, H, G } from "./config";
import { parallax } from "./parallax";
import { dayCycle } from "./day-cycle";
const fogGradient = createLinearGradientCache(0, 0, 0, H, [0, 0.65, 1]);

interface Puff {
  x: number;
  y: number;
  vx: number;
  vy: number;
  age: number;
  life: number;
  size: number;
}
const SMOKE_STRENGTH = 0.3;
const MAX_SMOG_OPACITY = 0.97 * SMOKE_STRENGTH;
const puffs: Puff[] = Array.from({ length: 480 }, () => ({
  x: 0,
  y: 0,
  vx: 0,
  vy: 0,
  age: 100,
  life: 0,
  size: 0,
}));
let cursor = 0,
  emissionClock = 0,
  pollution = 0,
  seed = 9751;
const random = () => {
  seed = (seed * 1664525 + 1013904223) >>> 0;
  return seed / 4294967296;
};
const smoke = document.createElement("canvas");
smoke.width = smoke.height = 96;
const smokeContext = smoke.getContext("2d")!;
const smokeGradient = smokeContext.createRadialGradient(48, 48, 3, 48, 48, 46);
smokeGradient.addColorStop(0, "#62616b80");
smokeGradient.addColorStop(0.5, "#72717b40");
smokeGradient.addColorStop(1, "#72717b00");
smokeContext.fillStyle = smokeGradient;
smokeContext.fillRect(0, 0, 96, 96);

function carPose(index: number, time: number, travel: number) {
  const direction = index % 2 === 0 ? 1 : -1;
  return {
    x:
      mod(
        300 +
          index * 730 +
          time * direction * (70 + index * 25) -
          travel * 0.12,
        W + 700,
      ) - 350,
    y: G + 34 + index * 31,
    direction,
  };
}
function trafficVisibility(index: number, dark: number) {
  return index === 0 ? 1 : Math.max(0, 1 - dark * 1.25);
}
function update(dt: number, time: number, travel: number, dark = 0) {
  pollution = Math.max(0, pollution - dt * dark * 0.012);
  for (const puff of puffs)
    if (puff.age < puff.life) {
      puff.age += dt * (1 + dark * 0.4);
      puff.x += puff.vx * dt;
      puff.y += puff.vy * dt;
      puff.size += dt * 14;
    }
  emissionClock += dt;
  while (emissionClock >= 0.07) {
    emissionClock -= 0.07;
    for (let i = 0; i < 2; i++) {
      const visibility = trafficVisibility(i, dark);
      if (visibility === 0 || (visibility < 1 && random() > visibility))
        continue;
      const pose = carPose(i, time, travel);
      if (pose.x < -150 || pose.x > W + 150) continue;
      const puff = puffs[cursor++ % puffs.length];
      Object.assign(puff, {
        x: pose.x - pose.direction * 79,
        y: pose.y - 7,
        vx: -pose.direction * (12 + random() * 24) - 10,
        vy: -20 - random() * 22,
        age: 0,
        life: 16 + random() * 6,
        size: 9 + random() * 7,
      });
      pollution = Math.min(1, pollution + 0.002);
    }
  }
}
function opacity(phase: number) {
  const nightClearing = 1 - dayCycle.sample(phase).dark * 0.3;
  return (
    nightClearing *
    Math.min(
      MAX_SMOG_OPACITY,
      Math.max(pollution, (Math.max(0, phase) / 60) ** 1.35) * 0.97,
    )
  );
}
function haze(dark: number, phase: number, foreground: boolean) {
  const density = opacity(phase);
  if (density <= 0) return;
  c.save();
  c.globalAlpha = density * (foreground ? 1 : 0.7);
  const fog = fogGradient(c, [
    shade("#c2bbae", "#626278", dark),
    shade("#a9a49a", "#656576", dark),
    shade("#b4b1a5", "#777482", dark),
  ]);
  rect(0, 0, W, H, fog);
  c.restore();
}
function landscape(dark: number, phase: number, time: number, travel: number) {
  const view = parallax.sample(120 + phase, travel);
  for (let i = 0; i < 2; i++) {
    const x = mod(200 + time * (58 + i * 13) + i * 650, W + 700) - 350,
      y = 130 + i * 29;
    c.save();
    c.globalAlpha = 0.8;
    line(
      x - 95,
      y + 2,
      x - 13,
      y + 2,
      2,
      shade("#ffffff70", "#b4bfdc50", dark),
    );
    ellipse(x, y, 25, 3, shade("#e9edf1", "#a9b1ca", dark));
    tri(x - 4, y, x + 6, y - 15, x + 11, y, shade("#b7c3d1", "#7c8ba8", dark));
    tri(x - 6, y, x + 4, y + 14, x + 13, y, shade("#d3dde6", "#8c9bb7", dark));
    tri(x - 22, y, x - 18, y - 8, x - 12, y, shade("#a7b6c9", "#7889a8", dark));
    c.restore();
  }
  for (let i = 0; i < 18; i++)
    house(view.x("cityBuildings", i * 220), 107 + i * 31, dark, true);
  // Most plots are residential; landmarks are irregularly spaced between them.
  const landmarks: Record<number, number> = {
    1: 0,
    4: 2,
    7: 1,
    10: 4,
    14: 0,
    17: 3,
    20: 1,
    23: 4,
  };
  for (let i = 0; i < 24; i++) {
    const x = view.x("cityShops", i * 280);
    if (landmarks[i] === undefined) house(x, 331 + i * 47, dark);
    else storefront(x, landmarks[i], dark);
  }
  rect(0, G, W, H - G, shade("#62616a", "#3c4051", dark));
  rect(0, G, W, 6, shade("#c7bdba", "#7b7e96", dark));
  for (let i = 0; i < 12; i++)
    rect(
      view.x("cityRoad", i * 95),
      440,
      48,
      5,
      shade("#f7df86", "#d0bd84", dark),
    );
  for (let i = 0; i < 6; i++) {
    const x = view.x("cityPotholes", i * 280),
      y = G + 25 + (i % 3) * 25;
    ellipse(x, y, 23 + (i % 2) * 8, 5, shade("#87828a", "#62647b", dark));
    ellipse(
      x - 1,
      y + 1,
      19 + (i % 2) * 8,
      3,
      shade("#393c48", "#252e43", dark),
    );
    line(x - 16, y, x + 5, y - 2, 1, shade("#b0a7ad", "#7d8199", dark));
  }
  for (const slot of [2, 13, 21])
    burningBin(view.x("cityShops", slot * 280) + 238, dark, time);
}
function foreground(dark: number, time: number, travel: number) {
  c.save();
  for (const puff of puffs)
    if (
      puff.age < puff.life &&
      puff.x + puff.size >= -1 &&
      puff.x - puff.size <= W + 1 &&
      puff.y + puff.size >= -1 &&
      puff.y - puff.size <= H + 1
    ) {
      const fadeIn = Math.min(1, puff.age / 0.25);
      c.globalAlpha =
        fadeIn * (1 - puff.age / puff.life) * 0.85 * SMOKE_STRENGTH;
      c.drawImage(
        smoke,
        puff.x - puff.size,
        puff.y - puff.size,
        puff.size * 2,
        puff.size * 2,
      );
    }
  c.restore();
  for (let i = 0; i < 2; i++) {
    const visibility = trafficVisibility(i, dark);
    if (visibility === 0) continue;
    const pose = carPose(i, time, travel);
    c.save();
    c.globalAlpha = visibility;
    c.translate(pose.x, pose.y);
    c.scale(pose.direction * 1.15, 1.15);
    const paint = shade(
        i ? "#b47772" : "#6e92ae",
        i ? "#886675" : "#5c7199",
        dark,
      ),
      window = shade("#b9dce5", "#9aacc4", dark);
    ellipse(0, 8, 78, 5, "#30364455");
    circle(-43, 0, 11, "#303340");
    circle(43, 0, 11, "#303340");
    circle(-43, 0, 6, "#a1a8b2");
    circle(43, 0, 6, "#a1a8b2");
    c.fillStyle = paint;
    c.beginPath();
    c.roundRect(-68, -28, 136, 26, 6);
    c.fill();
    c.beginPath();
    c.moveTo(-42, -27);
    c.lineTo(-23, -47);
    c.lineTo(28, -47);
    c.lineTo(49, -27);
    c.closePath();
    c.fill();
    c.fillStyle = window;
    c.beginPath();
    c.moveTo(-33, -28);
    c.lineTo(-19, -42);
    c.lineTo(2, -42);
    c.lineTo(2, -28);
    c.fill();
    c.beginPath();
    c.moveTo(8, -28);
    c.lineTo(8, -42);
    c.lineTo(25, -42);
    c.lineTo(40, -28);
    c.fill();
    line(-64, -9, 65, -9, 2, shade("#c4c6ce", "#8d96b2", dark));
    rect(60, -22, 8, 8, "#ffe3a1");
    rect(-68, -20, 5, 7, "#c86b73");
    rect(-76, -8, 9, 3, "#51566a");
    line(15, -24, 24, -24, 1, "#d6d9e2");
    c.restore();
  }
}
function rats(dark: number, time: number) {
  for (let i = 0; i < 2; i++) {
    const x = W + 80 - mod(time * (150 + i * 17) + i * 1400 + 430, 2800),
      stride = Math.sin(time * 18 + i) * 2;
    c.save();
    c.translate(x, G + 86 - i * 13);
    c.scale(-1.5, 1.5);
    const fur = shade("#aa9487", "#9090a8", dark);
    c.strokeStyle = fur;
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(-6, 0);
    c.quadraticCurveTo(-18, -8, -28, 1);
    c.stroke();
    ellipse(0, 0, 10, 5, fur);
    ellipse(11, 0, 5, 3, fur);
    circle(8, -4, 3, fur);
    circle(13, -1, 0.8, "#232b3c");
    line(-3, 3, -5 + stride, 6, 1.5, fur);
    line(5, 3, 8 - stride, 6, 1.5, fur);
    c.restore();
  }
}
export const city = {
  landscape,
  rats,
  foreground,
  update,
  haze,
  opacity,
  reset() {
    for (const puff of puffs) puff.age = 100;
    emissionClock = 0;
    pollution = 0;
    cursor = 0;
  },
  get activePuffs() {
    return puffs.filter((puff) => puff.age < puff.life).length;
  },
};
