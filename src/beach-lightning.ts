import { canvas, c } from "./graphics";
import { W, H } from "./config";

const DURATION_MS = 100;
const bolts = Array.from({ length: 4 }, (_, variant) => {
  const sprite = document.createElement("canvas");
  sprite.width = 224;
  sprite.height = 384;
  const ctx = sprite.getContext("2d")!,
    path = new Path2D();
  const points = Array.from({ length: 9 }, (_, i) => [
    104 + Math.sin(i * 2.3 + variant) * 22 + (i % 2 ? 13 : -8),
    8 + i * 40,
  ]);
  points.forEach(([x, y], i) => (i ? path.lineTo(x, y) : path.moveTo(x, y)));
  for (const branch of [3, 5]) {
    const [x, y] = points[branch],
      direction = (variant + branch) % 2 ? 1 : -1;
    path.moveTo(x, y);
    path.lineTo(x + direction * 28, y + 18);
    path.lineTo(x + direction * 19, y + 31);
    path.lineTo(x + direction * 62, y + 59);
  }
  ctx.lineJoin = ctx.lineCap = "round";
  ctx.shadowColor = "#b5d7ff";
  ctx.shadowBlur = 18;
  ctx.strokeStyle = "#8bbcff80";
  ctx.lineWidth = 8;
  ctx.stroke(path);
  ctx.strokeStyle = "#d8eaff";
  ctx.lineWidth = 3;
  ctx.stroke(path);
  ctx.shadowBlur = 0;
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 1.2;
  ctx.stroke(path);
  return sprite;
});
const snapshot = document.createElement("canvas");
snapshot.width = W;
snapshot.height = H;
const snapshotContext = snapshot.getContext("2d")!;
let seed = crypto.getRandomValues(new Uint32Array(1))[0];
let firstNightPending = true;
const random = () => {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return seed / 4294967296;
};
let night = -1,
  nextStrike = Infinity,
  remaining = 0,
  expiresAt = 0,
  generation = 0;
let timer: ReturnType<typeof setTimeout> | undefined;
let bolt = bolts[0],
  x = 0;
function restore() {
  c.save();
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.globalAlpha = 1;
  c.globalCompositeOperation = "copy";
  c.drawImage(snapshot, 0, 0);
  c.restore();
}
function reset(newRun = false) {
  if (newRun) firstNightPending = true;
  generation++;
  if (timer !== undefined) clearTimeout(timer);
  timer = undefined;
  if (expiresAt > 0) restore();
  night = -1;
  nextStrike = Infinity;
  remaining = 0;
  expiresAt = 0;
}
function draw(eligible: boolean, nightIndex: number, nowMs: number) {
  if (!eligible) {
    // The game has already painted a fresh frame; never restore an older scene here.
    if (timer !== undefined) clearTimeout(timer);
    timer = undefined;
    generation++;
    night = -1;
    remaining = 0;
    nextStrike = Infinity;
    expiresAt = 0;
    return;
  }
  if (night !== nightIndex) {
    night = nightIndex;
    const guaranteed = firstNightPending;
    firstNightPending = false;
    remaining = guaranteed || random() < 0.7 ? (random() < 0.2 ? 2 : 1) : 0;
    nextStrike = nowMs + 2500 + random() * 6000;
  }
  const now = performance.now();
  if (expiresAt > 0 && now >= expiresAt) {
    if (timer !== undefined) clearTimeout(timer);
    timer = undefined;
    expiresAt = 0;
    generation++;
  }
  if (!expiresAt && remaining > 0 && nowMs >= nextStrike) {
    remaining--;
    nextStrike = nowMs + 6500 + random() * 3500;
    bolt = bolts[Math.floor(random() * bolts.length)];
    x = 120 + random() * (W - 440);
    expiresAt = now + DURATION_MS;
    const token = ++generation;
    timer = setTimeout(() => {
      if (token !== generation || expiresAt === 0) return;
      restore();
      expiresAt = 0;
      timer = undefined;
    }, DURATION_MS);
  }
  if (!expiresAt) return;
  // Only rare strikes copy the canvas. Ordinary frames do no bitmap work.
  snapshotContext.drawImage(canvas, 0, 0);
  c.save();
  c.globalAlpha = 0.6;
  c.fillStyle = "#000000";
  c.fillRect(0, 0, W, H);
  c.globalAlpha = 1;
  c.drawImage(bolt, x, 8);
  c.restore();
}
export const beachLightning = { draw, reset };
