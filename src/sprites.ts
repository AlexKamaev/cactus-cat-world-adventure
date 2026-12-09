import { drawCatArt } from "./cat-art";
import type { Fish } from "./types";
import { c, line, ellipse, circle, tri } from "./graphics";
import { game } from "./state";
import { G } from "./config";
import { getCatSkin } from "./cat-skins";

export function cat() {
  c.save();
  if (game.invulnerable > 0 && Math.floor(game.invulnerable * 10) % 2 === 0)
    c.globalAlpha = 0.3;
  c.translate(133, G - game.y - 22);
  drawCatArt(c, getCatSkin(game.skin), {
    air: game.y > 0,
    rising: game.vy > 0,
    squash:
      game.landingTime > 0 ? Math.sin((Math.PI * game.landingTime) / 0.18) : 0,
    stride:
      game.y === 0 && (game.state === "play" || game.state === "epilogue")
        ? Math.sin((game.clock * game.speed) / 20) *
          (game.state === "epilogue" ? 5 : 12)
        : 0,
  });
  c.restore();
}
export function fish(f: Fish) {
  c.save();
  c.translate(f.x, G - f.h);
  ellipse(0, 0, 17, 10, "#80dfed");
  tri(12, 0, 27, -12, 27, 12, "#4fb3d0");
  circle(-8, -2, 2.3, "#243650");
  line(-1, -5, 4, 0, 2, "#d9ffff");
  c.restore();
}
