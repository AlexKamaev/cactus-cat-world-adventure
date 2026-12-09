import { c, ellipse } from "./graphics";
import { G } from "./config";
import { sampleRiverLife } from "./river-life-motion";
import { drawRiverVisitor } from "./river-visitors-art";
import { civilization } from "./civilization";
import { drawRiverStatic } from "./river-art-style";
import { drawRiverMosquito } from "./river-life-art";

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

/** Standing shore animals sit behind reeds, separately from flying actors. */
export function riverShoreLife(dark: number, time: number, travel: number) {
  const bird = sampleRiverLife(time, travel).heron;
  if (!bird.visible || bird.pose !== 0) return;
  c.save();
  c.globalAlpha *= bird.alpha;
  at(bird.x, bird.y, () => drawRiverVisitor("heron", bird.pose, dark));
  c.restore();
}

/** Water actors are painted by river-surface; airborne and path actors follow the bank. */
export function riverLife(dark: number, time: number, travel: number) {
  const frame = sampleRiverLife(time, travel);
  if (!civilization.enabled) {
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
  if (frame.heron.visible && frame.heron.pose !== 0) {
    c.save();
    c.globalAlpha *= frame.heron.alpha;
    at(frame.heron.x, frame.heron.y, () =>
      drawRiverVisitor("heron", frame.heron.pose, dark),
    );
    c.restore();
  }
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
