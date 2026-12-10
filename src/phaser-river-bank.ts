import Phaser from "phaser";
import {
  drawRiverCabin,
  drawRiverLily,
  drawRiverReeds,
  RIVER_REED_COUNT,
  RIVER_REED_SPACING,
  drawRiverGrassBlade,
  riverGrassSway,
} from "./river";
import { withRenderTarget, mod, shade } from "./graphics";
import { RIVER_LIGHT_PIPELINE } from "./river-light-pipeline";
import { REED_PIPELINE } from "./river-reed-pipeline";
import { bendForGust, wind } from "./wind";
import { game } from "./state";
import { G, W } from "./config";
import { parallax } from "./parallax";
import { civilization } from "./civilization";
import { dayCycle } from "./day-cycle";
import { RIVER_LAYERS, riverSurfaceDepth } from "./river-layers";
import { riverWorldX } from "./phaser-parallax";

/** Fixed immutable atlases: light/sway never repaint the river bank. */
export class PhaserRiverBank {
  private readonly keys: string[] = [];
  private readonly images: Phaser.GameObjects.Image[] = [];
  private readonly cabins: Phaser.GameObjects.Image[];
  private readonly lilies: Phaser.GameObjects.Image[];
  private readonly reeds: Phaser.GameObjects.Image[];
  private readonly grass: Phaser.GameObjects.Image[];
  private readonly patches: Phaser.GameObjects.Image[];

