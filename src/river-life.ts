import { c, ellipse } from "./graphics";
import { G } from "./config";
import { sampleRiverLife } from "./river-life-motion";
import {
  drawRiverCrocodile,
  drawRiverFish,
  drawRiverFrog,
  drawRiverMosquito,
  drawRiverSplash,
  drawRiverWake,
} from "./river-life-art";

function at(x: number, y: number, draw: () => void, rotation = 0) {
  c.save();
  c.translate(x, y);
  if (rotation) c.rotate(rotation);
  draw();
  c.restore();
}

/** Canvas reference; movement remains shared with the native Phaser renderer. */
export function riverLife(dark: number, time: number, travel: number) {
  const frame = sampleRiverLife(time, travel);
  for (const croc of frame.crocodiles)
    if (croc.visible)
      at(croc.x, croc.y, () => {
        drawRiverWake(frame.wakePhase, dark);
        drawRiverCrocodile(dark);
      });
  frame.fishes.forEach((fish, i) => {
    if (fish.visible)
      at(fish.x, fish.y, () => drawRiverFish(i, dark), fish.rotation);
    for (let j = 0; j < 2; j++) {
      const splash = frame.splashes[i * 2 + j];
      if (splash.visible)
        at(splash.x, splash.y, () => drawRiverSplash(splash.age, dark));
    }
  });
  for (const point of frame.mosquitoes)
    at(point.x, point.y, () => drawRiverMosquito(dark));
  frame.frogs.forEach((frog, i) => {
    if (!frog.visible) return;
    ellipse(frog.x, G + 2, frog.shadowRadius, 2, "#294b3b33");
    at(frog.x, frog.y, () => drawRiverFrog(i, frog.stretch, dark));
  });
}
