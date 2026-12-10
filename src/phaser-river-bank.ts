import Phaser from "phaser";
import { RIVER_REED_COUNT, RIVER_REED_SPACING, riverGrassSway } from "./river";
import { mod } from "./graphics";
import {
  RIVER_LIGHT_PIPELINE,
  RIVER_BRIGHT_PIPELINE,
} from "./river-light-pipeline";
import { REED_PIPELINE, REED_BRIGHT_PIPELINE } from "./river-reed-pipeline";
import { wind } from "./wind";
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
    const cabin = "river-bank-cabins";
    this.cabins = [0, 1].map((i) => this.image(cabin, i, RIVER_LAYERS.huts));
    const bank = "river-bank-edge";
    this.image(bank, 0, RIVER_LAYERS.bank)
      .setPosition(0, G - 28)
      .setDisplaySize(W, 13);
    const lily = "river-bank-lilies";
    this.lilies = Array.from({ length: 10 }, (_, i) =>
      this.image(
        lily,
        i % 3 === 0 ? (i % 2 ? 6 : 0) : 12,
        RIVER_LAYERS.surface,
      ),
    );
    const reed = "river-bank-reeds";
    this.reeds = Array.from({ length: RIVER_REED_COUNT }, () =>
      this.image(reed, 0, RIVER_LAYERS.reeds).setPipeline(REED_PIPELINE),
    );
    const strip = "river-bank-strip";
    this.image(strip, 0, RIVER_LAYERS.path)
      .setPosition(0, G)
      .setDisplaySize(W, 16);
    const grass = "river-bank-grass";
    this.grass = Array.from({ length: 46 }, () =>
      this.image(grass, 0, RIVER_LAYERS.grass),
    );
    const patch = "river-bank-patch";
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
  private image(key: string, frame: number, depth: number) {
    const image = this.scene.add
      .image(0, 0, key, frame)
      .setOrigin(0)
      .setDepth(depth)
      .setScrollFactor(0)
      .setVisible(false)
      .setPipeline(
        /^river-bank-(strip|grass|patch|lilies)$/.test(key)
          ? RIVER_BRIGHT_PIPELINE
          : RIVER_LIGHT_PIPELINE,
      );
    image.setName(key);
    this.images.push(image);
    return image;
  }
  sync(visible: boolean) {
    for (const image of this.images) image.setVisible(visible);
    if (!visible) return;
    for (const image of this.images) {
      if (/^river-bank-(strip|grass|patch|lilies)$/.test(image.texture.key))
        image.setPipeline(
          civilization.enabled ? RIVER_LIGHT_PIPELINE : RIVER_BRIGHT_PIPELINE,
        );
    }
    for (const image of this.reeds)
      image.setPipeline(
        civilization.enabled ? REED_PIPELINE : REED_BRIGHT_PIPELINE,
      );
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
