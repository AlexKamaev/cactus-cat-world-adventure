import { c, rect, line, circle, ellipse, tri, shade } from "./graphics";
import { G, W } from "./config";
import { wind } from "./wind";

function hash(value: number) {
  let h = Math.imul(value + 113, 0x45d9f3b);
  h = Math.imul(h ^ (h >>> 16), 0x45d9f3b);
  return (h ^ (h >>> 16)) >>> 0;
}
function sign(label: string, x: number, y: number, color: string, size = 14) {
  c.fillStyle = color;
  c.font = `bold ${size}px system-ui`;
  c.textAlign = "center";
  c.fillText(label, x, y);
}
function windowPane(
  x: number,
  y: number,
  w: number,
  h: number,
  dark: number,
  seed: number,
) {
  const lit = hash(seed) % 100 < 43;
  const glass = shade(
    "#b8d5dc",
    lit ? (seed % 2 ? "#efc67e" : "#f3dcac") : "#293343",
    dark,
  );
  rect(x - 2, y - 2, w + 4, h + 4, shade("#6b6872", "#3d4051", dark));
  rect(x, y, w, h, glass);
  if (lit && dark > 0.4) {
    c.save();
    c.globalAlpha = (dark - 0.4) * 0.12;
    rect(x - 3, y - 3, w + 6, h + 6, "#ffd58a");
    c.restore();
  }
  line(x + w / 2, y, x + w / 2, y + h, 1, shade("#758590", "#4e5364", dark));
}

const facades = [
  "#bc9a91",
  "#c7bfa4",
  "#a6b7b5",
  "#b3a2bb",
  "#bdad95",
  "#a2abc0",
];
export function house(x: number, seed: number, dark: number, distant = false) {
  const h = hash(seed),
    width = 138 + (h % 70),
    floors = 2 + ((h >>> 5) % 5);
  const height = floors * 31 + 24,
    base = G - 2,
    top = base - height;
  if (x + width < 0 || x > W) return;
  const wall = shade(
    facades[h % facades.length],
    distant ? "#3c4156" : "#58566b",
    dark,
  );
  const trim = shade("#e0d1bd", "#858197", dark);
  rect(x, top, width, height, wall);
  rect(x + width - 10, top, 10, height, shade("#827e85", "#414357", dark));
  const roof = (h >>> 9) % 4;
  if (roof === 0)
    tri(
      x - 6,
      top,
      x + width / 2,
      top - 28,
      x + width + 6,
      top,
      shade("#796c7c", "#424456", dark),
    );
  else if (roof === 1) {
    rect(x - 4, top - 8, width + 8, 10, trim);
    rect(x + width - 36, top - 24, 19, 16, wall);
  } else if (roof === 2) {
    rect(x + 12, top - 18, 40, 18, wall);
    rect(x - 3, top - 5, width + 6, 7, trim);
  } else {
    for (let k = 0; k < 4; k++)
      rect(x + (k * width) / 4, top - 6 - (k % 2) * 6, width / 4, 12, trim);
  }
  const columns = Math.floor((width - 24) / 32),
    gap = (width - 26) / columns;
  for (let row = 0; row < floors; row++) {
    const y = top + 14 + row * 31;
    if ((h >>> 12) % 2 === 0) rect(x, y + 24, width - 10, 3, trim);
    for (let col = 0; col < columns; col++) {
      const wx = x + 12 + col * gap;
      windowPane(wx, y, 17, 19, dark, seed * 113 + row * 17 + col);
      if (!distant && roof === 2 && row < floors - 1 && col % 2 === 0) {
        rect(wx - 6, y + 20, 28, 3, trim);
        line(wx - 5, y + 13, wx - 5, y + 21, 1, trim);
        line(wx + 20, y + 13, wx + 20, y + 21, 1, trim);
        line(wx - 5, y + 13, wx + 20, y + 13, 1, trim);
      }
    }
  }
  rect(
    x + width / 2 - 10,
    base - 27,
    20,
    27,
    shade("#68535d", "#333546", dark),
  );
  circle(x + width / 2 + 5, base - 12, 1.3, "#d9bf86");
  rect(x - 3, base - 4, width + 6, 4, trim);
}

