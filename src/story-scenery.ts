import { G, W, H } from "./config";
import { c, mod } from "./graphics";
import { smokeSprite } from "./smoke-sprite";
import { civilization } from "./civilization";

type Landmark = "village" | "factory" | "oil" | "ruin" | "bunker";
function bake(kind: Landmark) {
  const image = document.createElement("canvas");
  image.width = 300;
  image.height = 220;
  const x = image.getContext("2d")!;
  const box = (a: number, b: number, w: number, h: number, color: string) => {
    x.fillStyle = color;
    x.fillRect(a, b, w, h);
  };
  if (kind === "village") {
    for (let i = 0; i < 3; i++) {
      const a = 12 + i * 94;
      box(a, 157 - i * 8, 75, 63 + i * 8, ["#cfa77a", "#d9bd91", "#bc9471"][i]);
      x.fillStyle = "#8b634c";
      x.beginPath();
      x.moveTo(a - 8, 158 - i * 8);
      x.lineTo(a + 37, 122 - i * 8);
      x.lineTo(a + 83, 158 - i * 8);
      x.fill();
      box(a + 31, 188, 17, 32, "#6c5745");
      box(a + 9, 174 - i * 8, 13, 14, "#e9d8a0");
    }
  } else if (kind === "factory" || kind === "ruin") {
    box(16, 136, 258, 84, "#706b63");
    for (let i = 0; i < 3; i++) {
      box(40 + i * 78, 42 + i * 17, 23, 115, "#86766b");
      box(36 + i * 78, 40 + i * 17, 31, 9, "#4c4c4d");
    }
    for (let i = 0; i < 7; i++) box(29 + i * 34, 159, 19, 24, "#c4b586");
    box(199, 188, 48, 32, "#393f42");
    if (kind === "ruin") {
      x.globalCompositeOperation = "destination-out";
      x.beginPath();
      x.moveTo(70, 0);
      x.lineTo(220, 0);
      x.lineTo(205, 177);
      x.lineTo(177, 145);
      x.lineTo(154, 189);
      x.lineTo(123, 155);
      x.lineTo(88, 173);
      x.fill();
      x.globalCompositeOperation = "source-over";
      for (let i = 0; i < 12; i++)
        box(30 + i * 21, 207 - (i % 3) * 4, 18, 13, "#4d4c49");
    }
  } else if (kind === "oil") {
    box(12, 164, 100, 56, "#aaa58d");
    box(17, 156, 90, 12, "#d0c7a3");
    box(19, 182, 84, 8, "#746b59");
    box(198, 159, 83, 61, "#9a8e76");
    box(190, 150, 99, 12, "#b9aa83");
    x.strokeStyle = "#454c4a";
    x.lineWidth = 8;
    x.beginPath();
    x.moveTo(132, 220);
    x.lineTo(159, 120);
    x.lineTo(183, 220);
    x.moveTo(118, 139);
    x.lineTo(194, 106);
    x.moveTo(124, 136);
    x.lineTo(124, 206);
    x.stroke();
    box(140, 208, 44, 12, "#414747");
    box(25, 204, 70, 16, "#8d593e");
    x.fillStyle = "#ece0b1";
    x.font = "bold 10px sans-serif";
    x.fillText("БЕНЗИН", 29, 216);
  } else {
    box(25, 176, 235, 44, "#666957");
    box(43, 158, 194, 28, "#7c8068");
    box(87, 186, 85, 12, "#292e2b");
    x.strokeStyle = "#474d44";
    x.lineWidth = 3;
    x.beginPath();
    x.moveTo(240, 178);
    x.lineTo(240, 78);
    x.stroke();
    box(240, 80, 40, 23, "#68624d");
  }
  return image;
}
const landmarks: Record<Landmark, HTMLCanvasElement> = {
  village: bake("village"),
  factory: bake("factory"),
  oil: bake("oil"),
  ruin: bake("ruin"),
  bunker: bake("bunker"),
};
// Cache the large haze once; all plume animation reuses the shared smoke mask.
const haze = document.createElement("canvas");
haze.width = 2;
haze.height = H;
const hx = haze.getContext("2d")!;
const gradient = hx.createLinearGradient(0, 0, 0, H);
gradient.addColorStop(0, "#6d665500");
gradient.addColorStop(0.45, "#77715dc0");
gradient.addColorStop(1, "#5d594a60");
hx.fillStyle = gradient;
hx.fillRect(0, 0, 2, H);

