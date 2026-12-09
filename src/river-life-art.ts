import {
  c,
  line,
  circle,
  ellipse,
  tri,
  shade,
  withRenderTarget,
} from "./graphics";
import { riverVolume } from "./river-art-style";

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
  ellipse(
    0,
    0,
    9,
    4,
    riverVolume(index ? "#dba36b" : "#65b7bd", "#547f9b", dark, -4, 4),
  );
  tri(-7, 0, -15, -5, -15, 5, body);
  tri(-3, -3, -5, -6, 2, -3, shade("#c1b379", "#6f849b", dark));
  tri(-2, 2, -4, 5, 3, 3, shade("#c4b288", "#788797", dark));
  for (let row = 0; row < 2; row++)
    for (let i = 0; i < 4; i++) {
      const x = -5 + i * 2.4 + row;
      line(
        x,
        -1.7 + row * 2,
        x + 0.7,
        -0.7 + row * 2,
        0.45,
        shade("#d3e1c9", "#8ca9b9", dark),
      );
    }
  line(2, -2, 2, 2, 0.65, shade("#438b99", "#3c6585", dark));
  line(-14, -3, -8, 0, 0.45, shade("#d1d8bb", "#829bac", dark));
  line(-14, 3, -8, 0, 0.45, shade("#d1d8bb", "#829bac", dark));
  line(-2, -2, 5, -2, 1, shade("#dce9cf", "#9fadc5", dark));
  circle(5, -1, 1, "#253d50");
  circle(5.25, -1.3, 0.35, "#edf8e0");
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
  ellipse(-9, 3, 40, 10, riverVolume("#778b51", "#405f5c", dark, -8, 10));
  tri(-36, 0, -78, 4, -32, 10, green);
  ellipse(36, 1, 27, 7, riverVolume("#7e965b", "#4b6760", dark, -7, 7));
  for (let row = 0; row < 2; row++)
    for (let i = 0; i < 10; i++) {
      const x = -40 + i * 8 + row * 3,
        y = -4 + row * 3;
      ellipse(
        x,
        y,
        2.5,
        1.1,
        shade(row ? "#91a66a" : "#536e47", "#36544f", dark),
      );
      line(
        x - 1.5,
        y - 0.7,
        x + 0.5,
        y - 0.7,
        0.45,
        shade("#bdc48b", "#718b79", dark),
      );
    }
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
  line(22, -9, 29, -9, 1.3, shade("#9caa70", "#6f8972", dark));
  circle(26, -7, 1.4, shade("#d9c36f", "#c4b77f", dark));
  circle(26, -7, 0.7, "#203b39");
  line(26, -8, 26, -6, 0.5, "#182e2c");
  circle(55, -3, 1.1, edge);
  line(24, 0, 59, 0, 1, edge);
  for (let i = 0; i < 5; i++) circle(35 + i * 4, -2.6, 0.65, edge);
  c.restore();
  line(-55, 1, 57, 1, 1, shade("#5eaaa9", "#42667d", dark));
}
export function drawRiverMosquito(dark: number) {
  c.save();
  c.globalAlpha = 0.45;
  ellipse(-0.7, -1, 1.5, 0.65, shade("#d3e5de", "#91a8bb", dark));
  ellipse(1.1, -0.7, 1.2, 0.6, shade("#e4eee1", "#9aafbf", dark));
  line(-2, -1, 2, 1, 0.6, shade("#d4e9df", "#8fa6ba", dark));
  circle(0, 0, 0.8, shade("#465a4a", "#bbc5b2", dark));
  line(-1, 0, -2.4, 1.5, 0.35, "#536458");
  line(1, 0, 2.2, 1.6, 0.35, "#536458");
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
  ellipse(
    0,
    0,
    8,
    5,
    riverVolume(index ? "#a1bd58" : "#73a655", "#52765d", dark, -5, 5),
  );
  ellipse(2, 2.2, 5.5, 2.2, shade("#c9ce88", "#7b947a", dark));
  for (let s = 0; s < 5; s++)
    ellipse(
      -5 + s * 2,
      -2 + (s % 2) * 1.6,
      1,
      0.7,
      shade("#4f7f43", "#3c5d50", dark),
    );
  line(-4, -3, 3, -3, 0.65, shade("#c3d385", "#829f79", dark));
  ellipse(6, -1, 5, 3.5, green);
  circle(5, -5, 2.5, green);
  circle(8, -5, 2.5, green);
  circle(6, -5, 1.25, shade("#d7c76e", "#acb386", dark));
  circle(9, -5, 1.25, shade("#d7c76e", "#acb386", dark));
  ellipse(6, -5, 0.9, 0.5, "#293c35");
  ellipse(9, -5, 0.9, 0.5, "#293c35");
  circle(6.2, -5.4, 0.3, "#eef2ce");
  circle(9.2, -5.4, 0.3, "#eef2ce");
  line(6, 2, 10, 1, 1, leg);
  c.restore();
}

export const enhancedRiverArt: Readonly<
  Record<
    string,
    {
      width: number;
      height: number;
      rootX: number;
      rootY: number;
      count: number;
      draw: (pose: number, dark: number) => void;
    }
  >
> = {
  crocodile: {
    width: 196,
    height: 40,
    rootX: 98,
    rootY: 28,
    count: 1,
    draw: (_, dark) => drawRiverCrocodile(dark),
  },
  fish: {
    width: 36,
    height: 20,
    rootX: 18,
    rootY: 10,
    count: 2,
    draw: drawRiverFish,
  },
  mosquito: {
    width: 8,
    height: 6,
    rootX: 4,
    rootY: 3,
    count: 1,
    draw: (_, dark) => drawRiverMosquito(dark),
  },
};

export function createEnhancedRiverSheet(name: string) {
  const art = enhancedRiverArt[name];
  const source = document.createElement("canvas");
  source.width = art.width * art.count * 2;
  source.height = art.height * 4;
  const ctx = source.getContext("2d")!;
  for (let dark = 0; dark <= 1; dark++)
    for (let pose = 0; pose < art.count; pose++) {
      ctx.save();
      ctx.scale(2, 2);
      ctx.translate(
        pose * art.width + art.rootX,
        dark * art.height + art.rootY,
      );
      withRenderTarget(ctx, () => art.draw(pose, dark));
      ctx.restore();
    }
  return source;
}
