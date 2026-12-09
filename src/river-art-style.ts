import { c, shade, withRenderTarget } from "./graphics";

export const RIVER_ART_REVISION = 2;

/** Volume is baked into source artwork, never a per-frame WebGL filter. */
export function riverVolume(
  day: string,
  night: string,
  dark: number,
  top: number,
  bottom: number,
) {
  const base = shade(day, night, dark);
  const gradient = c.createLinearGradient(0, top, 0, bottom);
  gradient.addColorStop(0, shade(base, "#dce8bc", 0.32));
  gradient.addColorStop(0.38, base);
  gradient.addColorStop(1, shade(base, "#213d47", 0.38));
  return gradient;
}

interface CachedArt {
  source: HTMLCanvasElement;
  mixed: HTMLCanvasElement;
  dark: number;
}
const cache = new Map<string, CachedArt>();

/** Bounded Canvas cache for detailed stationary shapes; native renderers reuse atlases. */
export function drawRiverStatic(
  key: string,
  width: number,
  height: number,
  rootX: number,
  rootY: number,
  dark: number,
  paint: (dark: number) => void,
) {
  let art = cache.get(key);
  if (!art) {
    const source = document.createElement("canvas");
    source.width = width * 2;
    source.height = height * 4;
    const ctx = source.getContext("2d")!;
    for (let light = 0; light <= 1; light++) {
      ctx.save();
      ctx.scale(2, 2);
      ctx.translate(rootX, rootY + light * height);
      withRenderTarget(ctx, () => paint(light));
      ctx.restore();
    }
    const mixed = document.createElement("canvas");
    mixed.width = width * 2;
    mixed.height = height * 2;
    art = { source, mixed, dark: NaN };
    cache.set(key, art);
    if (cache.size > 48) cache.delete(cache.keys().next().value!);
  } else {
    cache.delete(key);
    cache.set(key, art);
  }
  const blend = Math.round(dark * 32) / 32;
  if (blend !== art.dark) {
    const ctx = art.mixed.getContext("2d")!;
    ctx.clearRect(0, 0, width * 2, height * 2);
    ctx.globalCompositeOperation = "source-over";
    ctx.globalAlpha = 1 - blend;
    ctx.drawImage(
      art.source,
      0,
      0,
      width * 2,
      height * 2,
      0,
      0,
      width * 2,
      height * 2,
    );
    ctx.globalCompositeOperation = "lighter";
    ctx.globalAlpha = blend;
    ctx.drawImage(
      art.source,
      0,
      height * 2,
      width * 2,
      height * 2,
      0,
      0,
      width * 2,
      height * 2,
    );
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "source-over";
    art.dark = blend;
  }
  c.drawImage(art.mixed, -rootX, -rootY, width, height);
}
