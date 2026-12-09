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
  pose: 0,
  visible: false,
}));
const heron = { x: 0, y: 0, pose: 0, alpha: 1, visible: false };
const ducks = Array.from({ length: 4 }, () => ({
  x: 0,
  y: 0,
  pose: 0,
  visible: false,
}));
const fireflies = Array.from({ length: 12 }, () => ({ x: 0, y: 0, alpha: 0 }));
const kingfisher = {
  alpha: 1,
  x: 0,
  y: 0,
  pose: 0,
  rotation: 0,
  flipX: false,
  visible: false,
};
const perch = { x: 0, y: G + 52, visible: false };
const turtles = Array.from({ length: 2 }, () => ({
  x: 0,
  y: 0,
  logX: 0,
  logY: 0,
  pose: 0,
  rotation: 0,
  alpha: 1,
  flipX: false,
  visible: false,
  logVisible: false,
}));
const visitorSplashes = Array.from({ length: 4 }, () => ({
  x: 0,
  y: 0,
  age: 0,
  visible: false,
}));
const frame = {
  crocodiles,
  fishes,
  splashes,
  mosquitoes,
  frogs,
  heron,
  ducks,
  fireflies,
  kingfisher,
  perch,
  turtles,
  visitorSplashes,
  wakePhase: 0,
};
let lastTime = NaN,
  lastTravel = NaN;

