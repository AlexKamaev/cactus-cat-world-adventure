import { W, G } from "./config";
import { game } from "./state";
import { dayCycle } from "./day-cycle";
import { canvas, c, shade, ellipse, circle } from "./graphics";

const heatCanvas = document.createElement("canvas");

heatCanvas.width = W;

heatCanvas.height = 116;

const heatContext = heatCanvas.getContext("2d")!;

export function heatHaze(dark: number) {
  if (game.world !== 0 && game.world !== 4) return;
  const heat =
    game.world === 4
      ? 0.3 + Math.sin(game.clock * 0.7) * 0.1
      : dayCycle.sample(game.elapsed).heat;
  if (heat < 0.01) return;
  const top = G - 124;
  heatContext.drawImage(canvas, 0, top, W, 116, 0, 0, W, 116);
  c.save();
  for (let row = 0; row < 116; row += 4) {
    const wave =
      Math.sin(game.clock * 2.4 + row * 0.16) +
      Math.sin(game.clock * 1.7 + row * 0.09) * 0.45;
    const shift = wave * 1.7 * heat;
    c.drawImage(heatCanvas, 0, row, W, 4, shift, top + row, W, 4);
  }
  c.restore();
}

export function updatePawprints(dt: number) {
  if (game.world !== 0 && game.world !== 1 && game.world !== 5) return;
  const boost = Math.max(0, Math.min(1, (game.speed - 320) / 1280));
  for (const print of game.pawprints) {
    print.x -= game.speed * 0.36 * dt;
    print.age +=
      dt *
      ((game.world === 1 ? 0.65 : 1) + boost * (game.world === 1 ? 1.8 : 2.5));
  }
  game.pawprints = game.pawprints.filter(
    (print) => print.x > -15 && print.age < 1.8,
  );
  if (game.y > 0) {
    game.pawTravel = 0;
    return;
  }
  game.pawTravel += game.speed * dt;
  if (game.pawTravel >= 42) {
    game.pawTravel %= 42;
    game.pawSide = 1 - game.pawSide;
    game.pawprints.push({ x: 116, y: G + 6 + game.pawSide * 5, age: 0 });
  }
}

export function drawPawprints(dark: number) {
  if (game.world !== 0 && game.world !== 1 && game.world !== 5) return;
  c.save();
  const color =
    game.world === 1
      ? shade("#92a8c7", "#4f6389", dark)
      : shade("#99714f", "#5f495e", dark);
  for (const print of game.pawprints) {
    c.globalAlpha = 0.38 * Math.max(0, 1 - print.age / 1.8) ** 1.4;
    ellipse(print.x, print.y, 2.7, 1.7, color);
    for (let i = 0; i < 3; i++)
      circle(print.x + 3, print.y - 2 + i * 1.8, 0.85, color);
  }
  c.restore();
}

export function catShadow(dark: number) {
  if (
    game.world !== 0 &&
    game.world !== 1 &&
    game.world !== 4 &&
    game.world !== 5
  )
    return;
  const { dx, opacity } = dayCycle.shadowAt(
    dayCycle.sample(game.elapsed),
    133,
    60 + game.y,
  );
  c.save();
  c.globalAlpha = opacity * Math.max(0.35, 1 - game.y / 280);
  ellipse(
    133 + dx * 0.5,
    G + 2,
    29 + Math.abs(dx) * 0.5,
    4.5 + game.y * 0.008,
    game.world === 1 ? "#344b6b" : "#39303c",
  );
  c.restore();
}
