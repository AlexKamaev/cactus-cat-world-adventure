import { c, mod } from "./graphics";
import { W, H, G } from "./config";
import { wind } from "./wind";

// Feathered lobes are baked once. Drawing shadows needs at most two images.
const sprite = document.createElement("canvas");
export const cloudShadowSprite = sprite;
sprite.width = 384;
sprite.height = 192;
const ctx = sprite.getContext("2d")!;
for (const [x, y, r] of [
  [65, 96, 72],
  [137, 88, 85],
  [223, 105, 83],
  [304, 93, 68],
]) {
  const gradient = ctx.createRadialGradient(x, y, 4, x, y, r);
  gradient.addColorStop(0, "#17263d66");
  gradient.addColorStop(0.55, "#17263d33");
  gradient.addColorStop(1, "#17263d00");
  ctx.fillStyle = gradient;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
}
export function drawCloudShadows(dark: number, time: number, travel: number) {
  c.save();
  c.beginPath();
  c.rect(0, G - 60, W, H - G + 60);
  c.clip();
  c.globalAlpha = 0.17 * (1 - dark) + 0.02 * dark;
  for (let i = 0; i < 2; i++) {
    const width = 570 + i * 110,
      x =
        mod(
          i * 1980 - travel * 0.12 - wind.current.windTime * (21 + i * 3),
          W + 3000,
        ) - 700;
    if (x + width < 0 || x > W) continue;
    c.drawImage(
      sprite,
      x,
      G - 29 + i * 28 + Math.sin(time * 0.1 + i) * 3,
      width,
      94 + i * 17,
    );
  }
  c.restore();
}
