import { c } from "./graphics";
import { smokeSprite } from "./smoke-sprite";

// Six bounded plume caches, shared by the far and near copy of each volcano.
// Slow smoke updates at 24 Hz; its cached image is composited every game frame.
const plumes = Array.from({ length: 6 }, () => ({
  canvas: null as HTMLCanvasElement | null,
  step: -1,
}));
export function drawVolcanoSmoke(
  index: number,
  crater: number,
  height: number,
  time: number,
) {
  const entry = plumes[index],
    step = Math.floor(time * 24);
  if (!entry.canvas) {
    entry.canvas = document.createElement("canvas");
    entry.canvas.width = 216;
    entry.canvas.height = 240;
  }
  if (entry.step !== step) {
    const ctx = entry.canvas.getContext("2d")!,
      now = step / 24;
    ctx.clearRect(0, 0, 216, 240);
    for (let puff = 0; puff < 16; puff++) {
      const rise = (now * 0.065 + puff / 16 + index * 0.13) % 1,
        size = 11 + rise * 46;
      const x =
        35 +
        rise * (53 + index * 5) +
        Math.sin(now * 0.45 + puff * 2.1) * rise * 12;
      const y = 220 - 4 - rise * 147;
      ctx.globalAlpha = Math.min(1, rise * 9) * (1 - rise) * 0.72;
      ctx.drawImage(
        smokeSprite,
        x - size * 1.3,
        y - size,
        size * 2.6,
        size * 2,
      );
    }
    entry.step = step;
  }
  c.drawImage(entry.canvas, crater - 35, -height - 220);
}