/** Shared decorative motion. Reuses buffers and never registers colliders. */
export function sampleRiverLife(time: number, travel: number) {
  if (time === lastTime && travel === lastTravel) return frame;
  frame.wakePhase = mod(time * 2, Math.PI * 2);
  // A single bird watches, dives, brings back a fish, then leaves a long quiet gap.
  const hunt = mod(time + 4, 40);
  // Wrap anchors only while the entire flight corridor is outside the viewport.
  perch.x = mod(2340 - travel * 0.16, 4000) - 1800;
  perch.visible = perch.x >= -90 && perch.x <= W + 90;
  kingfisher.x = perch.x + 20;
  kingfisher.y = perch.y - 92;
  kingfisher.pose = hunt >= 14.3 ? 1 : 0;
  kingfisher.rotation = 0;
  kingfisher.flipX = false;
  kingfisher.alpha = 1;
  kingfisher.visible = hunt < 28 && !(hunt >= 12.8 && hunt < 13);
  const flap = Math.floor(time * 12) % 4;
  if (hunt < 1.4) {
    const u = hunt / 1.4,
      ease = u * u * (3 - 2 * u);
    kingfisher.x -= (1 - ease) * Math.max(W + 140, perch.x + 80);
    kingfisher.y -= (1 - ease) * 90;
    kingfisher.alpha =
      Math.min(1, hunt / 0.3) *
      Math.max(
        0,
        Math.min(1, (perch.x + 120) / 180, (W + 120 - perch.x) / 180),
      );
    kingfisher.pose = 2 + flap;
  } else if (hunt >= 12 && hunt < 12.8) {
    const u = (hunt - 12) / 0.8;
    kingfisher.x += 80 * u;
    kingfisher.y += 92 * u * u;
    kingfisher.rotation = Math.atan2(184 * u, 80);
    kingfisher.pose = 2 + flap;
  } else if (hunt >= 13 && hunt < 14.3) {
    const u = (hunt - 13) / 1.3,
      rise = u * u * (3 - 2 * u);
    kingfisher.x += 80 * (1 - rise);
    kingfisher.y += 92 * (1 - rise);
    kingfisher.flipX = true;
    kingfisher.rotation = 0.7 * Math.sin(u * Math.PI);
    kingfisher.pose = 6 + flap;
  } else if (hunt >= 20 && hunt < 28) {
    const flight = hunt - 20;
    kingfisher.x += flight * 200;
    kingfisher.y -= flight * 55;
    kingfisher.rotation = -0.32;
    kingfisher.pose = 6 + flap;
  }
  kingfisher.visible &&=
    kingfisher.x >= -50 &&
    kingfisher.x <= W + 50 &&
    kingfisher.y >= -50 &&
    kingfisher.alpha > 0.001;
  for (let i = 0; i < 2; i++) {
    const splash = visitorSplashes[i];
    splash.x = perch.x + 100;
    splash.y = perch.y;
    splash.age = (hunt - (i ? 13 : 12.8)) / 0.65;
    splash.visible = perch.visible && splash.age >= 0 && splash.age < 1;
    const turtle = turtles[i],
      cycle = mod(time + i * 14, 40);
    turtle.logX = mod(525 + i * 930 - travel * 0.18, 2600) - 260;
    turtle.logY = G + 62 + i * 18;
    turtle.logVisible = turtle.logX >= -90 && turtle.logX <= W + 90;
    const slide = Math.max(0, Math.min(1, (cycle - 21) / 2.2));
    const swim = Math.max(0, cycle - 23.2);
    turtle.x = turtle.logX + slide * slide * 45 + swim * 12;
    turtle.y =
      turtle.logY -
      6 +
      slide * slide * 7 +
      (swim > 0 ? Math.sin(time * 2 + i) * Math.min(1, swim / 0.3) : 0);
    turtle.rotation = slide * 0.28 * Math.max(0, 1 - swim / 0.3);
    turtle.pose = Math.round(Math.max(0, (slide - 0.7) / 0.3) * 4);
    turtle.flipX = false;
    turtle.alpha = cycle < 28 ? 1 : Math.max(0, 1 - (cycle - 28) / 2);
    if (cycle >= 32 && cycle < 37) {
      const u = (cycle - 32) / 5,
        ease = u * u * (3 - 2 * u);
      turtle.x = turtle.logX + 45 + (1 - ease) * 82;
      turtle.y =
        turtle.logY +
        1 +
        Math.sin(time * 2 + i) * Math.min(1, (37 - cycle) / 0.3);
      turtle.rotation = 0;
      turtle.pose = 4;
      turtle.flipX = true;
      turtle.alpha = Math.min(1, cycle - 32);
    } else if (cycle >= 37) {
      const u = (cycle - 37) / 3,
        ease = u * u * (3 - 2 * u);
      turtle.x = turtle.logX + (1 - ease) * 45;
      turtle.y = turtle.logY + 1 - ease * 7;
      turtle.rotation = -Math.sin(u * Math.PI) * 0.2;
      turtle.pose = Math.round((1 - ease) * 4);
      turtle.flipX = true;
      turtle.alpha = 1;
    }
    turtle.visible =
      (cycle < 30 || cycle >= 32) &&
      turtle.x >= -45 &&
      turtle.x <= W + 45 &&
      turtle.alpha > 0;
    const entry = visitorSplashes[i + 2];
    entry.x = turtle.logX + 45;
    entry.y = turtle.logY + 1;
    entry.age = (cycle - 23.2) / 0.65;
    entry.visible = turtle.logVisible && entry.age >= 0 && entry.age < 1;
  }
  const birdCycle = mod(time + 7, 38);
  const birdBase = mod(3210 - travel * 0.14, 6000) - 2460;
  heron.x = birdBase;
  heron.y = G - 21;
  heron.pose = 0;
  heron.alpha = 1;
  if (birdCycle < 3) {
    const u = birdCycle / 3,
      ease = u * u * (3 - 2 * u);
    heron.x -= (1 - ease) * (W + 140);
    heron.alpha =
      Math.min(1, birdCycle / 0.3) *
      Math.max(
        0,
        Math.min(1, (birdBase + 120) / 180, (W + 120 - birdBase) / 180),
      );
    heron.y -= (1 - ease) * 110;
    heron.pose =
      u < 0.7
        ? 5 + (Math.floor(time * 12) % 8)
        : Math.max(0, 4 - Math.floor(((u - 0.7) / 0.3) * 5));
  } else if (birdCycle >= 26 && birdCycle < 27) {
    const u = birdCycle - 26,
      ease = u * u * (3 - 2 * u);
    heron.x += ease * 40;
    heron.y -= ease * 12;
    heron.pose = 1 + Math.min(3, Math.floor(u * 4));
  } else if (birdCycle >= 27) {
    const flight = birdCycle - 27;
    heron.x += 40 + flight * flight * 22;
    heron.y -= 12 + (1 - Math.exp(-flight * 0.6)) * 140;
    heron.pose = 5 + (Math.floor(time * 12) % 8);
  }
  heron.visible =
    birdCycle < 37 &&
    heron.x >= -60 &&
    heron.x <= W + 60 &&
    heron.alpha > 0.001;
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
      hopAge = time + i * 0.83,
      completed = Math.floor(hopAge / 2.4),
      cycle = hopAge - completed * 2.4,
      jumpU = Math.max(0, Math.min(1, (cycle - 0.12) / 0.65));
    const jump = 4 * jumpU * (1 - jumpU) * (22 + i * 5);
    // Completed hops accumulate instead of resetting the animal 35px backward.
    const progress = completed * 35 + jumpU * 35;
    frog.x = mod(370 + i * 980 - travel + progress, W + 1150) - 90;
    frog.y = G - 7 - jump;
    frog.visible = frog.x >= -30 && frog.x <= W + 30;
    frog.shadowRadius = 10 - jump * 0.1;
    frog.stretch = jump > 5 ? 8 : 3;
    frog.pose =
      cycle < 0.12
        ? 1
        : cycle < 0.22
          ? 2
          : cycle < 0.48
            ? 3
            : cycle < 0.77
              ? 4
              : cycle < 0.9
                ? 5
                : 0;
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
