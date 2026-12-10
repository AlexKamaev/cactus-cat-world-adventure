import Phaser from "phaser";
import { riverTreeInfo, RIVER_TREE_GROUND_Y } from "./river-trees";
import { parallax } from "./parallax";
import { wind } from "./wind";
import { G, W } from "./config";
import { FOREST_PIPELINE } from "./world-palette";
import { RIVER_LAYERS } from "./river-layers";
import { riverWorldX } from "./phaser-parallax";
import {
  detailedTreeRevision,
  detailedTreeSource,
  setDetailedTreeActive,
} from "./detailed-river-tree";

const CACHE_LIMIT = 32;
interface TreeTexture<
  T extends Phaser.Textures.Texture = Phaser.Textures.Texture,
> {
  key: string;
  day: HTMLImageElement;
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
class WebGLForestTextures {
  private entries = new Map<string, TreeTexture<Phaser.Textures.Texture>>();
  constructor(private readonly scene: Phaser.Scene) {}
  begin(_active: ReadonlySet<string>) {}
  get(
    index: number,
    layer: number,
    dark: number,
    lean: number,
  ): TreeTexture<Phaser.Textures.Texture> | undefined {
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
      } else return undefined;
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
  private readonly textures: WebGLForestTextures;
  private readonly layers: ForestLayer[] = [];
  constructor(private readonly scene: Phaser.Scene) {
    this.textures = new WebGLForestTextures(scene);
    for (let layer = 0; layer < 3; layer++) {
      const outer = scene.add
        .container(0, RIVER_TREE_GROUND_Y)
        .setDepth(RIVER_LAYERS.forest[layer])
        .setScrollFactor(parallax.layer(`riverForest${layer}`).rate, 0)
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
            active.add(`river-gpu-tree:${layer}:${index}`);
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
        if (!texture) {
          image?.setVisible(false);
          continue;
        }
        if (!image) {
          image = this.scene.make.image({
            x: 0,
            y: 0,
            key: texture.key,
            frame: texture.pose,
            add: false,
          });
          image.setName(`river-tree-${layer}-${index}`);
          inner.add(image);
          trees[index] = image;
        }
        image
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
            ),
            0,
          )
          .setVisible(true);
        image
          .setPipeline(FOREST_PIPELINE)
          .setScale(texture.scale ?? 1)
          .setTint(swayTint(lean, texture, model.height));
        {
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
  destroy() {
    for (const { outer, reflections } of this.layers) {
      outer.destroy();
      for (const reflection of reflections) reflection?.destroy();
    }
    this.layers.length = 0;
    this.textures.destroy();
  }
}
