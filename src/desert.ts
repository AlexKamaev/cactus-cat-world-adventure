import type { Paint } from "./types";
import { W, G, H } from "./config";
import {
  shade,
  c,
  tri,
  line,
  rect,
  ellipse,
  createLinearGradientCache,
} from "./graphics";
import { parallax } from "./parallax";
import { game } from "./state";
const sandGradient = createLinearGradientCache(0, G, 0, H, [0, 0.5, 1]);

function ancientRuins(
  x: number,
  base: number,
  dark: number,
  obeliskOnly = false,
) {
  if (x + 150 < 0 || x - 150 > W) return;
  const stone = shade("#cba579", "#95818a", dark),
    light = shade("#e5c492", "#ad9493", dark),
    seam = shade("#a17b5d", "#6f5d74", dark);
  c.save();
  c.translate(x, base);
  if (obeliskOnly) {
    c.fillStyle = stone;
    c.beginPath();
    c.moveTo(-18, 8);
    c.lineTo(-11, -115);
    c.lineTo(-3, -133);
    c.lineTo(10, -116);
    c.lineTo(18, 8);
    c.closePath();
    c.fill();
    tri(-3, -133, 10, -116, 2, -116, light);
    tri(2, -116, 18, 8, 2, 8, seam);
    for (let i = 0; i < 6; i++) {
      const top = -104 + i * 17;
      line(-6, top, -1, top + 5, 1, seam);
      line(-1, top + 5, -6, top + 10, 1, seam);
      line(-6, top + 5, 0, top + 5, 1, seam);
    }
    rect(-29, 0, 58, 11, seam);
    rect(-24, -4, 48, 8, stone);
  } else {
    for (const [offset, height] of [
      [-64, 91],
      [1, 116],
      [66, 61],
    ]) {
      rect(offset - 20, -9, 40, 16, seam);
      rect(offset - 16, -16, 32, 12, light);
      c.fillStyle = stone;
      c.beginPath();
      c.moveTo(offset - 12, -13);
      c.lineTo(offset - 10, -height);
      c.lineTo(offset - 4, -height - 4);
      c.lineTo(offset + 1, -height + 3);
      c.lineTo(offset + 8, -height - 2);
      c.lineTo(offset + 12, -height + 5);
      c.lineTo(offset + 13, -13);
      c.closePath();
      c.fill();
      line(offset - 7, -height + 9, offset - 7, -19, 2, light);
      for (let y = -height + 20; y < -18; y += 19)
        line(offset - 10, y, offset + 12, y + 1, 1, seam);
      rect(offset - 17, -height + 4, 34, 7, light);
    }
    c.fillStyle = seam;
    c.beginPath();
    c.moveTo(-86, -88);
    c.lineTo(-4, -115);
    c.lineTo(4, -105);
    c.lineTo(-23, -98);
    c.lineTo(-29, -91);
    c.lineTo(-80, -76);
    c.closePath();
    c.fill();
    line(-80, -87, -9, -109, 2, light);
    c.save();
    c.translate(113, -13);
    c.rotate(-0.23);
    rect(-33, -9, 67, 18, stone);
    for (let i = 0; i < 3; i++)
      line(-23 + i * 19, -8, -23 + i * 19, 8, 1, seam);
    c.restore();
  }
  c.restore();
}

function dune(
  x: number,
  base: number,
  w: number,
  h: number,
  light: string[],
  shadow: string[],
  dark: number,
) {
  if (x + w * 0.64 < -2 || x - w * 0.6 > W + 2) return;
  const crestX = x + w * 0.12,
    crestY = base - h;
  c.fillStyle = shade(light[0], light[1], dark);
  c.beginPath();
  c.moveTo(x - w * 0.6, base);
  c.bezierCurveTo(
    x - w * 0.24,
    base - h * 0.04,
    x - w * 0.2,
    base - h * 0.88,
    crestX,
    crestY,
  );
  c.bezierCurveTo(
    x + w * 0.28,
    base - h * 0.92,
    x + w * 0.34,
    base - h * 0.22,
    x + w * 0.64,
    base,
  );
  c.closePath();
  c.fill();
  c.fillStyle = shade(shadow[0], shadow[1], dark);
  c.beginPath();
  c.moveTo(crestX, crestY);
  c.bezierCurveTo(
    x + w * 0.28,
    base - h * 0.92,
    x + w * 0.34,
    base - h * 0.22,
    x + w * 0.64,
    base,
  );
  c.lineTo(x + w * 0.34, base);
  c.bezierCurveTo(
    x + w * 0.2,
    base - h * 0.35,
    x + w * 0.19,
    base - h * 0.75,
    crestX,
    crestY,
  );
  c.fill();
  c.save();
  c.globalAlpha = 0.22;
  c.strokeStyle = shade("#fff0c7", "#c29aab", dark);
  c.lineWidth = 1.2;
  c.beginPath();
  c.moveTo(x - w * 0.52, base - h * 0.02);
  c.bezierCurveTo(
    x - w * 0.23,
    base - h * 0.11,
    x - w * 0.18,
    base - h * 0.9,
    crestX,
    crestY,
  );
  c.stroke();
  c.restore();
}

