import { c, rect, line, circle, ellipse, tri, shade, mod } from "./graphics";
import { W, H, G } from "./config";
import { parallax } from "./parallax";

interface Puff {
  x: number;
  y: number;
  vx: number;
  vy: number;
  age: number;
  life: number;
  size: number;
}
const puffs: Puff[] = Array.from({ length: 320 }, () => ({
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
function update(dt: number, time: number, travel: number) {
  for (const puff of puffs)
    if (puff.age < puff.life) {
      puff.age += dt;
      puff.x += puff.vx * dt;
      puff.y += puff.vy * dt;
      puff.size += dt * 3;
    }
  emissionClock += dt;
  while (emissionClock >= 0.14) {
    emissionClock -= 0.14;
    for (let i = 0; i < 2; i++) {
      const pose = carPose(i, time, travel);
      if (pose.x < -150 || pose.x > W + 150) continue;
      const puff = puffs[cursor++ % puffs.length];
      Object.assign(puff, {
        x: pose.x - pose.direction * 79,
        y: pose.y - 7,
        vx: -pose.direction * (12 + random() * 24) - 10,
        vy: -9 - random() * 14,
        age: 0,
        life: 10 + random() * 5,
        size: 5 + random() * 4,
      });
      pollution = Math.min(1, pollution + 0.0014);
    }
  }
}
function opacity(phase: number) {
  return Math.min(
    0.78,
    Math.max(pollution, (Math.max(0, phase) / 60) ** 1.6) * 0.78,
  );
}
function haze(dark: number, phase: number, foreground: boolean) {
  const density = opacity(phase);
  if (density <= 0) return;
  c.save();
  c.globalAlpha = density * (foreground ? 0.65 : 0.72);
  const fog = c.createLinearGradient(0, 0, 0, H);
  fog.addColorStop(0, shade("#c2bbae", "#626278", dark));
  fog.addColorStop(0.65, shade("#a9a49a", "#656576", dark));
  fog.addColorStop(1, shade("#b4b1a5", "#777482", dark));
  rect(0, 0, W, H, fog);
  c.restore();
}
function sign(label: string, x: number, y: number, color: string) {
  c.fillStyle = color;
  c.font = "bold 14px system-ui";
  c.textAlign = "center";
  c.fillText(label, x, y);
}
function storefront(x: number, kind: number, dark: number) {
  if (x + 185 < 0 || x - 20 > W) return;
  const base = G - 2,
    wood = shade("#8d7183", "#4b465e", dark),
    glass = shade("#b6dce6", "#e7bd7b", dark);
  if (kind === 3) {
    rect(x + 15, base - 113, 140, 113, shade("#e1c7a5", "#8f8199", dark));
    rect(x + 61, base - 160, 47, 70, shade("#ddc099", "#7f718a", dark));
    ellipse(x + 85, base - 160, 30, 26, shade("#e4ba69", "#b49b7e", dark));
    tri(
      x + 58,
      base - 163,
      x + 85,
      base - 202,
      x + 112,
      base - 163,
      shade("#a4a4a9", "#696a87", dark),
    );
    line(x + 85, base - 216, x + 85, base - 193, 3, "#e8cf8c");
    line(x + 77, base - 209, x + 93, base - 209, 3, "#e8cf8c");
    for (const offset of [40, 124]) {
      rect(x + offset - 7, base - 77, 15, 31, glass);
      circle(x + offset + 0.5, base - 77, 7.5, glass);
    }
    rect(x + 73, base - 45, 26, 45, wood);
    circle(x + 86, base - 45, 13, wood);
    return;
  }
  const height = kind === 2 ? 118 : 92;
  rect(
    x + 8,
    base - height,
    158,
    height,
    shade(
      kind === 2 ? "#d5c6b4" : "#ba9a95",
      kind === 2 ? "#8b879c" : "#776176",
      dark,
    ),
  );
  rect(x + 4, base - height - 7, 166, 9, wood);
  rect(x + 20, base - 56, 54, 43, glass);
  rect(x + 92, base - 56, 53, 43, glass);
  rect(x + 74, base - 54, 20, 54, wood);
  if (kind === 2) {
    tri(
      x,
      base - height + 5,
      x + 87,
      base - height - 31,
      x + 174,
      base - height + 5,
      shade("#ede0c7", "#a39bb0", dark),
    );
    for (const dx of [23, 61, 107, 145]) {
      rect(x + dx, base - 73, 10, 73, shade("#efe4cf", "#b1a6b9", dark));
      rect(x + dx - 3, base - 78, 16, 8, wood);
    }
    sign("БАНК", x + 87, base - 91, shade("#554751", "#292d44", dark));
  } else {
    rect(x + 13, base - height + 9, 148, 22, wood);
    sign(
      kind === 0 ? "КАФЕ" : "РЕСТОРАН",
      x + 87,
      base - height + 25,
      "#ffe9bd",
    );
    for (let i = 0; i < 10; i++)
      rect(x + 8 + i * 16, base - 65, 16, 11, i % 2 ? "#f4dec6" : "#aa5f69");
    line(x + 20, base - 34, x + 73, base - 34, 2, wood);
    line(x + 118, base - 56, x + 118, base - 13, 2, wood);
    if (kind === 0) {
      ellipse(x + 41, base - 8, 15, 3, wood);
      line(x + 41, base - 8, x + 41, base, 2, wood);
    } else {
      circle(x + 113, base - 33, 9, "#f1ded0");
      circle(x + 113, base - 33, 5, "#a58478");
    }
  }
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
  for (let i = 0; i < 10; i++) {
    const x = view.x("cityBuildings", i * 135),
      height = 100 + ((i * 57) % 170);
    rect(x, G - height, 115, height, shade("#7d879e", "#32384e", dark));
    for (let row = G - height + 16; row < G - 15; row += 25)
      for (let col = 15; col < 100; col += 26)
        rect(x + col, row, 13, 14, shade("#c9e6f0", "#eac58c", dark));
  }
  for (let i = 0; i < 8; i++)
    storefront(view.x("cityShops", i * 330), i % 4, dark);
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
}
function actors(dark: number, time: number, travel: number) {
  for (const puff of puffs)
    if (puff.age < puff.life) {
      c.save();
      c.globalAlpha = (1 - puff.age / puff.life) * 0.44;
      c.drawImage(
        smoke,
        puff.x - puff.size,
        puff.y - puff.size,
        puff.size * 2,
        puff.size * 2,
      );
      c.restore();
    }
  for (let i = 0; i < 2; i++) {
    const pose = carPose(i, time, travel);
    c.save();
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
  for (let i = 0; i < 2; i++) {
    const x = mod(1800 + i * 2100 - time * (110 + i * 17), 4100) - 60,
      stride = Math.sin(time * 18 + i) * 2;
    c.save();
    c.translate(x, G + 14 + i * 38);
    c.scale(-1, 1);
    const fur = shade("#777078", "#62677d", dark);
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
  actors,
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
