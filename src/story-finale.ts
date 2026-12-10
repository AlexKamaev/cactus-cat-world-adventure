import { G, W, H } from "./config";
import { c, mod, createLinearGradientCache } from "./graphics";

export const storyExplosions = Array.from({ length: 8 }, (_, frame) => {
  const image = document.createElement("canvas");
  image.width = 128;
  image.height = 160;
  const x = image.getContext("2d")!;
  const glow = x.createRadialGradient(64, 100, 3, 64, 100, 64);
  glow.addColorStop(0, "#ffe1a6dd");
  glow.addColorStop(0.4, "#f7792888");
  glow.addColorStop(1, "#ff461000");
  x.fillStyle = glow;
  x.fillRect(0, 0, 128, 160);
  for (let i = 0; i < 5; i++) {
    x.fillStyle = ["#ea602c", "#f99e38", "#ffe0a0"][(i + frame) % 3];
    x.beginPath();
    x.ellipse(
      35 + i * 15,
      115 - (i % 2) * 17,
      12 + (i % 3) * 3,
      24 + ((frame + i) % 4) * 8,
      (i - 2) * 0.15,
      0,
      Math.PI * 2,
    );
    x.fill();
  }
  return image;
});
/** Render after the world grade: explosions and the cat are the only colored actors. */
export function drawWarExplosions(time: number) {
  c.save();
  for (let i = 0; i < 4; i++) {
    const phase = mod(time * 0.35 + i * 0.24, 1);
    c.globalAlpha = Math.sin(phase * Math.PI) * 0.9;
    c.drawImage(
      storyExplosions[Math.floor(phase * 8) % 8],
      225 + i * 211,
      G - 160,
    );
  }
  c.restore();
}
const cemeterySky = createLinearGradientCache(0, 0, 0, H, [0, 1]);
const cross = new Path2D();
cross.rect(-5, -76, 10, 76);
cross.rect(-25, -60, 50, 9);
const tomb = new Path2D();
tomb.moveTo(-14, 0);
tomb.lineTo(-14, -33);
tomb.quadraticCurveTo(0, -50, 14, -33);
tomb.lineTo(14, 0);
tomb.closePath();
export function drawCemetery(distance: number) {
  c.fillStyle = cemeterySky(c, ["#292929", "#9b9b9b"]);
  c.fillRect(0, 0, W, H);
  c.fillStyle = "#737373";
  c.beginPath();
  c.moveTo(0, G - 7);
  c.quadraticCurveTo(240, G - 80, 520, G - 18);
  c.quadraticCurveTo(800, G - 70, W, G - 20);
  c.lineTo(W, H);
  c.lineTo(0, H);
  c.fill();
  for (let layer = 0; layer < 3; layer++) {
    const scale = 0.38 + layer * 0.28;
    c.fillStyle = ["#626262", "#484848", "#303030"][layer];
    for (let i = 0; i < 18; i++) {
      const x =
        mod(i * 112 + layer * 41 - distance * (0.15 + layer * 0.3), 2016) - 80;
      if (x < -40 || x > W + 40) continue;
      c.save();
      c.translate(x, G - 36 + layer * 17);
      c.scale(scale, scale);
      c.rotate(((i % 5) - 2) * 0.035);
      c.fill(i % 4 === 0 ? tomb : cross);
      c.restore();
    }
  }
  c.fillStyle = "#666666";
  c.fillRect(0, G, W, H - G);
  c.strokeStyle = "#7d7d7d";
  c.lineWidth = 1;
  c.beginPath();
  for (let i = 0; i < 22; i++) {
    const x = mod(i * 53 - distance, W + 80) - 40;
    c.moveTo(x, G + 36 + (i % 3) * 20);
    c.lineTo(x + 17, G + 35 + (i % 3) * 20);
  }
  c.stroke();
  c.fillStyle = "#33333355";
  c.beginPath();
  c.ellipse(133, G + 3, 38, 5, 0, 0, Math.PI * 2);
  c.fill();
}
