/** Build-time artwork only. Runtime loads these immutable PNG atlases. */
import {
  drawRiverCabin,
  drawRiverLily,
  drawRiverReeds,
  drawRiverGrassBlade,
} from "./river";
import { withRenderTarget, shade } from "./graphics";
import { G, H } from "./config";
import { bendForGust } from "./wind";
import { dayCycle } from "./day-cycle";
import { weather } from "./weather";
import { cloudShadowSprite } from "./cloud-shadows";
import { obstacleSystem } from "./obstacles";
import { storyLandmarks, storyHaze } from "./story-scenery";
import { storyBuilding } from "./story-architecture";
import { storyExplosions } from "./story-finale";
import { smokeSprite } from "./smoke-sprite";

function output(
  key: string,
  source: HTMLCanvasElement,
  frames: Record<
    string,
    { frame: { x: number; y: number; w: number; h: number } }
  >,
  width = source.width,
  height = source.height,
) {
  return {
    name: key,
    key,
    width,
    height,
    rootX: 0,
    rootY: 0,
    count: Object.keys(frames).length,
    png: source.toDataURL("image/png"),
    atlas: { frames, meta: { size: { w: source.width, h: source.height } } },
  };
}
function image(key: string, source: HTMLCanvasElement) {
  return output(key, source, {
    "0": { frame: { x: 0, y: 0, w: source.width, h: source.height } },
  });
}
function bake(
  name: string,
  width: number,
  height: number,
  draw: (c: CanvasRenderingContext2D) => void,
) {
  const source = document.createElement("canvas");
  source.width = width;
  source.height = height;
  draw(source.getContext("2d")!);
  return image("river-atmosphere-" + name, source);
}
function atlas(
  name: string,
  width: number,
  height: number,
  count: number,
  columns: number,
  draw: (i: number, dark: number, c: CanvasRenderingContext2D) => void,
) {
  const rows = Math.ceil(count / columns),
    source = document.createElement("canvas");
  source.width = width * columns;
  source.height = height * rows * 2;
  const c = source.getContext("2d")!;
  for (let dark = 0; dark <= 1; dark++)
    for (let i = 0; i < count; i++) {
      c.save();
      c.translate(
        (i % columns) * width,
        (Math.floor(i / columns) + dark * rows) * height,
      );
      c.beginPath();
      c.rect(0, 0, width, height);
      c.clip();
      draw(i, dark, c);
      c.restore();
    }
  const frames = Object.fromEntries(
    Array.from({ length: count }, (_, i) => [
      String(i),
      {
        frame: {
          x: (i % columns) * width,
          y: Math.floor(i / columns) * height,
          w: width,
          h: height,
        },
      },
    ]),
  );
  return output("river-bank-" + name, source, frames, width, height);
}
export function generateRiverSceneAtlases() {
  const assets = [
    atlas("cabins", 168, 128, 2, 2, (index, dark, c) => {
      c.translate(16, 118 - (G - 29));
      withRenderTarget(c, () => drawRiverCabin(0, dark, index));
    }),
    atlas("edge", 2, 13, 1, 1, (_, dark, c) => {
      c.fillStyle = shade("#7a9958", "#3f5b54", dark);
      c.fillRect(0, 0, 2, 13);
    }),
    atlas("lilies", 36, 24, 18, 6, (index, dark, c) => {
      c.translate(17, 13);
      // Six opening poses for each of pink, white and plain leaves.
      const variant = Math.floor(index / 6),
        opening = (index % 6) / 5;
      withRenderTarget(c, () =>
        drawRiverLily(dark, variant === 0 ? 0 : variant === 1 ? 3 : 1, opening),
      );
    }),
    atlas("reeds", 80, 72, 192, 16, (index, dark, c) => {
      const variant = Math.floor(index / 48),
        gust = 0.5 + Math.floor((index % 48) / 16),
        phase = index % 16;
      c.translate(24, 68 - (G - 19));
      withRenderTarget(c, () =>
        drawRiverReeds(
          0,
          dark,
          variant,
          (phase * Math.PI * 2) / 16,
          gust,
          bendForGust(gust),
        ),
      );
    }),
    atlas("strip", 2, 16, 1, 1, (_, dark, c) => {
      c.fillStyle = shade("#577943", "#304b41", dark);
      c.fillRect(0, 0, 2, 13);
      c.fillStyle = shade("#776c47", "#424e49", dark);
      c.fillRect(0, 11, 2, 5);
      c.fillStyle = shade("#6c9848", "#365849", dark);
      c.fillRect(0, 0, 2, 4);
    }),
    atlas("grass", 24, 18, 390, 26, (index, dark, c) => {
      const variant = Math.floor(index / 65),
        sway = -4 + (index % 65) / 8;
      c.translate(12, 12);
      withRenderTarget(c, () => drawRiverGrassBlade(variant, dark, sway));
    }),
    atlas("patch", 12, 4, 1, 1, (_, dark, c) => {
      c.fillStyle = shade("#91b962", "#537664", dark);
      c.beginPath();
      c.ellipse(6, 2, 4, 1, 0, 0, Math.PI * 2);
      c.fill();
    }),
    bake("white", 2, 2, (c) => {
      c.fillStyle = "#ffffff";
      c.fillRect(0, 0, 2, 2);
    }),
    bake("sun", 268, 268, (c) => {
      c.scale(2, 2);
      dayCycle.drawSun(c, { x: 67, y: 67, opacity: 1 });
    }),
    bake("moon", 120, 120, (c) => {
      c.scale(2, 2);
      dayCycle.drawMoon(c, { x: 30, y: 30, opacity: 1 });
    }),
    bake("stars", 160, 128, (c) => {
      c.fillStyle = "#fff5dc";
      dayCycle.stars.forEach((star, i) => {
        c.beginPath();
        c.arc(
          (i % 10) * 16 + 8,
          Math.floor(i / 10) * 16 + 8,
          1.4 * 2,
          0,
          Math.PI * 2,
        );
        c.fill();
      });
    }),
    bake("meteor", 220, 120, (c) => {
      c.scale(2, 2);
      const trail = c.createLinearGradient(10, 10, 95, 40);
      trail.addColorStop(0, "#c6ddff00");
      trail.addColorStop(0.65, "#d7eaff88");
      trail.addColorStop(1, "#fff6dc");
      c.shadowColor = "#d7eaff";
      c.shadowBlur = 14;
      c.strokeStyle = trail;
      c.lineWidth = 2;
      c.lineCap = "round";
      c.beginPath();
      c.moveTo(10, 10);
      c.lineTo(95, 40);
      c.stroke();
      c.fillStyle = "#fff6dc";
      c.beginPath();
      c.arc(95, 40, 1.8, 0, Math.PI * 2);
      c.fill();
    }),
    bake("cloud", 460, 920, (c) => {
      for (let dark = 0; dark <= 1; dark++) {
        c.save();
        c.translate(0, dark * 460);
        const gradient = c.createRadialGradient(230, 230, 10, 230, 230, 230);
        gradient.addColorStop(0, weather.rainColors(dark).cloud);
        gradient.addColorStop(1, "#e5bb8000");
        c.fillStyle = gradient;
        c.fillRect(0, 0, 460, 460);
        c.restore();
      }
    }),
    bake("rings", 704, 504, (c) => {
      c.strokeStyle = "#ffffff";
      c.lineWidth = 2;
      for (let i = 0; i <= 136; i++) {
        const radius = (2 + i / 8) * 2;
        c.beginPath();
        c.ellipse(
          (i % 8) * 88 + 44,
          Math.floor(i / 8) * 28 + 14,
          radius,
          radius * 0.23,
          0,
          0,
          Math.PI * 2,
        );
        c.stroke();
      }
    }),
    image("river-atmosphere-shadow", cloudShadowSprite),
    image("river-story-haze", storyHaze),
    image("river-story-smoke", smokeSprite),
    ...Object.entries(storyLandmarks).map(([name, source]) =>
      image("river-story-" + name, source),
    ),
    ...(["renaissance", "modern", "skyscraper", "ancient"] as const).flatMap(
      (kind) =>
        Array.from({ length: kind === "ancient" ? 1 : 3 }, (_, i) =>
          image("river-story-" + kind + "-" + i, storyBuilding(kind, i)),
        ),
    ),
    ...storyExplosions.map((source, i) =>
      image("river-explosion-" + i, source),
    ),
    bake("rain", 8, 128, (c) => {
      c.strokeStyle = "#ffffff";
      c.lineWidth = 4;
      c.lineCap = "round";
      c.beginPath();
      c.moveTo(4, 4);
      c.lineTo(4, 124);
      c.stroke();
    }),
  ];
  // Four sizes and sixteen pulses: animation selects frames without repainting.
  const glint = bake("glint", 1280, 320, (c) => {
    for (let size = 0; size < 4; size++)
      for (let i = 0; i < 16; i++) {
        const radius = 1 + size * (0.8 / 3),
          ray = 6 + radius * 2 + (i / 15) * 2,
          core = radius * 0.6;
        c.save();
        c.translate(i * 80 + 40, size * 80 + 40);
        c.scale(2, 2);
        c.fillStyle = "#fff9e6";
        c.shadowColor = "#dceaff";
        c.shadowBlur = 10;
        c.beginPath();
        c.moveTo(0, -ray);
        c.lineTo(core, -core);
        c.lineTo(ray * 0.85, 0);
        c.lineTo(core, core);
        c.lineTo(0, ray);
        c.lineTo(-core, core);
        c.lineTo(-ray * 0.85, 0);
        c.lineTo(-core, -core);
        c.closePath();
        c.fill();
        c.restore();
      }
  });
  glint.atlas.frames = Object.fromEntries(
    Array.from({ length: 64 }, (_, i) => [
      String(i),
      { frame: { x: (i % 16) * 80, y: Math.floor(i / 16) * 80, w: 80, h: 80 } },
    ]),
  );
  assets.push(glint);
  for (const h of [36, 55, 75, 100, 120])
    for (let variant = 0; variant < 5; variant++) {
      const w = h < 60 ? 18 : 28,
        halfWidth = Math.ceil(w * 1.35 + 8),
        top = h + 8,
        width = halfWidth * 2,
        height = top + 8;
      const shape = { x: 0, w, h, variant };
      const art = atlas(
        "obstacle-" + h + "-" + variant,
        width * 2,
        height * 2,
        1,
        1,
        (_, dark, c) => {
          c.scale(2, 2);
          c.translate(halfWidth, top - G);
          withRenderTarget(c, () =>
            obstacleSystem.drawShape(3, shape, { ...dayCycle.sample(0), dark }),
          );
        },
      );
      assets.push(art);
      const shadow = bake(
        "obstacle-shadow-" + h + "-" + variant,
        width * 2,
        height * 2,
        (c) => {
          c.scale(2, 2);
          c.translate(halfWidth, top - G);
          withRenderTarget(c, () =>
            obstacleSystem.drawShape(3, shape, dayCycle.sample(0), true),
          );
        },
      );
      assets.push(shadow);
    }
  return assets;
}
