import { G, W } from "./config";
import { c } from "./graphics";
import { civilization } from "./civilization";
import { parallax } from "./parallax";
import { RIVER_LAYERS, riverSurfaceDepth } from "./river-layers";
import { sampleRiverLife } from "./river-life-motion";
import { sampleRiverDetails } from "./river-water-details";
import { drawRiverVisitor } from "./river-visitors-art";
import { drawRiverStatic } from "./river-art-style";
import {
  drawRiverCrocodile,
  drawRiverFish,
  drawRiverSplash,
  drawRiverWake,
} from "./river-life-art";

type Kind =
  | "lily"
  | "duck"
  | "log"
  | "turtle"
  | "perch"
  | "visitorSplash"
  | "wake"
  | "crocodile"
  | "fish"
  | "splash"
  | "debris"
  | "skater";
interface Command {
  kind: Kind;
  index: number;
  x: number;
  y: number;
  depth: number;
}
const pool: Command[] = Array.from({ length: 80 }, () => ({
  kind: "lily",
  index: 0,
  x: 0,
  y: 0,
  depth: 0,
}));
const commands: Command[] = [];
const byDepth = (a: Command, b: Command) => a.depth - b.depth;

/** Fixed command pool interleaves plants, logs, wakes and animals by their waterline. */
export function drawRiverSurface(
  dark: number,
  time: number,
  travel: number,
  elapsed: number,
  paintLily: (dark: number, index: number) => void,
  paintPlatform?: () => void,
) {
  const life = sampleRiverLife(time, travel),
    details = sampleRiverDetails(time, travel, elapsed, dark);
  const view = parallax.sample(elapsed, travel),
    daylight = Math.max(0, Math.min(1, (0.7 - dark) / 0.2));
  let count = 0;
  function add(
    kind: Kind,
    index: number,
    x: number,
    y: number,
    waterline = y,
    detail = 0,
  ) {
    if (x < -120 || x > W + 120) return;
    const command = pool[count];
    command.kind = kind;
    command.index = index;
    command.x = x;
    command.y = y;
    command.depth = riverSurfaceDepth(waterline, detail);
    commands[count++] = command;
  }
  for (let i = 0; i < 10; i++)
    add(
      "lily",
      i,
      view.x("riverLilies", i * 190),
      G + 18 + (i % 4) * 21 + Math.sin(time * 1.9 + i) * 0.9,
    );
  life.ducks.forEach((p, i) => {
    if (p.visible) add("duck", i, p.x, p.y);
  });
  if (!civilization.enabled) {
    if (life.perch.visible) add("perch", 0, life.perch.x, life.perch.y);
    life.turtles.forEach((p, i) => {
      if (p.logVisible) add("log", i, p.logX, p.logY);
      if (p.visible && daylight > 0)
        add("turtle", i, p.x, p.y, Math.max(p.logY, p.y), 2);
    });
    life.visitorSplashes.forEach((p, i) => {
      if (p.visible && daylight > 0) add("visitorSplash", i, p.x, p.y, p.y, 3);
    });
  }
  life.crocodiles.forEach((p, i) => {
    if (p.visible) {
      add("wake", i, p.x, p.y);
      add("crocodile", i, p.x, p.y, p.y, 1);
    }
  });
  life.fishes.forEach((p, i) => {
    if (p.visible) add("fish", i, p.x, p.y, G + 43 + i * 32, 2);
  });
  life.splashes.forEach((p, i) => {
    if (p.visible) add("splash", i, p.x, p.y, p.y, 3);
  });
  details.debris.forEach((p, i) => add("debris", i, p.x, p.y));
  details.skaters.forEach((p, i) => add("skater", i, p.x, p.y));
  commands.length = count;
  commands.sort(byDepth);
  let platformPainted = false;
  for (const command of commands) {
    if (!platformPainted && command.depth > RIVER_LAYERS.path) {
      paintPlatform?.();
      platformPainted = true;
    }
    const { kind, index, x, y } = command;
    c.save();
    c.translate(x, y);
    switch (kind) {
      case "lily":
        c.rotate(Math.sin(time * 0.65 + index) * 0.04);
        paintLily(dark, index);
        break;
      case "duck":
        drawRiverVisitor("duck", life.ducks[index].pose, dark);
        break;
      case "perch":
        drawRiverVisitor("kingfisher-perch", 0, dark);
        break;
      case "log":
        drawRiverVisitor("turtle-log", 0, dark);
        break;
      case "turtle": {
        const p = life.turtles[index];
        c.globalAlpha *= p.alpha * daylight;
        c.rotate(p.rotation);
        if (p.flipX) c.scale(-1, 1);
        drawRiverVisitor("turtle", p.pose, dark);
        break;
      }
      case "visitorSplash":
        c.globalAlpha *= daylight;
        drawRiverSplash(life.visitorSplashes[index].age, dark);
        break;
      case "wake":
        drawRiverWake(life.wakePhase, dark);
        break;
      case "crocodile":
        drawRiverStatic("crocodile", 196, 40, 98, 28, dark, drawRiverCrocodile);
        break;
      case "fish":
        c.rotate(life.fishes[index].rotation);
        drawRiverStatic(`fish-${index}`, 36, 20, 18, 10, dark, (light) =>
          drawRiverFish(index, light),
        );
        break;
      case "splash":
        drawRiverSplash(life.splashes[index].age, dark);
        break;
      case "debris":
        c.globalAlpha *= 0.8;
        c.rotate(details.debris[index].rotation);
        drawRiverVisitor("debris", details.debris[index].pose, dark);
        break;
      case "skater":
        c.globalAlpha *= details.skaters[index].alpha;
        drawRiverVisitor("skater", details.skaters[index].pose, dark);
        break;
    }
    c.restore();
  }
  if (!platformPainted) paintPlatform?.();
}