  constructor(private readonly scene: Phaser.Scene) {
    const cabin = this.atlas("cabins", 168, 128, 2, 2, (index, dark, c) => {
      c.translate(16, 118 - (G - 29));
      withRenderTarget(c, () => drawRiverCabin(0, dark, index));
    });
    this.cabins = [0, 1].map((i) => this.image(cabin, i, RIVER_LAYERS.huts));
    const bank = this.atlas("edge", 2, 13, 1, 1, (_, dark, c) => {
      c.fillStyle = shade("#7a9958", "#3f5b54", dark);
      c.fillRect(0, 0, 2, 13);
    });
    this.image(bank, 0, RIVER_LAYERS.bank)
      .setPosition(0, G - 28)
      .setDisplaySize(W, 13);
    const lily = this.atlas("lilies", 36, 24, 18, 6, (index, dark, c) => {
      c.translate(17, 13);
      // Six opening poses for each of pink, white and plain leaves.
      const variant = Math.floor(index / 6),
        opening = (index % 6) / 5;
      withRenderTarget(c, () =>
        drawRiverLily(dark, variant === 0 ? 0 : variant === 1 ? 3 : 1, opening),
      );
    });
    this.lilies = Array.from({ length: 10 }, (_, i) =>
      this.image(
        lily,
        i % 3 === 0 ? (i % 2 ? 6 : 0) : 12,
        RIVER_LAYERS.surface,
      ),
    );
    const reed = this.atlas("reeds", 80, 72, 192, 16, (index, dark, c) => {
      const variant = Math.floor(index / 48),
        gust = 0.5 + Math.floor((index % 48) / 16),
        phase = index % 16;
      c.translate(24, 68 - (G - 19));
      withRenderTarget(c, () =>
        drawRiverReeds(
          0,
          dark,
          variant,
          (phase * Math.PI * 2) / 16,
          gust,
          bendForGust(gust),
        ),
      );
    });
    this.reeds = Array.from({ length: RIVER_REED_COUNT }, () =>
      this.image(reed, 0, RIVER_LAYERS.reeds).setPipeline(REED_PIPELINE),
    );
    const strip = this.atlas("strip", 2, 16, 1, 1, (_, dark, c) => {
      c.fillStyle = shade("#577943", "#304b41", dark);
      c.fillRect(0, 0, 2, 13);
      c.fillStyle = shade("#776c47", "#424e49", dark);
      c.fillRect(0, 11, 2, 5);
      c.fillStyle = shade("#6c9848", "#365849", dark);
      c.fillRect(0, 0, 2, 4);
    });
    this.image(strip, 0, RIVER_LAYERS.path)
      .setPosition(0, G)
      .setDisplaySize(W, 16);
    const grass = this.atlas("grass", 24, 18, 390, 26, (index, dark, c) => {
      const variant = Math.floor(index / 65),
        sway = -4 + (index % 65) / 8;
      c.translate(12, 12);
      withRenderTarget(c, () => drawRiverGrassBlade(variant, dark, sway));
    });
    this.grass = Array.from({ length: 46 }, () =>
      this.image(grass, 0, RIVER_LAYERS.grass),
    );
    const patch = this.atlas("patch", 12, 4, 1, 1, (_, dark, c) => {
      c.fillStyle = shade("#91b962", "#537664", dark);
      c.beginPath();
      c.ellipse(6, 2, 4, 1, 0, 0, Math.PI * 2);
      c.fill();
    });
    this.patches = Array.from({ length: 12 }, () =>
      this.image(patch, 0, RIVER_LAYERS.grassPatches),
    );
    for (const [pool, layer] of [
      [this.cabins, "riverHuts"],
      [this.lilies, "riverLilies"],
      [this.reeds, "riverReeds"],
      [this.grass, "riverGrass"],
      [this.patches, "riverGrass"],
    ] as const)
      for (const image of pool)
        image.setScrollFactor(parallax.layer(layer).rate, 0);
  }
  private atlas(
    name: string,
    width: number,
    height: number,
    count: number,
    columns: number,
    draw: (index: number, dark: number, c: CanvasRenderingContext2D) => void,
  ) {
    const key = `river-bank-${name}`,
      rows = Math.ceil(count / columns);
    const source = document.createElement("canvas");
    source.width = width * columns;
    source.height = height * rows * 2;
    const c = source.getContext("2d")!;
    for (let dark = 0; dark <= 1; dark++)
      for (let i = 0; i < count; i++) {
        c.save();
        c.translate(
          (i % columns) * width,
          (Math.floor(i / columns) + dark * rows) * height,
        );
        c.beginPath();
        c.rect(0, 0, width, height);
        c.clip();
        draw(i, dark, c);
        c.restore();
      }
    const texture = this.scene.textures.addCanvas(key, source);
    if (!texture) throw new Error("Cannot create river bank atlas");
    for (let i = 0; i < count; i++)
      texture.add(
        i,
        0,
        (i % columns) * width,
        Math.floor(i / columns) * height,
        width,
        height,
      );
    this.keys.push(key);
    return key;
  }
  private image(key: string, frame: number, depth: number) {
    const image = this.scene.add
      .image(0, 0, key, frame)
      .setOrigin(0)
      .setDepth(depth)
      .setScrollFactor(0)
      .setVisible(false)
      .setPipeline(RIVER_LIGHT_PIPELINE);
    image.setName(key);
    this.images.push(image);
    return image;
  }
  sync(visible: boolean) {
    for (const image of this.images) image.setVisible(visible);
    if (!visible) return;
    const view = parallax.sample(game.elapsed, game.distance);
    this.cabins.forEach((image, i) => {
      const x = view.x("riverHuts", 650 + i * 3300);
      image
        .setPosition(
          riverWorldX("riverHuts", 650 + i * 3300, game.distance) - 16,
          G - 29 - 118,
        )
        .setVisible(
          (!civilization.enabled || civilization.current.cabins) &&
            x >= -180 &&
            x <= W + 40,
        );
    });
    this.lilies.forEach((image, i) =>
      image
        .setFrame(
          (i % 3 === 0 ? (i % 2 ? 6 : 0) : 12) +
            Math.round(dayCycle.sample(game.elapsed).dark * 5),
        )
        .setPosition(
          riverWorldX("riverLilies", i * 190, game.distance),
          G + 18 + (i % 4) * 21 + Math.sin(game.clock * 1.9 + i) * 0.9,
        )
        .setOrigin(17 / 36, 13 / 24)
        .setRotation(Math.sin(game.clock * 0.65 + i) * 0.04)
        .setDepth(riverSurfaceDepth(image.y)),
    );
    const gust = Math.max(0, Math.min(1.99999, wind.current.gust - 0.5));
    this.reeds.forEach((image, i) => {
      const x = view.x("riverReeds", i * RIVER_REED_SPACING),
        phase = (mod(game.clock * 1.4 + i, Math.PI * 2) * 16) / (Math.PI * 2);
      const pose = Math.floor(phase),
        gustPose = Math.floor(gust);
      image
        .setPosition(
          riverWorldX("riverReeds", i * RIVER_REED_SPACING, game.distance) - 24,
          G - 19 - 68,
        )
        .setVisible(x >= -60 && x <= W + 60)
        .setFrame((i % 4) * 48 + gustPose * 16 + pose);
      image.setTint(
        (Math.round((phase - pose) * 255) << 16) |
          (Math.round((gust - gustPose) * 255) << 8) |
          (pose === 15 ? 255 : 0),
      );
    });
    this.grass.forEach((image, i) =>
      image
        .setPosition(
          riverWorldX("riverGrass", i * 23, game.distance) - 12,
          G + 2 - 12,
        )
        .setFrame(
          (i % 6) * 65 +
            Math.max(
              0,
              Math.min(64, Math.round((riverGrassSway(game.clock, i) + 4) * 8)),
            ),
        ),
    );
    this.patches.forEach((image, i) =>
      image.setPosition(
        riverWorldX("riverGrass", i * 4 * 23, game.distance) + 2,
        G + 4,
      ),
    );
  }
  destroy() {
    for (const image of this.images) image.destroy();
    for (const key of this.keys) this.scene.textures.remove(key);
  }
}
