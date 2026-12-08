import {
  c,
  shade,
  rect,
  tri,
  ellipse,
  line,
  circle,
  mod,
  createLinearGradientCache,
} from "./graphics";
import { W, G, H } from "./config";
import { game } from "./state";
import { dayCycle } from "./day-cycle";
import { parallax } from "./parallax";
import { wind } from "./wind";
const groundGradient = createLinearGradientCache(0, G, 0, H, [0, 0.5, 1]);
const auroraGradients = Array.from({ length: 3 }, () =>
  createLinearGradientCache(0, 105, 0, 246, [0, 0.48, 1]),
);

function snowbank(
  x: number,
  base: number,
  w: number,
  h: number,
  colors: string[],
  dark: number,
) {
  if (x + w * 0.65 < -2 || x - w * 0.6 > W + 2) return;
  c.fillStyle = shade(colors[0], colors[1], dark);
  c.beginPath();
  c.moveTo(x - w * 0.6, base);
  c.bezierCurveTo(
    x - w * 0.38,
    base - h * 0.25,
    x - w * 0.28,
    base - h,
    x,
    base - h,
  );
  c.bezierCurveTo(
    x + w * 0.31,
    base - h,
    x + w * 0.4,
    base - h * 0.2,
    x + w * 0.65,
    base,
  );
  c.closePath();
  c.fill();
  c.save();
  c.globalAlpha = 0.35;
  c.strokeStyle = shade("#ffffff", "#c7d7f1", dark);
  c.lineWidth = 2;
  c.beginPath();
  c.moveTo(x - w * 0.37, base - h * 0.48);
  c.bezierCurveTo(
    x - w * 0.25,
    base - h * 0.92,
    x - w * 0.1,
    base - h,
    x,
    base - h,
  );
  c.stroke();
  c.restore();
}

function snowyPine(
  x: number,
  base: number,
  h: number,
  dark: number,
  depth: number,
) {
  if (x + h * 0.275 < -2 || x - h * 0.275 > W + 2) return;
  c.save();
  c.translate(x, base);
  c.transform(1, 0, -wind.current.bend * 0.004, 1, 0, 0);
  c.translate(-x, -base);
  rect(x - 4, base - h * 0.3, 8, h * 0.3, shade("#7e6d6a", "#454b65", dark));
  const needles = shade(
    depth ? "#417c78" : "#86a9b8",
    depth ? "#253d53" : "#526581",
    dark,
  );
  const snow = shade(
    depth ? "#f5fcff" : "#e6f1fc",
    depth ? "#b0c7e2" : "#91a8cb",
    dark,
  );
  for (let tier = 0; tier < 4; tier++) {
    const top = base - h + tier * h * 0.19,
      width = h * (0.14 + tier * 0.045);
    tri(x - width, top + h * 0.35, x, top, x + width, top + h * 0.35, needles);
    c.fillStyle = snow;
    c.beginPath();
    c.moveTo(x, top);
    c.lineTo(x + width * 0.7, top + h * 0.25);
    c.quadraticCurveTo(x + width * 0.28, top + h * 0.29, x, top + h * 0.22);
    c.quadraticCurveTo(
      x - width * 0.3,
      top + h * 0.3,
      x - width * 0.7,
      top + h * 0.25,
    );
    c.closePath();
    c.fill();
  }
  c.restore();
}

function frozenLake(x: number, dark: number) {
  if (x + 190 < 0 || x - 190 > W) return;
  const base = G + 30,
    ice = c.createLinearGradient(0, base - 21, 0, base + 22);
  ice.addColorStop(0, shade("#d2f4fa", "#7397b9", dark));
  ice.addColorStop(0.5, shade("#a8dce9", "#516e9c", dark));
  ice.addColorStop(1, shade("#d6e4f7", "#887fae", dark));
  c.save();
  c.globalAlpha = 0.18;
  ellipse(x + 3, base + 6, 181, 23, shade("#6a86ac", "#40577e", dark));
  c.restore();
  ellipse(x, base + 1, 184, 27, shade("#edf5ff", "#8f9fbe", dark));
  c.save();
  c.beginPath();
  c.ellipse(x, base, 176, 22, 0, 0, Math.PI * 2);
  c.fillStyle = ice;
  c.fill();
  c.strokeStyle = shade("#f6fcff", "#b3c7e3", dark);
  c.lineWidth = 5;
  c.stroke();
  c.clip();
  for (let i = 0; i < 5; i++)
    line(
      x - 148 + i * 65,
      base - 12 + (i % 2) * 10,
      x - 92 + i * 60,
      base + 11,
      1,
      shade("#effcff", "#a3c5e4", dark),
    );
  line(
    x - 73,
    base - 12,
    x - 54,
    base - 3,
    1,
    shade("#75b2ce", "#4a6d98", dark),
  );
  line(
    x - 54,
    base - 3,
    x - 24,
    base - 8,
    1,
    shade("#75b2ce", "#4a6d98", dark),
  );
  ellipse(x - 108, base + 2, 47, 6, shade("#e7f2ff", "#9fb3d1", dark));
  ellipse(x + 92, base - 9, 42, 5, shade("#eff7ff", "#aebfd9", dark));
  c.restore();
}

