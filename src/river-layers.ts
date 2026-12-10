import { G } from "./config";
export const RIVER_FRONT_WATER_Y = G + 16;

/** Shared painter order for both renderers; larger depth means nearer the viewer. */
export const RIVER_LAYERS = {
  forest: [0.01, 0.02, 0.03],
  huts: 0.025,
  bank: 0.033,
  shoreLife: 0.0335,
  reeds: 0.034,
  water: 0.035,
  reflections: 0.0355,
  underwater: 0.0357,
  ripples: 0.036,
  surface: 0.037,
  mist: 0.0395,
  path: 0.04,
  grass: 0.041,
  grassPatches: 0.042,
  frontSurface: 0.043,
  flyingLife: 0.048,
} as const;

/** Waterline, rather than flying body position, determines surface occlusion. */
export function riverSurfaceDepth(waterline: number, detail = 0) {
  return (
    (waterline >= RIVER_FRONT_WATER_Y
      ? RIVER_LAYERS.frontSurface
      : RIVER_LAYERS.surface) +
    Math.max(0, Math.min(130, waterline - (G - 22))) * 0.00001 +
    detail * 0.0000001
  );
}
