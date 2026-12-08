import { c, rect } from "./graphics";
import { game } from "./state";
import { W, H, TRANSITION_SECONDS } from "./config";

/** Lives and state cues are drawn as shapes, with no text or numbers. */
export function drawHud(maxLives: number) {
  c.save();
  for (let i = 0; i < maxLives; i++) {
    c.save();
    c.translate(26 + i * 25, 24);
    c.beginPath();
    c.moveTo(0, 5);
    c.bezierCurveTo(-18, -6, -9, -16, 0, -7);
    c.bezierCurveTo(9, -16, 18, -6, 0, 5);
    c.fillStyle = i < game.lives ? "#ff839a" : "#332c3a88";
    c.fill();
    c.restore();
  }
  if (game.state === "menu" || game.state === "over") {
    c.fillStyle = "#241c35aa";
    c.beginPath();
    c.arc(W / 2, H / 2, 39, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = "#ffcf89";
    if (game.state === "menu") {
      c.beginPath();
      c.moveTo(W / 2 - 10, H / 2 - 18);
      c.lineTo(W / 2 + 20, H / 2);
      c.lineTo(W / 2 - 10, H / 2 + 18);
      c.closePath();
      c.fill();
    } else {
      c.strokeStyle = "#ffcf89";
      c.lineWidth = 5;
      c.beginPath();
      c.arc(W / 2, H / 2, 19, -0.7, Math.PI * 1.45);
      c.stroke();
      c.beginPath();
      c.moveTo(W / 2 + 22, H / 2 - 21);
      c.lineTo(W / 2 + 22, H / 2 - 2);
      c.lineTo(W / 2 + 5, H / 2 - 9);
      c.closePath();
      c.fill();
    }
  }
  c.restore();
}

export function transitionScene() {
  rect(0, 0, W, H, "#211b3266");
  rect(280, H / 2, 400, 6, "#705073");
  rect(
    280,
    H / 2,
    (400 * game.transitionTime) / TRANSITION_SECONDS,
    6,
    "#ffbe70",
  );
}
