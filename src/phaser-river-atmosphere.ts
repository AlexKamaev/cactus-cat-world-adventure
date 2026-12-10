import Phaser from "phaser";
import { W, H, G } from "./config";
import { dayCycle, STAR_GLINT_COUNT } from "./day-cycle";
import { civilization } from "./civilization";
import { riverWaterColors } from "./river-vivid";
import { game } from "./state";
import { weather } from "./weather";
import { mod } from "./graphics";
import { wind } from "./wind";
import { sampleRiverWater } from "./river-water";
import { WORLD_PIPELINE } from "./world-palette";
import { SKY_PIPELINE, WATER_PIPELINE, HAZE_PIPELINE } from "./river-pipelines";
import { RIVER_LIGHT_PIPELINE } from "./river-light-pipeline";
import { RIVER_LAYERS } from "./river-layers";

/** Native sky, water and atmosphere. Immutable PNG artwork is prepared by the sprite workflow. */
export class PhaserRiverAtmosphere {
  private readonly images: Phaser.GameObjects.Image[] = [];
  private readonly keys: string[] = [];
  private readonly sky: Phaser.GameObjects.Image;
  private readonly water: Phaser.GameObjects.Image;
  private readonly haze: Phaser.GameObjects.Image;
  private readonly sun: Phaser.GameObjects.Image;
  private readonly moon: Phaser.GameObjects.Image;
  private readonly meteor: Phaser.GameObjects.Image;
  private readonly stars: Phaser.GameObjects.Image[];
  private readonly glints: Phaser.GameObjects.Image[];
  private readonly clouds: Phaser.GameObjects.Image[];
  private readonly shadows: Phaser.GameObjects.Image[];
  private readonly rings: Phaser.GameObjects.Image[];

  constructor(private readonly scene: Phaser.Scene) {
    const white = "river-atmosphere-white";
    this.sky = this.image(white, 0)
      .setOrigin(0)
      .setDisplaySize(W, H)
      .setPipeline(SKY_PIPELINE);
    this.water = this.image(white, RIVER_LAYERS.water)
      .setOrigin(0)
      .setPosition(0, G - 22)
      .setDisplaySize(W, H - G + 22)
      .setPipeline(WATER_PIPELINE);
    this.haze = this.image(white, 0.055)
      .setOrigin(0)
      .setDisplaySize(W, H)
      .setPipeline(HAZE_PIPELINE);
    const sun = "river-atmosphere-sun";
    const moon = "river-atmosphere-moon";
    this.sun = this.image(sun, 0.005).setDisplaySize(134, 134);
    this.moon = this.image(moon, 0.005).setDisplaySize(60, 60);
    const starKey = "river-atmosphere-stars";
    const starTexture = scene.textures.get(starKey);
    starTexture.remove("0");
    this.stars = dayCycle.stars.map((star, i) => {
      starTexture.add(i, 0, (i % 10) * 16, Math.floor(i / 10) * 16, 16, 16);
      return this.image(starKey, 0.001, i)
        .setDisplaySize((8 * star.r) / 1.4, (8 * star.r) / 1.4)
        .setPosition(star.x, star.y);
    });
    const meteor = "river-atmosphere-meteor";
    this.meteor = this.image(meteor, 0.003)
      .setOrigin(0)
      .setDisplaySize(110, 60);
    const glintKey = "river-atmosphere-glint";

    this.glints = Array.from({ length: STAR_GLINT_COUNT }, () =>
      this.image(glintKey, 0.002, 0).setDisplaySize(40, 40),
    );
    const cloud = "river-atmosphere-cloud";
    scene.textures.get(cloud).add("day", 0, 0, 0, 460, 460);
    this.clouds = Array.from({ length: 10 }, () =>
      this.image(cloud, 0.056)
        .setFrame("day")
        .setPipeline(RIVER_LIGHT_PIPELINE),
    );
    const shadowKey = "river-atmosphere-shadow";
    this.keys.push(shadowKey);
    this.shadows = Array.from({ length: 2 }, () =>
      this.image(shadowKey, 0.047).setOrigin(0),
    );
    const ringKey = "river-atmosphere-rings";
    const ringTexture = scene.textures.get(ringKey);
    ringTexture.remove("0");
    for (let i = 0; i <= 136; i++)
      ringTexture.add(i, 0, (i % 8) * 88, Math.floor(i / 8) * 28, 88, 28);
    this.rings = Array.from({ length: 35 }, () =>
      this.image(ringKey, RIVER_LAYERS.ripples, 0).setDisplaySize(44, 14),
    );
  }

