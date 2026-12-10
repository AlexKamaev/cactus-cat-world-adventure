import Phaser from "phaser";
import {
  drawRiverTreeShape,
  riverTreeInfo,
  RIVER_TREE_GROUND_Y,
} from "./river-trees";
import { withRenderTarget } from "./graphics";
import { parallax } from "./parallax";
import { wind } from "./wind";
import { G, W } from "./config";
import { webglTrial } from "./render-backend";
import { FOREST_PIPELINE } from "./world-palette";
import { RIVER_LAYERS } from "./river-layers";
import { riverWorldX } from "./phaser-parallax";
import {
  detailedTreeRevision,
  detailedTreeSource,
  setDetailedTreeActive,
} from "./detailed-river-tree";

const POSES = 5,
  CACHE_LIMIT = 32;
const ATLAS_KEY = "river-forest-atlas",
  CELL_W = 200,
  CELL_H = 320;
interface TreeTexture<
  T extends Phaser.Textures.Texture = Phaser.Textures.CanvasTexture,
> {
  key: string;
  day: HTMLCanvasElement | HTMLImageElement;
  night: HTMLCanvasElement | HTMLImageElement;
  texture: T;
  slot: number;
  width: number;
  height: number;
  rootX: number;
  rootY: number;
  dark: number;
  lean: number;
  revision: number;
  pose?: number;
  blend?: number;
  scale?: number;
}
function buffer(width: number, height: number) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  return canvas;
}
function bakeTree(index: number, layer: number, poses = POSES) {
  const tree = riverTreeInfo(index, layer),
    rootX = Math.ceil(96 * tree.scale) + 3,
    rootY = Math.ceil((tree.height * 1.5 + 16) * tree.scale) + 4,
    width = rootX * 2,
    height = rootY + 8;
  const day = buffer(width * poses, height),
    night = buffer(width * poses, height);
  for (const [target, light] of [
    [day, 0],
    [night, 1],
  ] as const) {
    const ctx = target.getContext("2d")!;
    for (let pose = 0; pose < poses; pose++) {
      ctx.save();
      ctx.translate(pose * width + rootX, rootY);
      ctx.scale(tree.scale, tree.scale);
      withRenderTarget(ctx, () =>
        drawRiverTreeShape(
          index,
          layer,
          light,
          poses === 1 ? 0 : -1.2 + (pose * 2.4) / (poses - 1),
        ),
      );
      ctx.restore();
    }
  }

  return { day, night, rootX, rootY, width, height };
}

