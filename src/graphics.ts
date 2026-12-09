import type { Paint } from "./types";
import { webglTrial } from "./render-backend";
export const displayCanvas =
  document.querySelector<HTMLCanvasElement>("#game")!;
export let canvas = webglTrial
  ? document.createElement("canvas")
  : displayCanvas;
canvas.width = 960;
canvas.height = 480;
export let c = canvas.getContext("2d")!;

/** Redirect shared drawing helpers without changing any world renderer. */
export function withRenderTarget(
  ctx: CanvasRenderingContext2D,
  draw: () => void,
) {
  const previous = c;
  const previousCanvas = canvas;
  c = ctx;
  canvas = ctx.canvas;
  try {
    draw();
  } finally {
    c = previous;
    canvas = previousCanvas;
  }
}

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

const hexBytes = Array.from({ length: 256 }, (_, i) =>
  i.toString(16).padStart(2, "0"),
);
const parsedColors = new Map<string, number[]>();
interface ColorBlend {
  t: number;
  color: string;
}
const blendedColors = new Map<string, Map<string, ColorBlend>>();
let blendCount = 0;
function channels(color: string) {
  let result = parsedColors.get(color);
  if (result) return result;
  result = [];
  for (let i = 1; i < color.length; i += 2)
    result.push(parseInt(color.slice(i, i + 2), 16));
  // Sunset produces intermediate colors; bound this cache over long runs.
  if (parsedColors.size >= 512) parsedColors.clear();
  parsedColors.set(color, result);
  return result;
}
export function shade(light: string, dark: string, t: number) {
  const cached = blendedColors.get(light)?.get(dark);
  if (cached?.t === t) return cached.color;
  const a = channels(light),
    b = channels(dark),
    inverse = 1 - t;
  let result = "#";
  for (let i = 0; i < a.length; i++) {
    const value = Math.round(a[i] * inverse + b[i] * t);
    result += hexBytes[value] ?? value.toString(16).padStart(2, "0");
  }
  if (blendCount >= 1024) {
    blendedColors.clear();
    blendCount = 0;
  }
  let pairs = blendedColors.get(light);
  if (!pairs) {
    pairs = new Map();
    blendedColors.set(light, pairs);
  }
  if (!pairs.has(dark)) blendCount++;
  pairs.set(dark, { t, color: result });
  return result;
}

/** Reuses a gradient at fixed scene coordinates; each context has its own entry. */
export function createLinearGradientCache(
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  offsets: readonly number[],
) {
  const entries = new WeakMap<
    CanvasRenderingContext2D,
    { colors: readonly string[]; gradient: CanvasGradient }
  >();
  return (ctx: CanvasRenderingContext2D, colors: readonly string[]) => {
    const cached = entries.get(ctx);
    if (
      cached &&
      cached.colors.length === colors.length &&
      colors.every((color, i) => color === cached.colors[i])
    )
      return cached.gradient;
    const gradient = ctx.createLinearGradient(x0, y0, x1, y1);
    colors.forEach((color, i) => gradient.addColorStop(offsets[i], color));
    entries.set(ctx, { colors: [...colors], gradient });
    return gradient;
  };
}
