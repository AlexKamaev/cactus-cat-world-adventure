import type { Paint } from "./types";
export const canvas = document.querySelector<HTMLCanvasElement>("#game")!;
export const c = canvas.getContext("2d")!;

export const mod = (a: number, b: number) => ((a % b) + b) % b;

export function rect(x: number, y: number, w: number, h: number, color: Paint) {
  c.fillStyle = color;
  c.fillRect(x, y, w, h);
}

export function circle(x: number, y: number, r: number, color: Paint) {
  c.fillStyle = color;
  c.beginPath();
  c.arc(x, y, r, 0, Math.PI * 2);
  c.fill();
}

export function line(
  x: number,
  y: number,
  a: number,
  b: number,
  w: number,
  color: Paint,
) {
  c.strokeStyle = color;
  c.lineWidth = w;
  c.lineCap = "round";
  c.beginPath();
  c.moveTo(x, y);
  c.lineTo(a, b);
  c.stroke();
}

export function tri(
  x: number,
  y: number,
  a: number,
  b: number,
  d: number,
  e: number,
  color: Paint,
) {
  c.fillStyle = color;
  c.beginPath();
  c.moveTo(x, y);
  c.lineTo(a, b);
  c.lineTo(d, e);
  c.closePath();
  c.fill();
}

export function ellipse(
  x: number,
  y: number,
  a: number,
  b: number,
  color: Paint,
) {
  c.fillStyle = color;
  c.beginPath();
  c.ellipse(x, y, a, b, 0, 0, Math.PI * 2);
  c.fill();
}

export function shade(light: string, dark: string, t: number) {
  return (
    "#" +
    light
      .slice(1)
      .match(/../g)!
      .map((v, i) =>
        Math.round(
          parseInt(v, 16) * (1 - t) +
            parseInt(dark.slice(1 + i * 2, 3 + i * 2), 16) * t,
        )
          .toString(16)
          .padStart(2, "0"),
      )
      .join("")
  );
}
