import { G, W, DAY_NIGHT_SECONDS } from "./config";
import { c, mod } from "./graphics";
import { drawRiverVisitor } from "./river-visitors-art";

const fish = Array.from({ length: 15 }, () => ({
  x: 0,
  y: 0,
  scale: 1,
  direction: 1,
  alpha: 0,
  pose: 0,
}));
const debris = Array.from({ length: 12 }, () => ({
  x: 0,
  y: 0,
  rotation: 0,
  pose: 0,
}));
const skaters = Array.from({ length: 4 }, () => ({
  x: 0,
  y: 0,
  pose: 0,
  alpha: 0,
}));
const mist = Array.from({ length: 3 }, () => ({ x: 0, y: 0, alpha: 0 }));
const frame = { fish, debris, skaters, mist };

/** Fixed buffers; schools, floating debris and insects never participate in physics. */
export function sampleRiverDetails(
  time: number,
  travel: number,
  elapsed: number,
  dark: number,
) {
  for (let i = 0; i < fish.length; i++) {
    const group = Math.floor(i / 5),
      member = i % 5,
      point = fish[i];
    point.direction = group % 2 ? -1 : 1;
    const center =
      mod(
        260 +
          group * 780 +
          time * (11 + group * 3) * point.direction -
          travel * 0.23,
        2450,
      ) - 140;
    point.x =
      center - member * 25 * point.direction + Math.sin(time * 1.4 + i) * 4;
    point.y = G + 34 + group * 21 + Math.sin(time * 0.75 + member) * 5;
    point.scale = 0.65 + (i % 3) * 0.15;
    point.alpha = (0.2 + (i % 3) * 0.035) * (1 - dark * 0.55);
    point.pose = Math.floor(mod(time * 5 + i, 3));
  }
  for (let i = 0; i < debris.length; i++) {
    const point = debris[i];
    point.x =
      mod(
        110 + i * 174 + time * (7 + (i % 3)) - travel * (0.22 + (i % 3) * 0.04),
        2100,
      ) - 50;
    point.y = G + 20 + (i % 4) * 23 + Math.sin(time * 1.2 + i) * 1.4;
    point.rotation = Math.sin(time * 0.3 + i * 2) * 0.25;
    point.pose = i % 3;
  }
  for (let i = 0; i < skaters.length; i++) {
    const point = skaters[i],
      age = time * 0.8 + i * 0.71,
      completed = Math.floor(age / 3.6),
      cycle = age - completed * 3.6;
    const dart = Math.min(1, cycle / 0.28);
    point.x =
      mod(370 + i * 460 - travel * 0.28 + completed * 24 + dart * 24, 2300) -
      80 +
      Math.sin(time * 0.7 + i) * 10;
    point.y = G + 28 + (i % 3) * 23 + Math.sin(time * 0.45 + i) * 7;
    point.pose = Math.min(3, Math.floor(cycle / 0.3));
    point.alpha = 0.65 * (1 - dark * 0.5);
  }
  const phase = mod(elapsed, DAY_NIGHT_SECONDS * 2) / DAY_NIGHT_SECONDS;
  // Dawn straddles the cycle boundary and fades well before midday.
  const dawn =
    phase >= 1.8
      ? Math.sin((((phase - 1.8) / 0.2) * Math.PI) / 2)
      : phase < 0.28
        ? Math.cos(((phase / 0.28) * Math.PI) / 2)
        : 0;
  for (let i = 0; i < mist.length; i++) {
    const point = mist[i];
    point.x = mod(i * 420 + time * (5 + i) - travel * 0.055, 1500) - 250;
    point.y = G - 19 + i * 11 + Math.sin(time * 0.2 + i) * 3;
    point.alpha = dawn * (0.22 - i * 0.035);
  }
  return frame;
}

function draw(
  name: "underwater" | "debris" | "skater" | "mist",
  x: number,
  y: number,
  pose: number,
  dark: number,
  alpha = 1,
  scaleX = 1,
  scaleY = 1,
  rotation = 0,
) {
  if (x < -400 || x > W + 400 || alpha <= 0) return;
  c.save();
  c.translate(x, y);
  c.rotate(rotation);
  c.scale(scaleX, scaleY);
  c.globalAlpha *= alpha;
  drawRiverVisitor(name, pose, dark);
  c.restore();
}
export function drawRiverWaterDetails(
  dark: number,
  time: number,
  travel: number,
  elapsed: number,
) {
  const frame = sampleRiverDetails(time, travel, elapsed, dark);
  c.save();
  c.beginPath();
  c.rect(0, G - 22, W, 22);
  c.rect(0, G + 16, W, 100);
  c.clip();
  for (const p of frame.fish)
    draw(
      "underwater",
      p.x,
      p.y,
      p.pose,
      dark,
      p.alpha,
      p.scale * p.direction,
      p.scale,
    );
  for (const p of frame.debris)
    draw("debris", p.x, p.y, p.pose, dark, 0.8, 1, 1, p.rotation);
  for (const p of frame.skaters)
    draw("skater", p.x, p.y, p.pose, dark, p.alpha);
  c.restore();
  for (const p of frame.mist) draw("mist", p.x, p.y, 0, dark, p.alpha);
}