export function drawCivilization(
  distance: number,
  time: number,
  world: number,
  dark: number,
) {
  const era = civilization.current;
  if (!era.settlement) return;
  c.save();
  // These landmarks are a new parallax layer; original scenery is untouched.
  for (let i = 0; i < 5; i++) {
    const x = mod(i * 365 - distance * 0.16, 1825) - 380;
    if (x < -310 || x > W) continue;
    const kind: Landmark =
      era.war > 0.4
        ? i % 2
          ? "ruin"
          : "bunker"
        : era.military > 0.5 && i % 3 === 0
          ? "bunker"
          : era.oil > 0.4 && i % 2
            ? "oil"
            : era.industry > 0.3
              ? "factory"
              : "village";
    c.globalAlpha = era.settlement * (1 - dark * 0.25);
    c.drawImage(landmarks[kind], x, G - 220, 300, 220);
    if (kind === "factory" || kind === "ruin") {
      for (let j = 0; j < 9; j++) {
        const rise = mod(time * 0.15 + j / 9 + i * 0.31, 1);
        const size = 40 + rise * 155;
        c.globalAlpha = era.industry * (1 - rise) * 0.52;
        c.drawImage(
          smokeSprite,
          x + 31 + rise * 125 - size / 2,
          G - 183 - rise * 180 - size / 2,
          size,
          size,
        );
      }
    }
  }
  if (era.pollution > 0) {
    c.globalAlpha = era.pollution * 0.53;
    c.drawImage(haze, 0, 0, W, H);
    // Discarded barrels, rubbish and lifeless trees accumulate beside the route.
    for (let i = 0; i < 8; i++) {
      const x = mod(i * 209 - distance * 0.45, 1672) - 80;
      c.globalAlpha = era.pollution * 0.8;
      c.fillStyle = "#665e47";
      c.fillRect(x, G + 6, 13, 18);
      c.fillStyle = "#3a4038";
      c.fillRect(x - 2, G + 10, 17, 3);
      c.fillRect(x + 29, G + 20, 12, 4);
      if (i % 3 === 0) {
        c.strokeStyle = "#4f5141";
        c.lineWidth = 4;
        c.beginPath();
        c.moveTo(x + 72, G);
        c.lineTo(x + 70, G - 58);
        c.moveTo(x + 71, G - 23);
        c.lineTo(x + 49, G - 43);
        c.moveTo(x + 70, G - 36);
        c.lineTo(x + 88, G - 52);
        c.stroke();
      }
    }
    if (world === 3 || world === 5) {
      c.globalAlpha = era.pollution * 0.27;
      c.fillStyle = "#484733";
      c.fillRect(0, G - 68, W, 56);
      for (let i = 0; i < 7; i++) {
        c.fillStyle = i % 2 ? "#62613d" : "#5c4561";
        c.beginPath();
        c.ellipse(
          mod(i * 177 - distance * 0.1, W + 180) - 90,
          G - 39 + (i % 3) * 8,
          61,
          3,
          0,
          0,
          Math.PI * 2,
        );
        c.fill();
      }
    }
  }
  if (era.military > 0) {
    c.globalAlpha = era.military * 0.9;
    c.fillStyle = "#4a5048";
    for (let i = 0; i < 3; i++) {
      const x = mod(time * 42 + i * 410, W + 360) - 180;
      const y = 140 + i * 30;
      c.beginPath();
      c.moveTo(x - 46, y);
      c.lineTo(x + 48, y);
      c.lineTo(x + 12, y + 7);
      c.lineTo(x - 26, y + 6);
      c.lineTo(x - 46, y - 12);
      c.closePath();
      c.fill();
      c.fillRect(x - 7, y - 16, 12, 38);
    }
  }
  if (era.war > 0) {
    for (let i = 0; i < 4; i++) {
      const phase = mod(time * 0.35 + i * 0.24, 1);
      const x = 245 + i * 211;
      c.globalAlpha = era.war * Math.sin(phase * Math.PI) * 0.75;
      c.fillStyle = "#f0ad56";
      c.beginPath();
      c.ellipse(x, G - 12, 12 + phase * 30, 19 + phase * 53, 0, 0, Math.PI * 2);
      c.fill();
      c.globalAlpha *= 0.5;
      c.drawImage(smokeSprite, x - 65, G - 150 - phase * 65, 140, 170);
    }
  }
  c.restore();
}

export function drawStoryCaption() {
  const era = civilization.current;
  c.save();
  c.fillStyle = "#191b1dcc";
  c.fillRect(20, H - 49, 920, 35);
  c.fillStyle = "#eee9de";
  c.font = "bold 15px system-ui";
  c.textAlign = "left";
  c.fillText(era.title, 34, H - 26);
  c.globalAlpha = era.captionOpacity;
  c.font = "14px system-ui";
  c.fillText(era.caption, 295, H - 26);
  c.restore();
}

export function drawStoryEnding(seconds: number) {
  c.save();
  // One deliberate flash, followed by the distant blast and an expanding front.
  if (seconds < 0.45) {
    c.fillStyle = `rgba(255,255,255,${1 - seconds / 0.6})`;
    c.fillRect(0, 0, W, H);
  } else {
    const age = seconds - 0.45;
    c.fillStyle = "#dddddd";
    c.beginPath();
    c.ellipse(
      650,
      G - 40 - Math.min(100, age * 45),
      35 + age * 65,
      17 + age * 19,
      0,
      0,
      Math.PI * 2,
    );
    c.fill();
    c.fillRect(630 - age * 6, G - 110, 40 + age * 12, 110);
    c.strokeStyle = "#f3f3f3";
    c.lineWidth = 12;
    c.beginPath();
    c.ellipse(650, G, age * 420, age * 155, 0, 0, Math.PI * 2);
    c.stroke();
  }
  c.fillStyle = `rgba(0,0,0,${Math.max(0, Math.min(1, (seconds - 1.8) / 1.4))})`;
  c.fillRect(0, 0, W, H);
  if (seconds > 4) {
    c.globalAlpha = Math.min(1, (seconds - 4) / 2);
    c.textAlign = "center";
    c.fillStyle = "#dedede";
    c.font = "bold 27px system-ui";
    c.fillText("ЗДЕСЬ БЫЛ ЖИВОЙ МИР", W / 2, 214);
    c.font = "17px system-ui";
    c.fillText("Конец истории", W / 2, 255);
    if (seconds >= 8)
      c.fillText("Пробел — начать заново · В меню — выбрать режим", W / 2, 310);
  }
  c.restore();
}
