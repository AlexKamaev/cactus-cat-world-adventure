/** Build-time only: this module is never imported by the game runtime. */
import { withRenderTarget, ellipse, circle, line } from "./graphics";
import { drawCollectibleFish } from "./collectible-fish-art";
import { generateRiverVisitorAtlases } from "./river-visitors-art";
import { generateRiverSceneAtlases } from "./river-scene-art";
import { RIVER_ART_REVISION } from "./river-art-style";
import {
  drawRiverCrocodile,
  drawRiverFish,
  drawRiverMosquito,
  drawRiverSplash,
  drawRiverWake,
} from "./river-life-art";

function atlas(
  name: string,
  width: number,
  height: number,
  rootX: number,
  rootY: number,
  count: number,
  columns: number,
  scale: number,
  draw: (index: number, dark: number) => void,
) {
  const rows = Math.ceil(count / columns),
    source = document.createElement("canvas");
  source.width = width * columns * scale;
  source.height = height * rows * 2 * scale;
  const c = source.getContext("2d")!;
  for (let dark = 0; dark <= 1; dark++)
    for (let i = 0; i < count; i++) {
      c.save();
      c.scale(scale, scale);
      c.translate(
        (i % columns) * width,
        (Math.floor(i / columns) + dark * rows) * height,
      );
      c.beginPath();
      c.rect(0, 0, width, height);
      c.clip();
      c.translate(rootX, rootY);
      withRenderTarget(c, () => draw(i, dark));
      c.restore();
    }
  const frames = Object.fromEntries(
    Array.from({ length: count }, (_, i) => [
      String(i),
      {
        frame: {
          x: (i % columns) * width * scale,
          y: Math.floor(i / columns) * height * scale,
          w: width * scale,
          h: height * scale,
        },
      },
    ]),
  );
  return {
    name,
    artRevision: RIVER_ART_REVISION,
    key: `river-life-${name}`,
    width,
    height,
    rootX,
    rootY,
    count,
    png: source.toDataURL("image/png"),
    atlas: { frames, meta: { size: { w: source.width, h: source.height } } },
  };
}

export function generateRiverLifeAtlases() {
  return [
    ...generateRiverVisitorAtlases(),
    ...generateRiverSceneAtlases(),
    atlas("collectible", 64, 32, 24, 16, 1, 1, 2, () =>
      drawCollectibleFish(true),
    ),
    atlas("landing-grain", 12, 12, 6, 6, 2, 2, 4, (pose) => {
      if (pose) line(-2, 0, 2, 0, 0.6, "#ffffff");
      else circle(0, 0, 3, "#ffffff");
    }),
    atlas("crocodile", 196, 40, 98, 28, 1, 1, 2, (_, dark) =>
      drawRiverCrocodile(dark),
    ),
    atlas("wake", 160, 24, 116, 12, 64, 8, 1, (pose, dark) =>
      drawRiverWake((pose * Math.PI * 2) / 64, dark),
    ),
    atlas("fish", 36, 20, 18, 10, 2, 2, 2, (variant, dark) =>
      drawRiverFish(variant, dark),
    ),
    atlas("splash", 68, 40, 34, 30, 65, 8, 1, (pose, dark) =>
      drawRiverSplash(pose / 64, dark),
    ),
    atlas("mosquito", 8, 6, 4, 3, 1, 1, 2, (_, dark) =>
      drawRiverMosquito(dark),
    ),
    atlas("frog-shadow", 24, 8, 12, 4, 1, 1, 2, () =>
      ellipse(0, 0, 10, 2, "#294b3b33"),
    ),
  ];
}
