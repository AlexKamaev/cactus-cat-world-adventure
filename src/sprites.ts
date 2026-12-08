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
  const air = game.y > 0,
    squash =
      game.landingTime > 0 ? Math.sin((Math.PI * game.landingTime) / 0.18) : 0;
  c.translate(0, 22);
  c.scale(1 + 0.1 * squash, 1 - 0.1 * squash);
  c.translate(0, -22);
  if (air) c.rotate(game.vy > 0 ? -0.035 : 0.025);
  const skin = getCatSkin(game.skin);
  let f = skin.fur,
    d = skin.stripes,
    s =
      game.y === 0 && (game.state === "play" || game.state === "epilogue")
        ? Math.sin((game.clock * game.speed) / 20) *
          (game.state === "epilogue" ? 5 : 12)
        : 0;
  c.strokeStyle = f;
  c.lineWidth = 10;
  c.lineCap = "round";
  c.beginPath();
  c.moveTo(-23, 0);
  c.quadraticCurveTo(-56, 1, -48, -26);
  c.stroke();
  line(-18, 7, air ? -8 : -18 + s, air ? 12 : 21, 10, air ? skin.paws : d);
  line(14, 7, air ? 6 : 14 - s, air ? 12 : 21, 10, air ? skin.paws : d);
  ellipse(0, 0, 30, 22, f);
  circle(22, -18, 23, f);
  tri(3, -31, 4, -58, 22, -35, f);
  tri(27, -35, 43, -55, 44, -18, f);
  tri(8, -35, 8, -49, 18, -36, skin.ears);
  tri(30, -37, 40, -47, 40, -30, skin.ears);
  circle(29, -22, 4, skin.eye);
  circle(30, -23, 1.3, "white");
  circle(41, -11, 3, skin.nose);
  line(-8, -18, -4, -10, 4, d);
  line(0, -18, 4, -11, 4, d);
  if (air) {
    // Folded paws sit on the belly in a slightly darker shade, without an outline.
    for (const x of [-17, 11]) {
      line(x, 8, x - 6, 16, 9, skin.paws);
      ellipse(x - 4, 16, 7, 4, skin.paws);
    }
  } else {
    line(-18, 10, -18 - s, 21, 10, f);
    line(12, 10, 12 + s, 21, 10, f);
  }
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
