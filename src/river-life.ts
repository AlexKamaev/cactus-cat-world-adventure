import { c, ellipse } from "./graphics";
import { G } from "./config";
import { sampleRiverLife } from "./river-life-motion";
import { drawRiverVisitor } from "./river-visitors-art";
import { civilization } from "./civilization";
import { drawRiverStatic } from "./river-art-style";
import {
  drawRiverCrocodile,
  drawRiverFish,
  drawRiverMosquito,
  drawRiverSplash,
  drawRiverWake,
} from "./river-life-art";

function at(
  x: number,
  y: number,
  draw: () => void,
  rotation = 0,
  flipX = false,
) {
  c.save();
  c.translate(x, y);
  if (rotation) c.rotate(rotation);
  if (flipX) c.scale(-1, 1);
  draw();
  c.restore();
}

/** Canvas reference; movement remains shared with the native Phaser renderer. */
export function riverLife(dark: number, time: number, travel: number) {
  const frame = sampleRiverLife(time, travel);
  if (!civilization.enabled) {
    if (frame.perch.visible)
      at(frame.perch.x, frame.perch.y, () =>
        drawRiverVisitor("kingfisher-perch", 0, dark),
      );
    for (const turtle of frame.turtles) {
      if (turtle.logVisible)
        at(turtle.logX, turtle.logY, () =>
          drawRiverVisitor("turtle-log", 0, dark),
        );
      if (turtle.visible && dark < 0.7) {
        c.save();
        c.globalAlpha *= turtle.alpha * Math.min(1, (0.7 - dark) / 0.2);
        at(
          turtle.x,
          turtle.y,
          () => drawRiverVisitor("turtle", turtle.pose, dark),
          turtle.rotation,
          turtle.flipX,
        );
        c.restore();
      }
    }
    for (const splash of frame.visitorSplashes)
      if (splash.visible && dark < 0.7)
        at(splash.x, splash.y, () => drawRiverSplash(splash.age, dark));
    const bird = frame.kingfisher;
    if (bird.visible && dark < 0.7) {
      c.save();
      c.globalAlpha *= Math.min(1, (0.7 - dark) / 0.2) * bird.alpha;
      at(
        bird.x,
        bird.y,
        () => drawRiverVisitor("kingfisher", bird.pose, dark),
        bird.rotation,
        bird.flipX,
      );
      c.restore();
    }
  }
  if (frame.heron.visible) {
    c.save();
    c.globalAlpha *= frame.heron.alpha;
    at(frame.heron.x, frame.heron.y, () =>
      drawRiverVisitor("heron", frame.heron.pose, dark),
    );
    c.restore();
  }
  for (const duck of frame.ducks)
    if (duck.visible)
      at(duck.x, duck.y, () => drawRiverVisitor("duck", duck.pose, dark));
  for (const croc of frame.crocodiles)
    if (croc.visible)
      at(croc.x, croc.y, () => {
        drawRiverWake(frame.wakePhase, dark);
        drawRiverStatic("crocodile", 196, 40, 98, 28, dark, drawRiverCrocodile);
      });
  frame.fishes.forEach((fish, i) => {
    if (fish.visible)
      at(
        fish.x,
        fish.y,
        () =>
          drawRiverStatic(`fish-${i}`, 36, 20, 18, 10, dark, (light) =>
            drawRiverFish(i, light),
          ),
        fish.rotation,
      );
    for (let j = 0; j < 2; j++) {
      const splash = frame.splashes[i * 2 + j];
      if (splash.visible)
        at(splash.x, splash.y, () => drawRiverSplash(splash.age, dark));
    }
  });
  for (const point of frame.mosquitoes)
    at(point.x, point.y, () =>
      drawRiverStatic("mosquito", 8, 6, 4, 3, dark, drawRiverMosquito),
    );
  frame.frogs.forEach((frog, i) => {
    if (!frog.visible) return;
    ellipse(frog.x, G + 2, frog.shadowRadius, 2, "#294b3b33");
    at(frog.x, frog.y, () => drawRiverVisitor("frog", i * 6 + frog.pose, dark));
  });
  const night = Math.max(0, Math.min(1, (dark - 0.2) / 0.6));
  if (night > 0)
    for (const fly of frame.fireflies) {
      c.save();
      c.globalAlpha *= fly.alpha * night;
      at(fly.x, fly.y, () => drawRiverVisitor("firefly", 0, dark));
      c.restore();
    }
}