function snowyCabin(x: number, dark: number) {
  if (x + 115 < 0 || x - 115 > W) return;
  c.save();
  c.translate(x, G - 2);
  const wood = shade("#967467", "#574e68", dark),
    edge = shade("#634f4d", "#343b56", dark),
    snow = shade("#fbfdff", "#c2d3eb", dark);
  rect(-68, -65, 136, 66, wood);
  for (let row = 0; row < 6; row++)
    line(-66, -60 + row * 10, 66, -60 + row * 10, 2, edge);
  rect(34, -108, 15, 39, edge);
  rect(31, -112, 21, 8, snow);
  tri(-90, -61, 0, -114, 90, -61, edge);
  c.fillStyle = snow;
  c.beginPath();
  c.moveTo(-91, -67);
  c.lineTo(0, -118);
  c.lineTo(91, -67);
  c.quadraticCurveTo(58, -57, 26, -71);
  c.lineTo(0, -87);
  c.lineTo(-23, -71);
  c.quadraticCurveTo(-63, -58, -91, -67);
  c.fill();
  rect(18, -44, 29, 46, edge);
  circle(41, -20, 1.5, "#d7bc89");
  rect(-49, -47, 38, 28, edge);
  rect(-45, -43, 30, 20, shade("#bfe3ee", "#f5ca86", dark));
  line(-30, -43, -30, -23, 2, edge);
  line(-45, -33, -15, -33, 2, edge);
  c.save();
  c.globalAlpha = 0.13 * dark;
  ellipse(-30, -32, 42, 33, "#ffda93");
  c.restore();
  for (let i = 0; i < 4; i++)
    tri(
      -59 + i * 17,
      -62,
      -56 + i * 17,
      -50 - (i % 2) * 5,
      -53 + i * 17,
      -63,
      snow,
    );
  for (let i = 0; i < 5; i++) {
    const rise = mod(game.clock * 0.22 + i * 0.2, 1);
    c.save();
    c.globalAlpha = (1 - rise) * 0.15;
    ellipse(
      41 +
        Math.sin(game.clock * 0.7 + i) * 7 -
        rise * 14 +
        wind.current.bend * rise * 8,
      -119 - rise * 52,
      6 + rise * 9,
      4 + rise * 8,
      shade("#bac5d0", "#b5bfd9", dark),
    );
    c.restore();
  }
  c.restore();
}

export function snowAurora(dark: number) {
  if (game.world !== 1) return;
  const strength = dayCycle.sample(game.elapsed).aurora;
  if (strength <= 0) return;
  c.save();
  c.globalAlpha = strength * 0.58;
  for (let band = 0; band < 3; band++) {
    const gradient = auroraGradients[band](c, [
      "#75f5da00",
      band % 2 ? "#b49cff80" : "#72efd990",
      "#729cf000",
    ]);
    c.fillStyle = gradient;
    c.beginPath();
    for (let x = -40; x <= W + 40; x += 24) {
      const y =
        130 +
        band * 20 +
        Math.sin(x * 0.006 + game.clock * 0.23 + band) * 19 +
        Math.sin(x * 0.013 - game.clock * 0.12) * 7;
      x === -40 ? c.moveTo(x, y) : c.lineTo(x, y);
    }
    for (let x = W + 40; x >= -40; x -= 24) {
      const y =
        177 +
        band * 20 +
        Math.sin(x * 0.006 + game.clock * 0.23 + band) * 19 +
        Math.sin(x * 0.013 - game.clock * 0.12) * 7;
      c.lineTo(x, y);
    }
    c.closePath();
    c.fill();
  }
  c.restore();
}

export function snowLandscape(dark: number, cabins = true) {
  const view = parallax.sample(game.elapsed, game.distance);
  for (let layer = 0; layer < 2; layer++)
    for (let i = 0; i < 5; i++) {
      const width = 710,
        x = view.x("snowDunes" + layer, i * width);
      const colors = layer ? ["#d8d4ee", "#73779b"] : ["#cfdfef", "#596e94"];
      snowbank(x, G + 8, width, 121 - layer * 27 + (i % 2) * 19, colors, dark);
    }
  for (let i = 0; i < 11; i++)
    snowyPine(
      view.x("snowTreesFar", i * 173),
      G - 6,
      113 + (i % 4) * 16,
      dark,
      0,
    );
  if (cabins) snowyCabin(view.x("snowCabin", 4000), dark);
  for (let i = 0; i < 8; i++)
    snowyPine(
      view.x("snowTreesNear", i * 254 + 70),
      G,
      150 + (i % 3) * 28,
      dark,
      1,
    );
  const ground = groundGradient(c, [
    shade("#f0f8ff", "#8b9cbd", dark),
    shade("#deeafa", "#7687aa", dark),
    shade("#c9d9f0", "#596d94", dark),
  ]);
  rect(0, G, W, H - G, ground);
  c.save();
  c.globalAlpha = 0.28;
  for (let i = 0; i < 9; i++) {
    const x = view.x("snowGround", i * 177);
    ellipse(
      x,
      G + 20 + (i % 3) * 27,
      110 + (i % 2) * 33,
      7 + (i % 2) * 3,
      shade(i % 2 ? "#c3d4f1" : "#e6d8f2", i % 2 ? "#5d729c" : "#9b8dae", dark),
    );
  }
  c.restore();
  frozenLake(view.x("snowLake", 1800), dark);
}

export function iceGlints(dark: number) {
  if (game.world !== 1) return;
  const progress = mod(game.clock - 2, 9) / 1.2;
  if (progress >= 1) return;
  const event = Math.floor((game.clock - 2) / 9),
    pulse = Math.sin(progress * Math.PI) ** 2;
  const x = parallax
      .sample(game.elapsed, game.distance)
      .x("snowGlints", 240 + event * 177),
    y = G + 23 + mod(event * 17, 53),
    ray = 4 + pulse * 3;
  c.save();
  c.globalAlpha = pulse * (0.55 + 0.2 * dark);
  line(x - ray, y, x + ray, y, 0.8, "#f7ffff");
  line(x, y - ray, x, y + ray, 0.8, "#f7ffff");
  c.restore();
}