export function storefront(x: number, kind: number, dark: number) {
  if (x + 235 < 0 || x > W) return;
  const base = G - 2,
    trim = shade("#665462", "#423c51", dark);
  if (kind === 3) {
    const wall = shade("#dfc9ad", "#8f8199", dark);
    rect(x + 12, base - 108, 152, 108, wall);
    rect(x + 64, base - 165, 46, 75, wall);
    ellipse(x + 87, base - 166, 29, 26, shade("#d6ad64", "#968465", dark));
    line(x + 87, base - 213, x + 87, base - 189, 3, "#dfc590");
    line(x + 79, base - 205, x + 95, base - 205, 3, "#dfc590");
    for (const dx of [42, 133]) {
      circle(x + dx, base - 76, 9, trim);
      windowPane(x + dx - 7, base - 77, 14, 30, dark, dx);
    }
    circle(x + 87, base - 43, 14, trim);
    rect(x + 73, base - 43, 28, 43, trim);
    return;
  }
  if (kind === 4) {
    // Fuel station: separate canopy, kiosk, price sign and two pump islands.
    rect(x + 14, base - 74, 83, 74, shade("#cbc7b8", "#787b8d", dark));
    windowPane(x + 23, base - 61, 62, 35, dark, 70);
    for (const dx of [36, 192]) rect(x + dx, base - 87, 6, 87, trim);
    rect(x, base - 97, 226, 15, shade("#c64f55", "#945764", dark));
    rect(x + 5, base - 82, 216, 4, shade("#efdfbb", "#c9bf9c", dark));
    sign("ЗАПРАВКА", x + 113, base - 85, "#fff0cc", 12);
    for (const dx of [116, 165]) {
      rect(x + dx - 5, base - 4, 36, 4, trim);
      rect(x + dx, base - 44, 25, 40, "#bb5961");
      rect(x + dx + 4, base - 37, 17, 12, shade("#c7ded4", "#aebc96", dark));
      c.strokeStyle = trim;
      c.lineWidth = 3;
      c.beginPath();
      c.moveTo(x + dx + 25, base - 35);
      c.bezierCurveTo(
        x + dx + 40,
        base - 40,
        x + dx + 40,
        base - 8,
        x + dx + 28,
        base - 12,
      );
      c.stroke();
    }
    rect(x + 222, base - 128, 5, 128, trim);
    rect(x + 208, base - 129, 35, 42, "#b6535c");
    sign("95", x + 225, base - 111, "#fff1be", 12);
    sign("98", x + 225, base - 94, "#fff1be", 12);
    return;
  }
  if (kind === 2) {
    rect(x + 8, base - 121, 158, 121, shade("#d5c6b4", "#8b879c", dark));
    tri(
      x,
      base - 116,
      x + 87,
      base - 153,
      x + 174,
      base - 116,
      shade("#ede0c7", "#a39bb0", dark),
    );
    for (const dx of [23, 61, 107, 145]) {
      rect(x + dx, base - 78, 10, 78, shade("#efe4cf", "#b1a6b9", dark));
      rect(x + dx - 3, base - 83, 16, 8, trim);
    }
    rect(x + 74, base - 57, 25, 57, trim);
    sign("БАНК", x + 87, base - 97, trim);
    return;
  }
  if (kind === 0) {
    // Compact coffee house: round sign, striped scalloped awning and terrace.
    rect(x + 8, base - 100, 158, 100, shade("#dfbc95", "#8c777c", dark));
    rect(x + 4, base - 105, 166, 8, trim);
    windowPane(x + 20, base - 60, 53, 43, dark, 21);
    rect(x + 90, base - 60, 30, 60, trim);
    circle(x + 87, base - 83, 16, shade("#668f89", "#4b676d", dark));
    sign("КАФЕ", x + 87, base - 79, "#fff0cf", 11);
    for (let i = 0; i < 10; i++) {
      rect(x + 8 + i * 16, base - 66, 16, 8, i % 2 ? "#eee0bf" : "#6b9c91");
      ellipse(x + 16 + i * 16, base - 57, 8, 4, i % 2 ? "#eee0bf" : "#6b9c91");
    }
    for (const dx of [35, 145]) {
      ellipse(x + dx, base - 12, 17, 4, trim);
      line(x + dx, base - 12, x + dx, base, 2, trim);
      rect(x + dx - 3, base - 19, 6, 6, "#fff0d3");
      line(x + dx - 22, base - 10, x + dx - 22, base, 2, trim);
    }
  } else {
    // Taller restaurant: brick frontage, arched windows and broad burgundy canopy.
    rect(x + 2, base - 150, 183, 150, shade("#aa786c", "#715869", dark));
    for (let row = 0; row < 5; row++)
      for (let col = 0; col < 8; col++)
        line(
          x + 6 + col * 23,
          base - 139 + row * 12,
          x + 20 + col * 23,
          base - 139 + row * 12,
          1,
          "#c9948055",
        );
    rect(x - 2, base - 155, 191, 8, trim);
    rect(x + 12, base - 94, 160, 28, "#543f53");
    sign("РЕСТОРАН", x + 92, base - 74, "#edce8c", 15);
    for (const dx of [24, 116]) {
      circle(x + dx + 20, base - 39, 21, trim);
      windowPane(x + dx, base - 40, 40, 30, dark, dx);
    }
    rect(x + 75, base - 56, 30, 56, trim);
    tri(x + 66, base - 58, x + 90, base - 76, x + 115, base - 58, "#923f56");
    for (const dx of [45, 139]) {
      windowPane(x + dx - 13, base - 131, 26, 24, dark, dx);
      circle(x + dx, base - 22, 8, "#e8d7b2");
      circle(x + dx, base - 22, 5, "#936773");
    }
  }
}

export function burningBin(x: number, dark: number, time: number) {
  if (x < -40 || x > W + 40) return;
  const base = G - 1;
  c.save();
  c.globalAlpha = 0.14 + Math.sin(time * 13) * 0.035;
  ellipse(x, base - 16, 37, 27, "#ffb052");
  c.restore();
  rect(x - 12, base - 25, 24, 25, shade("#596c65", "#434e5c", dark));
  for (const dx of [-7, 0, 7])
    line(x + dx, base - 21, x + dx, base - 4, 1, "#92a097");
  rect(x - 15, base - 29, 30, 5, "#39484d");
  for (let i = 0; i < 4; i++) {
    const sway = Math.sin(time * (8 + i) + i * 2) * 4 + wind.current.bend * 2,
      height = 17 + Math.sin(time * 11 + i) * 7;
    const fx = x - 10 + i * 6;
    tri(
      fx - 4,
      base - 26,
      fx + sway,
      base - 26 - height,
      fx + 7,
      base - 26,
      i % 2 ? "#ffd276" : "#f58b41",
    );
  }
  for (let i = 0; i < 4; i++) {
    const age = (time * 0.5 + i * 0.25) % 1;
    c.save();
    c.globalAlpha = (1 - age) * 0.23;
    ellipse(
      x + Math.sin(age * 4 + i) * 8 + age * wind.current.drift * 1.2,
      base - 45 - age * 65,
      7 + age * 14,
      5 + age * 10,
      "#55515c",
    );
    c.restore();
  }
}
