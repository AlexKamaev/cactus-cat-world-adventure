import { city } from "./city";
import { game } from "./state";
import { desertLandscape } from "./desert";
import { snowLandscape } from "./snow";
import { riverLandscape } from "./river";
import type { WeatherFrame } from "./types";
import { volcanoLandscape } from "./volcano";
import { worldDefinitions, LEVEL_SECONDS, type WorldId } from "./config";
import { beachLandscape } from "./beach";
import { civilization } from "./civilization";
import { storyCityTerrain } from "./story-architecture";

const scenes: Record<
  WorldId,
  (
    dark: number,
    weather: WeatherFrame | null,
    riverTrees: boolean,
    reflections?: () => void,
  ) => void
> = {
  desert: (dark) => desertLandscape(dark, !civilization.enabled),
  snow: (dark) =>
    snowLandscape(dark, !civilization.enabled || civilization.current.cabins),
  city: (dark) =>
    civilization.enabled
      ? storyCityTerrain(dark, game.clock, game.distance)
      : city.landscape(
          dark,
          game.elapsed % LEVEL_SECONDS,
          game.clock,
          game.distance,
        ),
  river: (dark, weather, riverTrees, reflections) =>
    riverLandscape(
      dark,
      game.elapsed % LEVEL_SECONDS,
      game.clock,
      game.distance,
      weather,
      !civilization.enabled || civilization.current.cabins,
      riverTrees,
      reflections,
    ),
  volcano: (dark) =>
    volcanoLandscape(
      dark,
      game.elapsed % LEVEL_SECONDS,
      game.clock,
      game.distance,
    ),
  beach: (dark) =>
    beachLandscape(
      dark,
      game.elapsed % LEVEL_SECONDS,
      game.clock,
      game.distance,
      civilization.enabled ? civilization.current : undefined,
    ),
};

export function landscape(
  dark: number,
  weather: WeatherFrame | null = null,
  riverTrees = true,
  reflections?: () => void,
) {
  scenes[worldDefinitions[game.world].id](
    dark,
    weather,
    riverTrees,
    reflections,
  );
}