/** Full source poses are baked once; the visible frame blends cached light and sway poses. */
class ForestTextures {
  private entries = new Map<string, TreeTexture>();
  private texture?: Phaser.Textures.CanvasTexture;
  private free = Array.from({ length: CACHE_LIMIT }, (_, i) => i);
  private active: ReadonlySet<string> = new Set();
  constructor(private readonly scene: Phaser.Scene) {}
  begin(active: ReadonlySet<string>) {
    this.active = active;
  }
  private evict(key: string, entry: TreeTexture) {
    this.texture?.remove(key);
    this.entries.delete(key);
    this.free.push(entry.slot);
  }
  get(index: number, layer: number, dark: number, lean: number) {
    // Sub-pixel sway precision keeps the cached source stable between visible changes.
    lean = Math.round(lean * 16) / 16;
    const key = `river-tree:${layer}:${index}`;
    let entry = this.entries.get(key);
    if (entry && entry.revision !== detailedTreeRevision(index, layer)) {
      this.evict(key, entry);
      entry = undefined;
    }
    if (entry) {
      this.entries.delete(key);
      this.entries.set(key, entry);
    } else {
      if (!this.texture) {
        this.texture =
          this.scene.textures.addCanvas(
            ATLAS_KEY,
            buffer(8 * CELL_W, 4 * CELL_H),
          ) ?? undefined;
        if (!this.texture) throw new Error("Cannot create forest atlas");
      }
      if (!this.free.length) {
        for (const [oldKey, oldEntry] of this.entries) {
          if (!this.active.has(oldKey)) {
            this.evict(oldKey, oldEntry);
            break;
          }
        }
      }
      const slot = this.free.pop();
      if (slot === undefined) throw new Error("Forest atlas is full");
      const { day, night, rootX, rootY, width, height } = bakeTree(
        index,
        layer,
      );
      const texture = this.texture;
      texture.add(
        key,
        0,
        (slot % 8) * CELL_W,
        Math.floor(slot / 8) * CELL_H,
        width,
        height,
      );
      entry = {
        key,
        day,
        night,
        texture,
        slot,
        width,
        height,
        rootX,
        rootY,
        dark: NaN,
        lean: NaN,
        revision: detailedTreeRevision(index, layer),
      };
      this.entries.set(key, entry);
    }
    if (entry.dark !== dark || entry.lean !== lean) {
      const pose = Math.max(
        0,
        Math.min(POSES - 1, ((lean + 1.2) / 2.4) * (POSES - 1)),
      );
      const first = Math.min(POSES - 2, Math.floor(pose)),
        blend = pose - first;
      const ctx = entry.texture.getContext(),
        dx = (entry.slot % 8) * CELL_W,
        dy = Math.floor(entry.slot / 8) * CELL_H;
      ctx.save();
      ctx.globalCompositeOperation = "copy";
      ctx.globalAlpha = 1;
      ctx.clearRect(dx, dy, entry.width, entry.height);
      ctx.globalCompositeOperation = "lighter";
      for (const [source, weight] of [
        [entry.day, 1 - dark],
        [entry.night, dark],
      ] as const) {
        if (weight === 0) continue;
        for (const [frame, alpha] of [
          [first, 1 - blend],
          [first + 1, blend],
        ] as const) {
          if (alpha === 0) continue;
          ctx.globalAlpha = weight * alpha;
          ctx.drawImage(
            source,
            frame * entry.width,
            0,
            entry.width,
            entry.height,
            dx,
            dy,
            entry.width,
            entry.height,
          );
        }
      }
      ctx.restore();
      entry.dark = dark;
      entry.lean = lean;
    }
    return entry;
  }
  trim(active: ReadonlySet<string>) {
    for (const [key] of this.entries) {
      if (this.entries.size <= CACHE_LIMIT) break;
      if (!active.has(key)) {
        this.evict(key, this.entries.get(key)!);
      }
    }
  }
  destroy() {
    if (this.texture) this.scene.textures.remove(ATLAS_KEY);
    this.texture = undefined;
    this.entries.clear();
  }
}
/** One decoded day/night PNG per model; sway is a vertex transform, not a baked atlas. */
class WebGLForestTextures {
  private entries = new Map<string, TreeTexture<Phaser.Textures.Texture>>();
  constructor(private readonly scene: Phaser.Scene) {}
  begin(_active: ReadonlySet<string>) {}
  get(
    index: number,
    layer: number,
    dark: number,
    lean: number,
  ): TreeTexture<Phaser.Textures.Texture> {
    const key = `river-gpu-tree:${layer}:${index}`;
    let entry = this.entries.get(key);
    if (entry && entry.revision !== detailedTreeRevision(index, layer)) {
      this.scene.textures.remove(key);
      this.entries.delete(key);
      entry = undefined;
    }
    if (entry) {
      this.entries.delete(key);
      this.entries.set(key, entry);
    } else {
      const ready = detailedTreeSource(index, layer);
      if (ready) {
        const texture = this.scene.textures.addImage(key, ready.image);
        if (!texture) throw new Error("Cannot load forest PNG");
        texture.add(
          0,
          0,
          0,
          0,
          ready.image.naturalWidth,
          ready.image.naturalHeight / 2,
        );
        entry = {
          ...ready.art,
          day: ready.image,
          night: ready.image,
          key,
          texture,
          slot: -1,
          dark,
          lean,
          scale: riverTreeInfo(index, layer).scale,
          pose: 0,
          revision: detailedTreeRevision(index, layer),
        };
      } else {
        // A cheap single neutral pose keeps every tree visible while its PNG loads.
        const baked = bakeTree(index, layer, 1),
          source = buffer(baked.width, baked.height * 2),
          ctx = source.getContext("2d")!;
        ctx.drawImage(baked.day, 0, 0);
        ctx.drawImage(baked.night, 0, baked.height);
        const texture = this.scene.textures.addCanvas(key, source);
        if (!texture) throw new Error("Cannot create fallback forest texture");
        texture.add(0, 0, 0, 0, baked.width, baked.height);
        entry = {
          ...baked,
          day: source,
          night: source,
          key,
          texture,
          slot: -1,
          dark,
          lean,
          scale: 1,
          pose: 0,
          revision: detailedTreeRevision(index, layer),
        };
      }
      this.entries.set(key, entry);
    }
    entry.lean = lean;
    return entry;
  }
  trim(active: ReadonlySet<string>) {
    for (const [key] of this.entries) {
      if (this.entries.size <= CACHE_LIMIT) break;
      if (!active.has(key)) {
        this.scene.textures.remove(key);
        this.entries.delete(key);
      }
    }
  }
  destroy() {
    for (const [key] of this.entries) this.scene.textures.remove(key);
    this.entries.clear();
  }
}

