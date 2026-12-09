import { W, LEVEL_SECONDS } from "./config";
import { mod } from "./graphics";

export const parallax = (() => {
  const layers: Record<
    string,
    { rate: number; span?: number; margin?: number; global?: boolean }
  > = {
    desertDunes0: { rate: 0.025, span: 630 * 5, margin: 630 },
    desertDunes1: { rate: 0.05, span: 680 * 5, margin: 680 },
    desertDunes2: { rate: 0.075, span: 610 * 5, margin: 610 },
    desertMonuments: { rate: 0.16 },
    desertRelics: { rate: 0.18 },
    desertPatches: { rate: 0.22, span: W + 350, margin: 175 },
    desertRipples: { rate: 0.27, span: W + 130, margin: 65 },
    snowDunes0: { rate: 0.035, span: 710 * 5, margin: 710 },
    snowDunes1: { rate: 0.035 + 0.025, span: 710 * 5, margin: 710 },
    snowTreesFar: { rate: 0.07, span: 1903, margin: 110 },
    snowTreesNear: { rate: 0.145, span: 2032, margin: 130 },
    snowLake: { rate: 0.12 },
    snowCabin: { rate: 0.13 },
    snowGround: { rate: 0.26, span: W + 270, margin: 135 },
    cityShops: { rate: 0.25, span: 6720, margin: 260, global: true },
    cityPotholes: { rate: 1, span: 1680, global: true },
    cityBuildings: { rate: 0.15, span: 3960, margin: 220, global: true },
    cityRoad: { rate: 1, span: 1140, global: true },
    riverTrees: { rate: 0.14, span: 1400, margin: 90, global: true },
    riverForest0: { rate: 0.045, span: 3240, margin: 140, global: true },
    riverForest1: { rate: 0.085, span: 3240, margin: 140, global: true },
    riverForest2: { rate: 0.14, span: 3240, margin: 140, global: true },
    riverGrass: { rate: 1, span: 1058, margin: 40, global: true },
    riverHuts: { rate: 0.11, span: 7000, margin: 220, global: true },
    riverReeds: { rate: 0.16, span: 1920, margin: 60, global: true },
    riverLilies: { rate: 0.35, span: 1900, margin: 40, global: true },
    riverWater: { rate: 0.45, span: 1460, global: true },
    snowGlints: { rate: 0.22, span: W, global: true },
    volcanoPeaks0: { rate: 0.025, span: 3120, margin: 350 },
    volcanoPeaks1: { rate: 0.065, span: 3120, margin: 350 },
    volcanoLava: { rate: 0.12, span: 1320, margin: 100 },
    volcanoRocks: { rate: 0.18, span: 2035, margin: 120 },
    volcanoGround: { rate: 1, span: 1264, margin: 130 },
    volcanoForeground: { rate: 1.1, span: 1680, margin: 100 },
    beachIslands: { rate: 0.025, span: 2240, margin: 160 },
    beachLighthouse: { rate: 0.08, span: 4400, margin: 160 },
    beachWaves: { rate: 0.12, span: 2134, margin: 100 },
    beachSand: { rate: 1, span: 1219, margin: 80 },
    beachShips: { rate: 0.035, span: 3300, margin: 180 },
  };
  let lastTime = NaN,
    lastTravel = NaN,
    localTravel = 0,
    worldTravel = 0;
  const view = {
    x(name: string, seed: number) {
      const layer = layers[name],
        position =
          seed - (layer.global ? worldTravel : localTravel) * layer.rate;
      return layer.span
        ? mod(position, layer.span) - (layer.margin || 0)
        : position;
    },
  };
  function sample(seconds: number, travel: number) {
    if (seconds === lastTime && travel === lastTravel) return view;
    const phase = (seconds % LEVEL_SECONDS) * (60 / LEVEL_SECONDS);
    localTravel = 320 * phase + 11 * phase * phase;
    worldTravel = travel;
    lastTime = seconds;
    lastTravel = travel;
    return view;
  }
  return { sample, layer: (name: string) => layers[name] };
})();
