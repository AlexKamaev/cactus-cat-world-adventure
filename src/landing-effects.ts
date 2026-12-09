import { c, circle, line, shade } from "./graphics";
import { G } from "./config";
interface Grain {
  x: number;
  y: number;
  vx: number;
  vy: number;
  age: number;
  life: number;
  size: number;
  world: number;
}
const grains: Grain[] = [];
let seed = 74513;
const random = () => {
  seed = (seed * 1664525 + 1013904223) >>> 0;
  return seed / 4294967296;
};
function burst(world: number, impact: number) {
  const strength = Math.max(0.7, Math.min(1.3, impact / 900));
  for (let i = 0; i < (world < 2 ? 28 : 16); i++) {
    grains.push({
      x: 117 + random() * 30,
      y: G + 2,
      vx: (random() - 0.5) * 180 * strength,
      vy: -35 - random() * 100 * strength,
      age: 0,
      life: 0.25 + random() * 0.3,
      size: 0.8 + random() * 1.5,
      world,
    });
  }
}
function update(dt: number, speed: number) {
  for (const grain of grains) {
    grain.age += dt;
    grain.vy += 430 * dt;
    grain.x += (grain.vx - speed * 0.2) * dt;
    grain.y += grain.vy * dt;
  }
  for (let i = grains.length - 1; i >= 0; i--)
    if (grains[i].age >= grains[i].life) grains.splice(i, 1);
}
function color(grain: Readonly<Grain>, dark: number) {
  return grain.world === 1
    ? shade("#f5fcff", "#bed3ef", dark)
    : grain.world === 0 || grain.world === 5
      ? shade("#d2a16b", "#b49a85", dark)
      : grain.world === 4
        ? grain.size < 1.2
          ? "#ef9b60"
          : shade("#857381", "#6d5b70", dark)
        : "#aab0bb";
}
function draw(dark: number) {
  c.save();
  for (const grain of grains) {
    c.globalAlpha = (1 - grain.age / grain.life) * 0.65;
    const tint = color(grain, dark);
    circle(grain.x, grain.y, grain.size, tint);
    if (grain.world === 1)
      line(grain.x - 2, grain.y, grain.x + 2, grain.y, 0.6, tint);
  }
  c.restore();
}
export const landingEffects = {
  burst,
  update,
  draw,
  color,
  get particles(): ReadonlyArray<Readonly<Grain>> {
    return grains;
  },
  reset() {
    grains.length = 0;
  },
  get count() {
    return grains.length;
  },
};