function swayTint(
  lean: number,
  texture: { height: number; rootY: number; scale?: number },
  modelHeight: number,
  stretch = 1,
) {
  const amplitude =
    ((lean * texture.height * (texture.scale ?? 1)) / modelHeight) * stretch;
  const sway = Math.max(
    1,
    Math.min(255, Math.round(128 + (amplitude / 3) * 127)),
  );
  const root = Math.round((texture.rootY / texture.height) * 255);
  return (sway << 16) | (root << 8);
}
interface ForestLayer {
  outer: Phaser.GameObjects.Container;
  inner: Phaser.GameObjects.Container;
  trees: Phaser.GameObjects.Image[];
  reflections: Phaser.GameObjects.Image[];
}
export class PhaserRiverForest {
  private readonly textures: ForestTextures | WebGLForestTextures;
  private readonly layers: ForestLayer[] = [];
  constructor(private readonly scene: Phaser.Scene) {
    this.textures = webglTrial
      ? new WebGLForestTextures(scene)
      : new ForestTextures(scene);
    for (let layer = 0; layer < 3; layer++) {
      const outer = scene.add
        .container(0, RIVER_TREE_GROUND_Y)
        .setDepth(RIVER_LAYERS.forest[layer])
        .setScrollFactor(
          webglTrial ? parallax.layer(`riverForest${layer}`).rate : 0,
          0,
        )
        .setName(`river-forest-${layer}`);
      const inner = scene.add.container(0, 0);
      outer.add(inner);
      this.layers.push({ outer, inner, trees: [], reflections: [] });
    }
  }
  sync(visible: boolean, dark: number, time: number, distance: number) {
    const active = new Set<string>();
    const view = parallax.sample(180, distance);
    if (visible)
      for (let layer = 0; layer < 3; layer++)
        for (let index = 0; index < 24; index++) {
          const x = view.x(
            `riverForest${layer}`,
            index * 135 + (index % 3) * 21,
          );
          if (x >= -120 && x <= W + 120)
            active.add(
              `${webglTrial ? "river-gpu-tree" : "river-tree"}:${layer}:${index}`,
            );
        }
    setDetailedTreeActive(
      new Set([...active].map((key) => key.split(":").slice(-2).join(":"))),
    );
    this.textures.begin(active);
    // Exact shear decomposition into native Phaser container transforms: R * S * R.
    const shear = -wind.current.bend * 0.008;
    const angle = 0.5 * Math.atan2(2 * shear, shear * shear);
    const stretch = (Math.hypot(shear, 2) + Math.abs(shear)) / 2;
    const counterAngle = Math.atan2(
      -Math.sin(angle) * stretch,
      Math.cos(angle) / stretch,
    );
    this.layers.forEach(({ outer, inner, trees, reflections }, layer) => {
      outer.setVisible(visible);
      for (const reflection of reflections) reflection?.setVisible(false);
      if (!visible) return;
      outer.setRotation(angle).setScale(stretch, 1 / stretch);
      inner.setRotation(counterAngle);
      for (let index = 0; index < 24; index++) {
        const x = view.x(`riverForest${layer}`, index * 135 + (index % 3) * 21);
        let image = trees[index];
        if (x < -120 || x > W + 120) {
          image?.setVisible(false);
          continue;
        }
        const model = riverTreeInfo(index, layer),
          lean = Math.sin(time * 0.55 + model.seed) * 1.2;
        const texture = this.textures.get(index, layer, dark, lean);
        if (!image) {
          image = this.scene.make.image({
            x: 0,
            y: 0,
            key: webglTrial ? texture.key : ATLAS_KEY,
            frame: webglTrial ? texture.pose : texture.key,
            add: false,
          });
          image.setName(`river-tree-${layer}-${index}`);
          inner.add(image);
          trees[index] = image;
        }
        image
          .setTexture(
            webglTrial ? texture.key : ATLAS_KEY,
            webglTrial ? texture.pose : texture.key,
          )
          .setOrigin(
            texture.rootX / texture.width,
            texture.rootY / texture.height,
          )
          .setPosition(
            webglTrial
              ? riverWorldX(
                  `riverForest${layer}`,
                  index * 135 + (index % 3) * 21,
                  distance,
                )
              : x,
            0,
          )
          .setVisible(true);
        if (webglTrial)
          image
            .setPipeline(FOREST_PIPELINE)
            .setScale(texture.scale ?? 1)
            .setTint(swayTint(lean, texture, model.height));
        if (webglTrial) {
          let reflection = reflections[index];
          if (!reflection) {
            reflection = this.scene.add
              .image(0, 0, texture.key, texture.pose)
              .setDepth(RIVER_LAYERS.reflections + layer * 0.00001)
              .setScrollFactor(parallax.layer(`riverForest${layer}`).rate, 0)
              .setPipeline(FOREST_PIPELINE)
              .setName(`river-reflection-${layer}-${index}`);
            reflections[index] = reflection;
          }
          reflection
            .setTexture(texture.key, texture.pose)
            .setOrigin(
              texture.rootX / texture.width,
              texture.rootY / texture.height,
            )
            .setPosition(
              riverWorldX(
                `riverForest${layer}`,
                index * 135 + (index % 3) * 21,
                distance,
              ) +
                Math.sin(time * 1.2 + index) * 1.5,
              G - 22,
            )
            .setScale(
              (texture.scale ?? 1) * (1 + Math.sin(time + index) * 0.012),
              -(texture.scale ?? 1) * 0.42,
            )
            .setTint(
              swayTint(
                lean,
                texture,
                model.height,
                1 + Math.sin(time + index) * 0.012,
              ),
            )
            .setAlpha(0.16 - layer * 0.015)
            .setVisible(true);
        }
        active.add(texture.key);
      }
    });
    this.textures.trim(active);
  }
  /** Canvas reuses the already blended forest atlas; no extra tree cache or upload. */
  drawReflections(ctx: CanvasRenderingContext2D, time: number) {
    ctx.save();
    for (let band = 0; band < 6; band++) {
      const y = G - 22 + band * 16;
      ctx.save();
      ctx.beginPath();
      // Keep the running path dry while reflecting into both visible water areas.
      if (y < G) ctx.rect(0, y, W, Math.min(15, G - y));
      if (y + 15 > G + 16)
        ctx.rect(0, Math.max(y, G + 16), W, y + 15 - Math.max(y, G + 16));
      ctx.clip();
      const ripple = Math.sin(time * 1.4 + band * 1.8) * 2;
      for (const { trees } of this.layers)
        for (const image of trees) {
          if (!image?.visible) continue;
          const frame = image.frame;
          ctx.save();
          ctx.translate(image.x + ripple, G - 22);
          ctx.scale(1, -0.42);
          ctx.globalAlpha = 0.16 * (1 - band * 0.14);
          ctx.drawImage(
            frame.source.image as CanvasImageSource,
            frame.cutX,
            frame.cutY,
            frame.cutWidth,
            frame.cutHeight,
            -image.displayOriginX,
            -image.displayOriginY,
            frame.width,
            frame.height,
          );
          ctx.restore();
        }
      ctx.restore();
    }
    ctx.restore();
  }
  destroy() {
    for (const { outer, reflections } of this.layers) {
      outer.destroy();
      for (const reflection of reflections) reflection?.destroy();
    }
    this.layers.length = 0;
    this.textures.destroy();
  }
}
