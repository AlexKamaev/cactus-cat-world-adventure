import { canvas, c } from "./graphics";
import { W, H } from "./config";
import { audio } from "./audio";
import { dayCycle } from "./day-cycle";

const DURATION_MS = 100;
const intervalScale = Math.min(1, dayCycle.nightDuration / 15);
const bolts = Array.from({ length: 8 }, (_, variant) => {
  const sprite = document.createElement("canvas");
  sprite.width = 224;
  sprite.height = 384;
  const ctx = sprite.getContext("2d")!,
    path = new Path2D();
  const points = Array.from({ length: 9 }, (_, i) => [
    104 +
      Math.sin(i * (1.7 + variant * 0.14) + variant) *
        (16 + (variant % 4) * 4) +
      (i % 2 ? 13 : -8),
    8 + i * 40,
  ]);
  points.forEach(([x, y], i) => (i ? path.lineTo(x, y) : path.moveTo(x, y)));
  const branches = Array.from(
    { length: 1 + (variant % 3) },
    (_, i) => 2 + ((variant + i * 2) % 5),
  );
  for (const branch of branches) {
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
  return { sprite, tipX: points[points.length - 1][0] };
});
const reflection = document.createElement("canvas");
reflection.width = 160;
reflection.height = 48;
const reflectionContext = reflection.getContext("2d")!;
reflectionContext.strokeStyle = "#d3e9ff";
reflectionContext.lineWidth = 1.4;
reflectionContext.shadowColor = "#a2caff";
reflectionContext.shadowBlur = 5;
for (let row = 0; row < 11; row++) {
  const y = 3 + row * 4,
    center = 80 + Math.sin(row * 1.9) * 5,
    width = 4 + row * 2.5;
  reflectionContext.globalAlpha = (1 - row / 12) * 0.8;
  reflectionContext.beginPath();
  reflectionContext.moveTo(center - width, y);
  reflectionContext.quadraticCurveTo(center, y - 1.5, center + width, y);
  reflectionContext.stroke();
}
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
let startedAt = 0;
const cancelThunders = new Set<() => void>();
let availableVariants: number[] = [];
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
  for (const stop of cancelThunders) stop();
  cancelThunders.clear();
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
    if (night !== -1) {
      for (const stop of cancelThunders) stop();
      cancelThunders.clear();
    }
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
    remaining = guaranteed || random() < 0.7 ? 3 + Math.floor(random() * 3) : 0;
    availableVariants = bolts.map((_, index) => index);
    for (let i = availableVariants.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [availableVariants[i], availableVariants[j]] = [
        availableVariants[j],
        availableVariants[i],
      ];
    }
    nextStrike = nowMs + (1000 + random() * 1000) * intervalScale;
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
    nextStrike = nowMs + (1800 + random() * 1200) * intervalScale;
    bolt = bolts[availableVariants.pop()!];
    x = 120 + random() * (W - 440);
    expiresAt = now + DURATION_MS;
    startedAt = now;
    cancelThunders.add(
      audio.thunder(0.45 + random() * 0.75, 0.6 + random() * 0.25),
    );
    const token = ++generation;
    timer = setTimeout(() => {
      if (token !== generation || expiresAt === 0) return;
      restore();
      expiresAt = 0;
      timer = undefined;
    }, DURATION_MS);
  }
  if (!expiresAt) {
    if (remaining > 0 && nextStrike - nowMs <= 30) {
      c.save();
      c.globalAlpha = 0.1 * (1 - Math.max(0, nextStrike - nowMs) / 30);
      c.fillStyle = "#10182a";
      c.fillRect(0, 0, W, H);
      c.restore();
    }
    return;
  }
  // Only rare strikes copy the canvas. Ordinary frames do no bitmap work.
  snapshotContext.drawImage(canvas, 0, 0);
  c.save();
  const age = now - startedAt;
  const intensity =
    age < 20
      ? 1
      : age < 38
        ? 0.08
        : age < 65
          ? 0.65
          : 0.65 * Math.max(0, 1 - (age - 65) / 35);
  c.globalAlpha = 0.23 * intensity;
  c.fillStyle = "#c9e0ff";
  c.fillRect(0, 0, W, H);
  c.globalAlpha = intensity;
  c.drawImage(bolt.sprite, x, 8);
  c.globalAlpha = 0.8 * intensity;
  c.save();
  c.beginPath();
  c.rect(0, 222, W, 158);
  c.clip();
  c.drawImage(reflection, x + bolt.tipX - 80, 336);
  c.restore();
  c.restore();
}
export const beachLightning = { draw, reset };
