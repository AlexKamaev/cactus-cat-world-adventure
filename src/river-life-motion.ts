import { mod } from "./graphics";
import { G, W } from "./config";

const crocodiles = Array.from({ length: 2 }, () => ({
  x: 0,
  y: 0,
  visible: false,
}));
const fishes = Array.from({ length: 2 }, () => ({
  x: 0,
  y: 0,
  rotation: 0,
  visible: false,
}));
const splashes = Array.from({ length: 4 }, () => ({
  x: 0,
  y: 0,
  age: 0,
  visible: false,
}));
const mosquitoes = Array.from({ length: 15 }, () => ({ x: 0, y: 0 }));
const frogs = Array.from({ length: 2 }, () => ({
  x: 0,
  y: 0,
  shadowRadius: 0,
  stretch: 3,
  visible: false,
}));
const heron = { x: 0, y: 0, pose: 0, visible: false };
const ducks = Array.from({ length: 4 }, () => ({
  x: 0,
  y: 0,
  pose: 0,
  visible: false,
}));
const fireflies = Array.from({ length: 12 }, () => ({ x: 0, y: 0, alpha: 0 }));
const frame = {
  crocodiles,
  fishes,
  splashes,
  mosquitoes,
  frogs,
  heron,
  ducks,
  fireflies,
  wakePhase: 0,
};
let lastTime = NaN,
  lastTravel = NaN;

/** Shared decorative motion. Reuses buffers and never registers colliders. */
export function sampleRiverLife(time: number, travel: number) {
  if (time === lastTime && travel === lastTravel) return frame;
  frame.wakePhase = mod(time * 2, Math.PI * 2);
  const birdCycle = mod(time + 7, 38);
  const flight = Math.max(0, birdCycle - 27);
  heron.x = mod(820 - travel * 0.14, 3400) - 70 + flight * 78;
  heron.y =
    G -
    21 -
    (flight > 0
      ? Math.sin((Math.min(1, flight / 6) * Math.PI) / 2) * 140
      : 0);
  heron.pose = flight > 0 ? 1 + (Math.floor(time * 9) % 8) : 0;
  heron.visible = birdCycle < 33 && heron.x >= -60 && heron.x <= W + 60;
  const familyX = mod(650 + time * 15 - travel * 0.12, 2600) - 100;
  for (let i = 0; i < ducks.length; i++) {
    const duck = ducks[i];
    duck.x = familyX - i * 36;
    duck.y = G + 26 + Math.sin(time * 2.1 - i * 0.8) * 1.3 + (i % 2) * 3;
    duck.pose = i === 0 ? 1 : 2;
    duck.visible = duck.x >= -40 && duck.x <= W + 40;
  }
  for (let i = 0; i < fireflies.length; i++) {
    const point = fireflies[i];
    const center =
      mod(230 + Math.floor(i / 4) * 560 - travel * 0.16, 1850) - 80;
    point.x = center + Math.sin(time * (0.48 + i * 0.017) + i * 2.4) * 38;
    point.y = G - 43 - (i % 4) * 9 + Math.sin(time * 0.8 + i * 1.7) * 12;
    point.alpha =
      Math.pow(Math.max(0, Math.sin(time * (1.3 + i * 0.035) + i * 2.1)), 2) *
      0.85;
  }
  for (let i = 0; i < 2; i++) {
    const croc = crocodiles[i];
    croc.x = mod(i * 950 + time * (18 + i * 6) - travel * 0.1, W + 650) - 320;
    croc.y = G + 52 + i * 22;
    croc.visible = croc.x >= -110 && croc.x <= W + 110;

    const age = mod(time + i * 6.4, 13.5),
      duration = 1.3;
    const start = mod(180 + i * 470 - travel * 0.12, W + 120) - 60;
    const water = G + 43 + i * 32,
      u = age / duration,
      height = 52 + i * 17;
    const fish = fishes[i];
    fish.visible = age < duration;
    fish.x = start + u * 85;
    fish.y = water - 4 * height * u * (1 - u);
    fish.rotation = Math.atan2(-4 * height * (1 - 2 * u), 85) * 0.65;
    const takeoff = splashes[i * 2],
      landing = splashes[i * 2 + 1];
    takeoff.x = start;
    takeoff.y = water;
    takeoff.age = age / 0.2;
    takeoff.visible = age < 0.2;
    landing.x = start + 85;
    landing.y = water;
    landing.age = (age - duration) / 0.65;
    landing.visible = landing.age >= 0 && landing.age <= 1;

    const frog = frogs[i],
      cycle = mod(time + i * 0.83, 2.4),
      jumpU = Math.min(1, cycle / 0.65);
    const jump = cycle < 0.65 ? 4 * jumpU * (1 - jumpU) * (22 + i * 5) : 0;
    frog.x =
      mod(370 + i * 980 - travel + time * 32, W + 1150) - 90 + jumpU * 35;
    frog.y = G - 5 - jump;
    frog.visible = frog.x >= -30 && frog.x <= W + 30;
    frog.shadowRadius = 10 - jump * 0.1;
    frog.stretch = jump > 5 ? 8 : 3;
  }
  for (let group = 0; group < 3; group++) {
    const center = mod(240 + group * 430 - travel * 0.08, W + 250) - 100;
    for (let i = 0; i < 5; i++) {
      const point = mosquitoes[group * 5 + i];
      point.x = center + Math.sin(time * (2.1 + i * 0.13) + i * 2) * 22;
      point.y =
        G - 38 - group * 12 + Math.cos(time * (2.7 + i * 0.11) + i) * 11;
    }
  }
  lastTime = time;
  lastTravel = travel;
  return frame;
}
