import { city } from "./city";
import { game } from "./state";
import { desertLandscape } from "./desert";
import { snowLandscape } from "./snow";
import { riverLandscape } from "./river";
import type { WeatherFrame } from "./types";

export function landscape(dark: number, weather: WeatherFrame | null = null) {
  if (game.world === 0) desertLandscape(dark);
  if (game.world === 1) snowLandscape(dark);
  if (game.world === 2)
    city.landscape(dark, game.elapsed % 60, game.clock, game.distance);
  if (game.world === 3)
    riverLandscape(dark, game.elapsed % 60, game.clock, game.distance, weather);
}
