import { W, H, G } from "./config";
import { c, mod, rect, shade } from "./graphics";
import { drawRiverTree } from "./river-trees";
import { civilization } from "./civilization";

type Architecture = "renaissance" | "modern" | "skyscraper" | "ancient";
function architecture(kind: Architecture, variant: number) {
  const image = document.createElement("canvas");
  image.width = 300;
  image.height = 220;
  const x = image.getContext("2d")!;
  const box = (a: number, b: number, w: number, h: number, color: string) => {
    x.fillStyle = color;
    x.fillRect(a, b, w, h);
  };
  if (kind === "ancient") {
    for (let i = 0; i < 4; i++) {
      const top = 151 + (i % 3) * 15;
      box(36 + i * 54, top, 17, 220 - top, "#bfa27a");
      box(30 + i * 54, top - 6, 29, 9, "#d6bc91");
      box(28 + i * 54, 214, 34, 6, "#a58c6b");
    }
    box(30, 203, 27, 11, "#a78c68");
  } else {
    const tall = kind === "skyscraper";
    for (let i = 0; i < 3; i++) {
      const a = 6 + i * 97;
      const h = tall
        ? 148 + ((i + variant) % 3) * 30
        : 75 + ((i + variant) % 3) * 26;
      const top = 220 - h;
      box(
        a,
        top,
        86,
        h,
        tall
          ? ["#779ca5", "#a1a6b3", "#7f919a"][(i + variant) % 3]
          : ["#d3bd9b", "#bc9c87", "#c8c5ad"][(i + variant) % 3],
      );
      box(a + 76, top, 10, h, "#8c8b86");
      box(a - 2, top - 6, 90, 7, "#ece0c6");
      if (kind === "renaissance") {
        x.fillStyle = "#8c736a";
        x.beginPath();
        x.moveTo(a - 4, top - 6);
        x.lineTo(a + 43, top - 31);
        x.lineTo(a + 90, top - 6);
        x.fill();
        for (let k = 0; k < 4; k++)
          box(a + 3 + k * 23, top + 4, 4, h - 4, "#e5d4b2");
      }
      for (let row = 0; row < Math.floor((h - 18) / 24); row++)
        for (let col = 0; col < 3; col++) {
          box(
            a + 11 + col * 23,
            top + 12 + row * 24,
            12,
            15,
            tall ? "#bcd9dc" : "#6f888a",
          );
        }
      box(a + 34, 195, 19, 25, "#676e6c");
    }
  }
  return image;
}
const buildings = {
  renaissance: [0, 1, 2].map((i) => architecture("renaissance", i)),
  modern: [0, 1, 2].map((i) => architecture("modern", i)),
  skyscraper: [0, 1, 2].map((i) => architecture("skyscraper", i)),
  ancient: [architecture("ancient", 0)],
};
export function storyBuilding(kind: Architecture, index: number) {
  return buildings[kind][index % buildings[kind].length];
}
function pyramid(stage: number) {
  const image = document.createElement("canvas");
  image.width = 310;
  image.height = 220;
  const x = image.getContext("2d")!;
  x.fillStyle = "#b58d61";
  x.beginPath();
  const peak = stage === 0 ? 120 : stage === 3 ? 182 : stage === 2 ? 89 : 24;
  x.moveTo(12, 220);
  x.lineTo(145, peak);
  if (stage === 2) {
    x.lineTo(163, 110);
    x.lineTo(178, 85);
    x.lineTo(197, 132);
  }
  x.lineTo(300, 220);
  x.closePath();
  x.fill();
  x.save();
  x.clip();
  for (let row = 0; row < 17; row++)
    for (let col = 0; col < 12; col++) {
      if (stage >= 2 && (row * 7 + col * 11) % 9 === 1) continue;
      x.fillStyle = ["#dfbf8b", "#d4ad76", "#e5c99b"][(row + col) % 3];
      x.fillRect(col * 29 - (row % 2) * 14, row * 14, 27, 12);
    }
  x.restore();
  if (stage === 0) {
    x.strokeStyle = "#8c6e50";
    x.lineWidth = 3;
    x.beginPath();
    for (let i = 0; i < 4; i++) {
      x.moveTo(38 + i * 55, 220);
      x.lineTo(38 + i * 55, 105);
      x.moveTo(30, 120 + i * 28);
      x.lineTo(260, 120 + i * 28);
    }
    x.stroke();
    x.strokeStyle = "#756047";
    x.beginPath();
    x.moveTo(240, 220);
    x.lineTo(240, 80);
    x.lineTo(172, 80);
    x.lineTo(172, 135);
    x.stroke();
    for (let i = 0; i < 7; i++) {
      x.fillStyle = "#d0a477";
      x.fillRect(21 + i * 40, 204 - (i % 2) * 28, 17, 12);
    }
  }
  if (stage >= 2)
    for (let i = 0; i < 13; i++) {
      x.fillStyle = i % 2 ? "#c6a16e" : "#9d7e59";
      x.fillRect(12 + i * 22, 208 - (i % 3) * 8, 19, 12 + (i % 3) * 8);
    }
  return image;
}
const pyramids = [0, 1, 2, 3].map(pyramid);
export function drawStoryMonuments(distance: number, dark: number) {
  const era = civilization.current;
  if (era.pyramids === "absent") return;
  const stage =
    era.pyramids === "construction"
      ? 0
      : era.pyramids === "intact"
        ? 1
        : era.pyramids === "crumbling"
          ? 2
          : 3;
  c.save();
  c.globalAlpha = 1 - dark * 0.3;
  for (let i = 0; i < 3; i++) {
    const x = mod(310 + i * 1360 - distance * 0.13, 4080) - 350;
    if (x > W || x < -310) continue;
    c.drawImage(pyramids[stage], x, G - 220);
  }
  c.restore();
}

/** The city world's original landscape is preserved for the ordinary mode. */
export function storyCityTerrain(dark: number, time: number, distance: number) {
  const era = civilization.current;
  for (let layer = 0; layer < 2; layer++)
    for (let i = 0; i < 12; i++) {
      const x = mod(i * 170 - distance * (0.04 + layer * 0.04), 2040) - 120;
      if (era.chapter < 2 || i % 4 === 0)
        drawRiverTree(x, i, layer, dark, time);
    }
  rect(
    0,
    G,
    W,
    H - G,
    shade(
      era.chapter === 0 ? "#88ac59" : era.chapter < 3 ? "#c3ae87" : "#77777b",
      "#444c55",
      dark,
    ),
  );
  rect(
    0,
    G,
    W,
    5,
    shade(era.chapter === 0 ? "#b4cf77" : "#d1c3a6", "#677476", dark),
  );
  if (era.chapter === 2) {
    c.save();
    c.globalAlpha = 0.2;
    c.fillStyle = "#70665b";
    for (let row = 0; row < 4; row++)
      for (let i = 0; i < 21; i++)
        c.fillRect(
          mod(i * 50 - distance + (row % 2) * 25, W + 60) - 40,
          G + 12 + row * 24,
          46,
          2,
        );
    c.restore();
  }
  if (era.traffic)
    for (let i = 0; i < 12; i++)
      rect(
        mod(i * 95 - distance, 1140) - 90,
        G + 60,
        48,
        5,
        shade("#e4d3a0", "#b1a88e", dark),
      );
}
