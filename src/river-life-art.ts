import { c, line, circle, ellipse, tri, shade } from "./graphics";

/** Local artwork shared by the Canvas reference and immutable Phaser atlases. */
export function drawRiverSplash(age: number, dark: number) {
  const tint = shade("#c3eff1", "#8aaacb", dark);
  c.save();
  c.globalAlpha = (1 - age) * 0.7;
  c.strokeStyle = tint;
  c.lineWidth = 1;
  c.beginPath();
  c.ellipse(0, 0, 4 + age * 25, 1 + age * 5, 0, 0, Math.PI * 2);
  c.stroke();
  for (let i = 0; i < 6; i++) {
    const dx = (i - 2.5) * age * 12,
      dy = -Math.sin(age * Math.PI) * (12 + (i % 3) * 6);
    line(dx, dy, dx - 1, dy - 3, 1.2, tint);
  }
  c.restore();
}
export function drawRiverFish(index: number, dark: number) {
  const body = shade(
    index ? "#d69c6d" : "#74bdc4",
    index ? "#9d8495" : "#598baf",
    dark,
  );
  ellipse(0, 0, 9, 4, body);
  tri(-7, 0, -15, -5, -15, 5, body);
  line(-2, -2, 5, -2, 1, shade("#dce9cf", "#9fadc5", dark));
  circle(5, -1, 1, "#253d50");
}
export function drawRiverWake(phase: number, dark: number) {
  c.save();
  c.globalAlpha = 0.38;
  c.strokeStyle = shade("#a2d3d4", "#658ba7", dark);
  c.lineWidth = 1;
  for (let w = 0; w < 3; w++) {
    c.beginPath();
    c.ellipse(
      -12 - w * 13,
      2,
      48 + w * 11 + Math.sin(phase + w) * 2,
      3 + w,
      0,
      0,
      Math.PI * 2,
    );
    c.stroke();
  }
  c.restore();
}
export function drawRiverCrocodile(dark: number) {
  const green = shade("#64855b", "#405f5c", dark),
    edge = shade("#3e624c", "#2e494e", dark);
  c.save();
  c.beginPath();
  c.rect(-95, -25, 190, 26);
  c.clip();
  ellipse(-9, 3, 40, 10, green);
  tri(-36, 0, -78, 4, -32, 10, green);
  ellipse(36, 1, 27, 7, green);
  for (let s = 0; s < 6; s++)
    tri(
      -37 + s * 10,
      -3,
      -32 + s * 10,
      -10 + (s % 2) * 2,
      -27 + s * 10,
      -3,
      edge,
    );
  circle(25, -6, 4, green);
  circle(26, -7, 1.4, shade("#d9c36f", "#c4b77f", dark));
  circle(26, -7, 0.7, "#203b39");
  circle(55, -3, 1.1, edge);
  line(24, 0, 59, 0, 1, edge);
  c.restore();
  line(-55, 1, 57, 1, 1, shade("#5eaaa9", "#42667d", dark));
}
export function drawRiverMosquito(dark: number) {
  c.save();
  c.globalAlpha = 0.45;
  line(-2, -1, 2, 1, 0.6, shade("#d4e9df", "#8fa6ba", dark));
  circle(0, 0, 0.8, shade("#465a4a", "#bbc5b2", dark));
  c.restore();
}
export function drawRiverFrog(
  index: number,
  stretch: number,
  dark: number,
  pose = 0,
) {
  const green = shade(index ? "#98b85b" : "#76a958", "#52765d", dark),
    leg = shade("#568547", "#3a5c4b", dark);
  c.save();
  if (pose === 1 || pose === 5) {
    c.translate(0, 1.5);
    c.scale(1.08, 0.78);
  }
  if (pose === 3) {
    line(-4, 2, -9, 1, 2.6, leg);
    line(-9, 1, -3, 4, 2.2, leg);
    line(3, 2, 7, 3, 2, leg);
  } else {
    const reach = pose === 2 ? 12 : pose === 4 ? 6 : 3;
    line(-4, 2, -9 - (pose ? reach : stretch), 4 + reach * 0.25, 3, leg);
    line(3, 2, 7 + reach * 0.5, 5, 2.5, leg);
  }
  ellipse(0, 0, 8, 5, green);
  ellipse(6, -1, 5, 3.5, green);
  circle(5, -5, 2.5, green);
  circle(8, -5, 2.5, green);
  circle(6, -5, 1, "#293c35");
  circle(9, -5, 1, "#293c35");
  line(6, 2, 10, 1, 1, leg);
  c.restore();
}