function brickPyramid(
  x: number,
  base: number,
  w: number,
  h: number,
  dark: number,
) {
  if (x + w / 2 < 0 || x - w / 2 > W) return;
  const apex = x - w * 0.07,
    seam = x + w * 0.1;
  const mortar = shade("#a17d57", "#514254", dark);
  const faces = [
    {
      points: [
        [x - w / 2, base],
        [apex, base - h],
        [seam, base],
      ],
      colors: ["#e2c28e", "#d9b47f", "#edcd9b"],
      night: ["#978070", "#8c7368", "#a28a78"],
    },
    {
      points: [
        [apex, base - h],
        [x + w / 2, base],
        [seam, base],
      ],
      colors: ["#bf955f", "#cba36d", "#b98c58"],
      night: ["#736071", "#816b76", "#6b586c"],
    },
  ];
  faces.forEach((face, faceIndex) => {
    c.save();
    c.beginPath();
    face.points.forEach(([px, py], i) =>
      i ? c.lineTo(px, py) : c.moveTo(px, py),
    );
    c.closePath();
    c.clip();
    rect(x - w / 2, base - h, w, h, mortar);
    const colors = face.colors.map((color: string, i) =>
      shade(color, face.night[i], dark),
    );
    let row = 0;
    for (let top = base - h - 3; top < base; row++) {
      const height = 11 + (row % 3) * 2;
      let col = 0;
      for (
        let left = x - w / 2 - 40 - (row % 2) * 17;
        left < x + w / 2;
        col++
      ) {
        const width = 23 + ((row * 7 + col * 13 + faceIndex * 5) % 20);
        if ((row * 13 + col * 7 + faceIndex) % 37 !== 9) {
          const chip = (row + col) % 3;
          c.fillStyle = colors[(row + col * 2) % colors.length];
          c.beginPath();
          c.moveTo(left + 1, top + 1 + chip * 0.4);
          c.lineTo(left + width - 1 - chip, top + 1);
          c.lineTo(left + width - 1, top + height - 1);
          c.lineTo(left + 1 + chip, top + height - 1 - chip * 0.4);
          c.closePath();
          c.fill();
        }
        left += width;
      }
      top += height;
    }
    c.restore();
  });
  line(apex, base - h, seam, base, 1, shade("#b18a5e", "#655365", dark));
}

function sphinx(x: number, base: number, dark: number) {
  if (x + 140 < 0 || x - 140 > W) return;
  const stone = shade("#d6b27b", "#a28a7d", dark),
    shadow = shade("#ab8358", "#756171", dark);
  const highlight = shade("#edce96", "#baa08a", dark),
    seam = shade("#9e7953", "#655565", dark);
  c.save();
  c.translate(x, base);
  c.scale(0.95, 0.95);
  rect(-123, -7, 252, 12, shadow);
  rect(-118, -11, 245, 7, stone);
  c.strokeStyle = shadow;
  c.lineWidth = 8;
  c.lineCap = "round";
  c.beginPath();
  c.moveTo(-62, -24);
  c.bezierCurveTo(-119, -9, -131, -40, -109, -44);
  c.stroke();
  ellipse(-40, -35, 67, 29, stone);
  ellipse(-80, -28, 27, 26, shadow);
  ellipse(-77, -32, 22, 22, stone);
  rect(-46, -38, 65, 30, stone);
  c.fillStyle = stone;
  c.beginPath();
  c.moveTo(2, -55);
  c.lineTo(41, -57);
  c.lineTo(51, -17);
  c.lineTo(96, -17);
  c.quadraticCurveTo(113, -16, 111, -8);
  c.lineTo(17, -8);
  c.lineTo(2, -55);
  c.fill();
  rect(33, -22, 81, 8, highlight);
  line(47, -15, 104, -15, 2, seam);
  for (let i = 0; i < 3; i++) line(97 + i * 5, -20, 98 + i * 5, -14, 1, seam);
  c.fillStyle = shadow;
  c.beginPath();
  c.moveTo(6, -135);
  c.lineTo(36, -142);
  c.lineTo(57, -121);
  c.lineTo(52, -86);
  c.lineTo(63, -51);
  c.lineTo(18, -58);
  c.lineTo(-1, -86);
  c.lineTo(-7, -116);
  c.closePath();
  c.fill();
  for (let i = 0; i < 6; i++)
    line(-3 + i * 2, -117 + i * 10, 15 + i, -116 + i * 10, 2, stone);
  c.fillStyle = highlight;
  c.beginPath();
  c.moveTo(23, -123);
  c.lineTo(38, -123);
  c.lineTo(47, -113);
  c.lineTo(48, -105);
  c.lineTo(56, -99);
  c.lineTo(49, -96);
  c.lineTo(48, -83);
  c.lineTo(38, -75);
  c.lineTo(24, -82);
  c.lineTo(20, -105);
  c.closePath();
  c.fill();
  line(34, -106, 43, -106, 2, seam);
  line(43, -88, 49, -89, 1.5, seam);
  rect(36, -78, 7, 18, shadow);
  line(37, -77, 40, -62, 1, stone);
  line(9, -133, 36, -140, 3, highlight);
  // Weathered masonry on the lion's body and its stone plinth.
  c.save();
  c.beginPath();
  c.ellipse(-40, -35, 67, 29, 0, 0, Math.PI * 2);
  c.clip();
  c.globalAlpha = 0.4;
  for (let row = 0; row < 4; row++) {
    const y = -59 + row * 13;
    line(-109, y, 26, y, 1, seam);
    for (let col = 0; col < 5; col++) {
      const bx = -100 + col * 29 + (row % 2) * 14;
      line(bx, y, bx, y + 13, 1, seam);
    }
  }
  c.restore();
  for (let i = 0; i < 8; i++)
    line(-111 + i * 31, -6, -111 + i * 31, 4, 1, seam);
  c.restore();
}

