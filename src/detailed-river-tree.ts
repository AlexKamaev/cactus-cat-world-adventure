import { treeAtlases } from "./generated/tree-atlases";
interface Art {
  png: string;
  width: number;
  height: number;
  rootX: number;
  rootY: number;
}
interface Entry {
  image: HTMLImageElement;
  art: Art;
  state: "queued" | "loading" | "ready" | "failed";
  mixed?: HTMLCanvasElement;
  dark: number;
}
const assets: Readonly<Record<string, Art>> = treeAtlases;
const images = new Map<string, Entry>(),
  versions = new Map<string, number>();
let active = new Set<string>(),
  base = "",
  running = 0,
  warming = false,
  queued = 0;
export function disposeDetailedTrees() {
  for (const entry of images.values()) {
    entry.image.onload = null;
    entry.image.onerror = null;
    entry.image.src = "";
  }
  warming = false;
  queued = 0;
  images.clear();
  versions.clear();
  active.clear();
  running = 0;
}
export function configureDetailedTrees(url: string) {
  disposeDetailedTrees();
  base = url;
}
export function detailedTreeRevision(index: number, layer: number) {
  return versions.get(layer + ":" + index) ?? 0;
}
function trim() {
  for (const [key, entry] of images) {
    if (images.size <= (warming ? Object.keys(assets).length : 32)) break;
    if (active.has(key)) continue;
    if (entry.state === "loading") running--;
    if (entry.state === "queued") queued--;
    entry.image.onload = null;
    entry.image.onerror = null;
    entry.image.src = "";
    images.delete(key);
  }
}
function pump() {
  if (!queued || running >= 4) return;
  // Visible models have priority over background menu downloads.
  for (let pass = 0; pass < 2; pass++) {
    for (const [key, entry] of images) {
      if (running >= 4) return;
      if (
        entry.state !== "queued" ||
        active.has(key) !== (pass === 0) ||
        (!warming && pass === 1)
      )
        continue;
      queued--;
      entry.state = "loading";
      running++;
      const finish = (ready: boolean) => {
        if (images.get(key) !== entry) return;
        running--;
        entry.state = ready ? "ready" : "failed";
        if (ready) versions.set(key, (versions.get(key) ?? 0) + 1);
        trim();
        pump();
      };
      entry.image.onload = () => {
        void entry.image.decode().then(
          () => finish(true),
          () => finish(false),
        );
      };
      entry.image.onerror = () => finish(false);
      entry.image.src = base + entry.art.png;
    }
  }
}
function request(index: number, layer: number) {
  const key = layer + ":" + index;
  let entry = images.get(key);
  if (entry) return entry;
  const art = assets["tree-" + layer + "-" + index];
  if (!art) return undefined;
  const image = new Image();
  image.decoding = "async";
  entry = { image, art, state: "queued", dark: NaN };
  images.set(key, entry);
  queued++;
  return entry;
}
export function setDetailedTreeActive(keys: ReadonlySet<string>) {
  active = new Set(keys);
  for (const key of active) {
    const [layer, index] = key.split(":").map(Number);
    request(index, layer);
  }
  trim();
  pump();
}

/** Fetch and decode all forest models while the menu is open; GPU textures remain bounded. */
export function preloadDetailedTrees() {
  if (warming) return;
  warming = true;
  for (const name of Object.keys(assets)) {
    const [, layer, index] = name.split("-").map(Number);
    request(index, layer);
  }
  pump();
}

/** Native WebGL uses the decoded PNG directly, without repainting it into sway atlases. */
export function detailedTreeSource(index: number, layer: number) {
  const entry = request(index, layer);
  return entry?.state === "ready"
    ? { image: entry.image, art: entry.art }
    : undefined;
}
/** Source PNGs are loaded only for visible models; forest texture caches rebake on readiness. */
export function drawDetailedRiverTree(
  ctx: CanvasRenderingContext2D,
  dark: number,
  lean: number,
  index: number,
  layer: number,
) {
  const entry = request(index, layer);
  if (!entry || entry.state !== "ready") return false;
  const { image, art } = entry,
    sw = image.naturalWidth,
    sh = image.naturalHeight / 2;
  let source: CanvasImageSource = image,
    sy = dark === 1 ? sh : 0;
  if (dark !== 0 && dark !== 1) {
    if (!entry.mixed) {
      entry.mixed = document.createElement("canvas");
      entry.mixed.width = sw;
      entry.mixed.height = sh;
    }
    if (entry.dark !== dark) {
      const c = entry.mixed.getContext("2d")!;
      c.save();
      c.globalCompositeOperation = "copy";
      c.globalAlpha = 1 - dark;
      c.drawImage(image, 0, 0, sw, sh, 0, 0, sw, sh);
      c.globalCompositeOperation = "lighter";
      c.globalAlpha = dark;
      c.drawImage(image, 0, sh, sw, sh, 0, 0, sw, sh);
      c.restore();
      entry.dark = dark;
    }
    source = entry.mixed;
    sy = 0;
  }
  const modelHeight = 115 + (((index * 47 + layer * 113) * 13) % 72);
  ctx.save();
  ctx.transform(1, 0, -lean / modelHeight, 1, 0, 0);
  ctx.drawImage(
    source,
    0,
    sy,
    sw,
    sh,
    -art.rootX,
    -art.rootY,
    art.width,
    art.height,
  );
  ctx.restore();
  return true;
}
