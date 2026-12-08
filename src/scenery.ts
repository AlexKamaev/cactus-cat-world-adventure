import { city } from "./city";
import { parallax } from "./parallax";
import { game } from "./state";
import { desertLandscape } from "./desert";
import { snowLandscape } from "./snow";
import { rect, shade, circle } from "./graphics";
import { G, W } from "./config";

export function landscape(dark: number) {
  const view = parallax.sample(game.elapsed, game.distance);
  if (game.world === 0) desertLandscape(dark);
  if (game.world === 1) snowLandscape(dark);
  if (game.world === 2)
    city.landscape(dark, game.elapsed % 60, game.clock, game.distance);
  if (game.world === 3) {
    for (let i = 0; i < 7; i++) {
      let x = view.x("riverTrees", i * 200);
      rect(x - 6, G - 135, 12, 135, "#775141");
      circle(x, G - 142, 46, shade("#559b60", "#274c4d", dark));
      circle(x + 23, G - 120, 33, shade("#75b875", "#315653", dark));
    }
    rect(0, G - 22, W, 122, shade("#49a9c9", "#294d77", dark));
    for (let i = 0; i < 20; i++)
      rect(
        view.x("riverWater", i * 73),
        395 + (i % 4) * 20,
        35,
        3,
        shade("#a1e9ef", "#527e9d", dark),
      );
    rect(0, G - 5, W, 15, "#6d9e4e");
  }
}