  private image(key: string, depth: number, frame?: number) {
    const image = this.scene.add
      .image(0, 0, key, frame)
      .setDepth(depth)
      .setScrollFactor(0)
      .setPipeline(WORLD_PIPELINE)
      .setVisible(false);
    image.setName(key);
    this.images.push(image);
    return image;
  }
  sync(visible: boolean) {
    for (const image of this.images) image.setVisible(visible);
    if (!visible) return;
    const light = dayCycle.sample(game.elapsed);
    const frame = weather.sample(game.speed, game.clock, game.distance);
    this.sun.setPosition(light.sun.x, light.sun.y).setAlpha(light.sun.opacity);
    this.moon
      .setPosition(light.moon.x, light.moon.y)
      .setAlpha(light.moon.opacity);
    this.stars.forEach((image, i) => {
      const star = dayCycle.stars[i];
      image.setAlpha(
        light.dark *
          (0.85 + 0.15 * Math.sin(game.clock * star.rate + star.phase)),
      );
    });
    const meteor = dayCycle.meteorAt(light, game.clock);
    this.meteor.setVisible(!!meteor);
    if (meteor)
      this.meteor
        .setPosition(meteor.x - 95, meteor.y - 40)
        .setAlpha(meteor.opacity);
    this.glints.forEach((image, slot) => {
      const glint = dayCycle.glintAt(light.dark, game.clock, slot);
      image.setVisible(!!glint);
      if (!glint) return;
      const size = Math.max(
        0,
        Math.min(3, Math.round(((glint.star.r - 1) * 3) / 0.8)),
      );
      const pulse = Math.round(glint.pulse * 15);
      // Scale the immutable atlas frame: no Canvas rebake or texture upload.
      const bakedRay = 6 + (1 + (size * 0.8) / 3) * 2 + (pulse / 15) * 2;
      const scale = glint.ray / bakedRay;
      image
        .setFrame(size * 16 + pulse)
        .setDisplaySize(40 * scale, 40 * scale)
        .setPosition(glint.star.x, glint.star.y)
        .setAlpha(light.dark * glint.pulse);
    });
    this.clouds.forEach((image, i) =>
      image
        .setPosition(frame.clouds[i].x, frame.clouds[i].y)
        .setAlpha(Math.min(1, frame.gust) * frame.clouds[i].opacity),
    );
    this.shadows.forEach((image, i) => {
      const width = 570 + i * 110;
      const x =
        mod(
          i * 1980 -
            game.distance * 0.12 -
            wind.current.windTime * (21 + i * 3),
          W + 3000,
        ) - 700;
      image
        .setPosition(x, G - 29 + i * 28 + Math.sin(game.clock * 0.1 + i) * 3)
        .setDisplaySize(width, 94 + i * 17)
        .setAlpha(0.17 * (1 - light.dark) + 0.02 * light.dark)
        .setVisible(x + width >= 0 && x <= W);
    });
    const water = sampleRiverWater(game.clock, game.distance, frame);
    const waterTint = Number.parseInt(
      riverWaterColors(light.dark, civilization.enabled).wave.slice(1),
      16,
    );
    this.rings.forEach((image, i) => {
      image.setVisible(i < water.count);
      if (i >= water.count) return;
      const ring = water.rings[i];
      image
        .setPosition(ring.x, ring.y)
        .setFrame(Math.min(136, Math.round((ring.radius - 2) * 8)))
        .setTint(waterTint)
        .setAlpha(ring.alpha);
    });
  }
  destroy() {
    for (const image of this.images) image.destroy();
    for (const key of this.keys) this.scene.textures.remove(key);
  }
}
