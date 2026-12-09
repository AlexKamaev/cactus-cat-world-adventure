import { getCatSkin, type CatSkinId } from "./cat-skins";
import { drawCatArt, type CatPose } from "./cat-art";
import type { GameState } from "./types";
import { mod } from "./graphics";

export const CAT_CELL = {
  width: 128,
  height: 112,
  bodyX: 64,
  bodyY: 70,
  feetY: 92,
  resolution: 2,
} as const;
const RUN_FRAMES = 16,
  WALK_FRAMES = 12,
  LAND_FRAMES = 7;
const neutral: CatPose = { air: false, rising: false, stride: 0, squash: 0 };
export function bakeCatAtlas(skinId: CatSkinId) {
  const frames: Array<{ name: string; pose: CatPose }> = [
    { name: "idle", pose: neutral },
    { name: "rise", pose: { ...neutral, air: true, rising: true } },
    { name: "fall", pose: { ...neutral, air: true } },
  ];
  for (const [name, count, amplitude] of [
    ["run", RUN_FRAMES, 12],
    ["walk", WALK_FRAMES, 5],
  ] as const)
    for (let i = 0; i < count; i++)
      frames.push({
        name: `${name}-${i}`,
        pose: {
          ...neutral,
          stride: Math.sin((i / count) * Math.PI * 2) * amplitude,
        },
      });
  for (let i = 0; i < LAND_FRAMES; i++)
    frames.push({
      name: `land-${i}`,
      pose: { ...neutral, squash: Math.sin((i / (LAND_FRAMES - 1)) * Math.PI) },
    });
  const columns = 8,
    { width, height, resolution } = CAT_CELL;
  const canvas = document.createElement("canvas");
  canvas.width = columns * width * resolution;
  canvas.height = Math.ceil(frames.length / columns) * height * resolution;
  const ctx = canvas.getContext("2d")!,
    skin = getCatSkin(skinId);
  frames.forEach(({ pose }, index) => {
    ctx.save();
    ctx.translate(
      (index % columns) * width * resolution,
      Math.floor(index / columns) * height * resolution,
    );
    ctx.scale(resolution, resolution);
    ctx.translate(CAT_CELL.bodyX, CAT_CELL.bodyY);
    drawCatArt(ctx, skin, pose);
    ctx.restore();
  });
  return {
    canvas,
    frames: frames.map(({ name }, index) => ({
      name,
      x: (index % columns) * width * resolution,
      y: Math.floor(index / columns) * height * resolution,
      width: width * resolution,
      height: height * resolution,
    })),
  };
}
export function catFrame(
  state: Pick<
    GameState,
    "y" | "vy" | "landingTime" | "state" | "clock" | "speed"
  >,
) {
  if (state.y > 0) return state.vy > 0 ? "rise" : "fall";
  if (state.landingTime > 0) {
    const progress = 1 - Math.max(0, Math.min(1, state.landingTime / 0.18));
    return `land-${Math.round(progress * (LAND_FRAMES - 1))}`;
  }
  if (state.state !== "play" && state.state !== "epilogue") return "idle";
  const walking = state.state === "epilogue",
    count = walking ? WALK_FRAMES : RUN_FRAMES;
  const phase =
    mod((state.clock * state.speed) / 20, Math.PI * 2) / (Math.PI * 2);
  return `${walking ? "walk" : "run"}-${Math.round(phase * count) % count}`;
}