export function desertLandscape(dark: number, monuments = true) {
  const view = parallax.sample(game.elapsed, game.distance);
  const duneLayers = [
    {
      base: 346,
      width: 630,
      height: 125,
      colors: [
        ["#ead0b1", "#695b76"],
        ["#dec0b1", "#62546f"],
        ["#f2d8b4", "#75647c"],
      ],
      shadow: ["#cda4a0", "#52445e"],
    },
    {
      base: 370,
      width: 680,
      height: 114,
      colors: [
        ["#e4b18e", "#80637a"],
        ["#edbf96", "#8c6b81"],
        ["#dca58c", "#755c76"],
      ],
      shadow: ["#c38d7d", "#5d4966"],
    },
    {
      base: 391,
      width: 610,
      height: 78,
      colors: [
        ["#efc88d", "#a17e86"],
        ["#e7b48f", "#927186"],
        ["#f3d3a0", "#af8b90"],
      ],
      shadow: ["#dba77e", "#775a75"],
    },
  ];
  duneLayers.forEach((layer, index) => {
    for (let i = 0; i < 5; i++) {
      const x = view.x("desertDunes" + index, i * layer.width);
      dune(
        x,
        layer.base,
        layer.width,
        layer.height + ((i % 3) - 1) * 15,
        layer.colors[i % 3],
        layer.shadow,
        dark,
      );
    }
  });
  // Monuments move faster than distant dunes and do not loop during this level.
  if (monuments) {
    ancientRuins(view.x("desertRelics", 3000), G + 5, dark);
    ancientRuins(view.x("desertRelics", 8200), G + 5, dark, true);
    brickPyramid(view.x("desertMonuments", 1800), G, 290, 181, dark);
    brickPyramid(view.x("desertMonuments", 5800), G, 240, 157, dark);
    sphinx(view.x("desertRelics", 4300), G, dark);
  }
  const sand = sandGradient(c, [
    shade("#e8c496", "#93798a", dark),
    shade("#dfb38b", "#80667d", dark),
    shade("#c99575", "#6d556f", dark),
  ]);
  rect(0, G, W, H - G, sand);
  c.save();
  c.globalAlpha = 0.12;
  const patches = [
    ["#f8dfa9", "#c0a0aa"],
    ["#c68e76", "#7f5d78"],
    ["#eeb698", "#ac7f93"],
  ];
  for (let i = 0; i < 7; i++)
    ellipse(
      view.x("desertPatches", i * 213),
      G + 21 + (i % 3) * 29,
      115 + (i % 2) * 35,
      13,
      shade(patches[i % 3][0], patches[i % 3][1], dark),
    );
  c.globalAlpha = 0.2;
  c.strokeStyle = shade("#f8dba5", "#bea0ad", dark);
  c.lineWidth = 1;
  for (let i = 0; i < 30; i++) {
    const x = view.x("desertRipples", i * 83),
      y = G + 12 + ((i * 19) % 84);
    c.beginPath();
    c.moveTo(x, y);
    c.quadraticCurveTo(x + 15, y - 4, x + 34, y);
    c.stroke();
  }
  c.restore();
}
