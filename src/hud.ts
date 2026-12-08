import { c, rect } from "./graphics";
import { game } from "./state";
import { W, H, worlds, TRANSITION_SECONDS } from "./config";

export function text(
  s: string,
  x: number,
  y: number,
  size = 20,
  align: CanvasTextAlign = "left",
  color = "white",
) {
  c.fillStyle = color;
  c.font = "bold " + size + "px system-ui";
  c.textAlign = align;
  c.fillText(s, x, y);
}

export function transitionScene() {
  const level = Math.floor(game.elapsed / 60) + 1;
  rect(0, 0, W, H, "#211b3288");
  rect(170, 130, 620, 210, "#39233df2");
  text(
    "УРОВЕНЬ " + (level - 1) + " ПРОЙДЕН!",
    480,
    172,
    26,
    "center",
    "#ffcf89",
  );
  text("УРОВЕНЬ " + level + " · " + worlds[game.world], 480, 222, 32, "center");
  text(
    worlds[game.previousWorld] + " → " + worlds[game.world],
    480,
    256,
    20,
    "center",
    "#d8c3df",
  );
  text(
    "Начинаем через " +
      Math.ceil(TRANSITION_SECONDS - game.transitionTime) +
      " с",
    480,
    290,
    22,
    "center",
    "#ffcf89",
  );
  rect(280, 310, 400, 8, "#705073");
  rect(
    280,
    310,
    (400 * game.transitionTime) / TRANSITION_SECONDS,
    8,
    "#ffbe70",
  );
}
