import { city } from "./city";
import { game } from "./state";
import { desertLandscape } from "./desert";
import { snowLandscape } from "./snow";
import { riverLandscape } from "./river";
import type { WeatherFrame } from "./types";
import { volcanoLandscape } from "./volcano";
import { worldDefinitions, type WorldId } from "./config";
import { beachLandscape } from "./beach";

const scenes: Record<
  WorldId,
  (dark: number, weather: WeatherFrame | null) => void
> = {
  desert: (dark) => desertLandscape(dark),
  snow: (dark) => snowLandscape(dark),
  city: (dark) =>
    city.landscape(dark, game.elapsed % 60, game.clock, game.distance),
  river: (dark, weather) =>
    riverLandscape(dark, game.elapsed % 60, game.clock, game.distance, weather),
  volcano: (dark) =>
    volcanoLandscape(dark, game.elapsed % 60, game.clock, game.distance),
  beach: (dark) =>
    beachLandscape(dark, game.elapsed % 60, game.clock, game.distance),
};

export function landscape(dark: number, weather: WeatherFrame | null = null) {
  scenes[worldDefinitions[game.world].id](dark, weather);
}
