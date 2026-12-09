// Frozen Canvas renderer from 2546156: appearance and motion regression reference.
import { c, line, circle, ellipse, tri, shade, mod } from "../../src/graphics";
import { G, W } from "../../src/config";

function splash(x: number, y: number, age: number, dark: number) {
  if (age < 0 || age > 1) return;
  const tint = shade("#c3eff1", "#8aaacb", dark);
  c.save();
  c.globalAlpha = (1 - age) * 0.7;
  c.strokeStyle = tint;
  c.lineWidth = 1;
  c.beginPath();
  c.ellipse(x, y, 4 + age * 25, 1 + age * 5, 0, 0, Math.PI * 2);
  c.stroke();
  for (let i = 0; i < 6; i++) {
    const dx = (i - 2.5) * age * 12,
      dy = -Math.sin(age * Math.PI) * (12 + (i % 3) * 6);
    line(x + dx, y + dy, x + dx - 1, y + dy - 3, 1.2, tint);
  }
  c.restore();
}
function jumpingFish(dark: number, time: number, travel: number) {
  for (let i = 0; i < 2; i++) {
    const age = mod(time + i * 6.4, 13.5),
      duration = 1.3;
    const start = mod(180 + i * 470 - travel * 0.12, W + 120) - 60,
      water = G + 43 + i * 32;
    if (age < duration) {
      const u = age / duration,
        height = 52 + i * 17;
      const x = start + u * 85,
        y = water - 4 * height * u * (1 - u);
      c.save();
      c.translate(x, y);
      c.rotate(Math.atan2(-4 * height * (1 - 2 * u), 85) * 0.65);
      const body = shade(
        i ? "#d69c6d" : "#74bdc4",
        i ? "#9d8495" : "#598baf",
        dark,
      );
      ellipse(0, 0, 9, 4, body);
      tri(-7, 0, -15, -5, -15, 5, body);
      line(-2, -2, 5, -2, 1, shade("#dce9cf", "#9fadc5", dark));
      circle(5, -1, 1, "#253d50");
      c.restore();
      if (age < 0.2) splash(start, water, age / 0.2, dark);
    }
    splash(start + 85, water, (age - duration) / 0.65, dark);
  }
}
function crocodiles(dark: number, time: number, travel: number) {
  for (let i = 0; i < 2; i++) {
    const x = mod(i * 950 + time * (18 + i * 6) - travel * 0.1, W + 650) - 320,
      y = G + 52 + i * 22;
    if (x < -110 || x > W + 110) continue;
    const green = shade("#64855b", "#405f5c", dark),
      edge = shade("#3e624c", "#2e494e", dark),
      water = shade("#a2d3d4", "#658ba7", dark);
    c.save();
    c.globalAlpha = 0.38;
    c.strokeStyle = water;
    c.lineWidth = 1;
    for (let w = 0; w < 3; w++) {
      c.beginPath();
      c.ellipse(
        x - 12 - w * 13,
        y + 2,
        48 + w * 11 + Math.sin(time * 2 + w) * 2,
        3 + w,
        0,
        0,
        Math.PI * 2,
      );
      c.stroke();
    }
    c.restore();
    // Water clips the lower half of the animal; eyes and back stay above it.
    c.save();
    c.beginPath();
    c.rect(x - 95, y - 25, 190, 26);
    c.clip();
    ellipse(x - 9, y + 3, 40, 10, green);
    tri(x - 36, y, x - 78, y + 4, x - 32, y + 10, green);
    ellipse(x + 36, y + 1, 27, 7, green);
    for (let s = 0; s < 6; s++)
      tri(
        x - 37 + s * 10,
        y - 3,
        x - 32 + s * 10,
        y - 10 + (s % 2) * 2,
        x - 27 + s * 10,
        y - 3,
        edge,
      );
    circle(x + 25, y - 6, 4, green);
    circle(x + 26, y - 7, 1.4, shade("#d9c36f", "#c4b77f", dark));
    circle(x + 26, y - 7, 0.7, "#203b39");
    circle(x + 55, y - 3, 1.1, edge);
    line(x + 24, y, x + 59, y, 1, edge);
    c.restore();
    line(x - 55, y + 1, x + 57, y + 1, 1, shade("#5eaaa9", "#42667d", dark));
  }
}
function mosquitoes(dark: number, time: number, travel: number) {
  for (let group = 0; group < 3; group++) {
    const center = mod(240 + group * 430 - travel * 0.08, W + 250) - 100;
    for (let i = 0; i < 5; i++) {
      const x = center + Math.sin(time * (2.1 + i * 0.13) + i * 2) * 22,
        y = G - 38 - group * 12 + Math.cos(time * (2.7 + i * 0.11) + i) * 11;
      c.save();
      c.globalAlpha = 0.45;
      line(x - 2, y - 1, x + 2, y + 1, 0.6, shade("#d4e9df", "#8fa6ba", dark));
      circle(x, y, 0.8, shade("#465a4a", "#bbc5b2", dark));
      c.restore();
    }
  }
}
function frogs(dark: number, time: number, travel: number) {
  for (let i = 0; i < 2; i++) {
    const cycle = mod(time + i * 0.83, 2.4),
      u = Math.min(1, cycle / 0.65);
    const jump = cycle < 0.65 ? 4 * u * (1 - u) * (22 + i * 5) : 0;
    const x = mod(370 + i * 980 - travel + time * 32, W + 1150) - 90 + u * 35;
    if (x < -30 || x > W + 30) continue;
    const green = shade(i ? "#98b85b" : "#76a958", "#52765d", dark),
      leg = shade("#568547", "#3a5c4b", dark);
    ellipse(x, G + 2, 10 - jump * 0.1, 2, "#294b3b33");
    c.save();
    c.translate(x, G - 5 - jump);
    const stretch = jump > 5 ? 8 : 3;
    line(-4, 2, -9 - stretch, 4 + stretch * 0.4, 3, leg);
    line(3, 2, 7 + stretch * 0.5, 5, 2.5, leg);
    ellipse(0, 0, 8, 5, green);
    ellipse(6, -1, 5, 3.5, green);
    circle(5, -5, 2.5, green);
    circle(8, -5, 2.5, green);
    circle(6, -5, 1, "#293c35");
    circle(9, -5, 1, "#293c35");
    line(6, 2, 10, 1, 1, leg);
    c.restore();
  }
}
export function riverLife(dark: number, time: number, travel: number) {
  crocodiles(dark, time, travel);
  jumpingFish(dark, time, travel);
  mosquitoes(dark, time, travel);
  frogs(dark, time, travel);
}