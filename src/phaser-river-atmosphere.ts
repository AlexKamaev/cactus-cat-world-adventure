import Phaser from "phaser";
import { W, H, G } from "./config";
import { dayCycle } from "./day-cycle";
import { game } from "./state";
import { weather } from "./weather";
import { mod, shade } from "./graphics";
import { cloudShadowSprite } from "./cloud-shadows";
import { wind } from "./wind";
import { sampleRiverWater } from "./river-water";
import { WORLD_PIPELINE } from "./world-palette";
import { SKY_PIPELINE, WATER_PIPELINE, HAZE_PIPELINE } from "./river-pipelines";
import { RIVER_LIGHT_PIPELINE } from "./river-light-pipeline";
import { RIVER_LAYERS } from "./river-layers";

/** Native sky, water and atmosphere. Source canvases are immutable after baking. */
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
  private readonly glint: Phaser.GameObjects.Image;
  private readonly glintTexture: Phaser.Textures.CanvasTexture;
  private glintStar = -1;
  private readonly clouds: Phaser.GameObjects.Image[];
  private readonly shadows: Phaser.GameObjects.Image[];
  private readonly rings: Phaser.GameObjects.Image[];

  constructor(private readonly scene: Phaser.Scene) {
    const white = this.bake("white", 2, 2, (c) => {
      c.fillStyle = "#ffffff";
      c.fillRect(0, 0, 2, 2);
    });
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
    const sun = this.bake("sun", 268, 268, (c) => {
      c.scale(2, 2);
      dayCycle.drawSun(c, { x: 67, y: 67, opacity: 1 });
    });
    const moon = this.bake("moon", 120, 120, (c) => {
      c.scale(2, 2);
      dayCycle.drawMoon(c, { x: 30, y: 30, opacity: 1 });
    });
    this.sun = this.image(sun, 0.005).setDisplaySize(134, 134);
    this.moon = this.image(moon, 0.005).setDisplaySize(60, 60);
    const starKey = this.bake("stars", 160, 128, (c) => {
      c.fillStyle = "#fff5dc";
      dayCycle.stars.forEach((star, i) => {
        c.beginPath();
        c.arc(
          (i % 10) * 16 + 8,
          Math.floor(i / 10) * 16 + 8,
          star.r * 2,
          0,
          Math.PI * 2,
        );
        c.fill();
      });
    });
    const starTexture = scene.textures.get(starKey);
    this.stars = dayCycle.stars.map((star, i) => {
      starTexture.add(i, 0, (i % 10) * 16, Math.floor(i / 10) * 16, 16, 16);
      return this.image(starKey, 0.001, i)
        .setDisplaySize(8, 8)
        .setPosition(star.x, star.y);
    });
    const meteor = this.bake("meteor", 220, 120, (c) => {
      c.scale(2, 2);
      const trail = c.createLinearGradient(10, 10, 95, 40);
      trail.addColorStop(0, "#c6ddff00");
      trail.addColorStop(0.65, "#d7eaff88");
      trail.addColorStop(1, "#fff6dc");
      c.shadowColor = "#d7eaff";
      c.shadowBlur = 14;
      c.strokeStyle = trail;
      c.lineWidth = 2;
      c.lineCap = "round";
      c.beginPath();
      c.moveTo(10, 10);
      c.lineTo(95, 40);
      c.stroke();
      c.fillStyle = "#fff6dc";
      c.beginPath();
      c.arc(95, 40, 1.8, 0, Math.PI * 2);
      c.fill();
    });
    this.meteor = this.image(meteor, 0.003)
      .setOrigin(0)
      .setDisplaySize(110, 60);
    const glintKey = this.bake("glint", 1280, 80, () => {});
    this.glintTexture = scene.textures.get(
      glintKey,
    ) as Phaser.Textures.CanvasTexture;
    for (let i = 0; i < 16; i++) this.glintTexture.add(i, 0, i * 80, 0, 80, 80);
    this.glint = this.image(glintKey, 0.002, 0).setDisplaySize(40, 40);
    const cloud = this.bake("cloud", 460, 920, (c) => {
      for (let dark = 0; dark <= 1; dark++) {
        c.save();
        c.translate(0, dark * 460);
        const gradient = c.createRadialGradient(230, 230, 10, 230, 230, 230);
        gradient.addColorStop(0, weather.rainColors(dark).cloud);
        gradient.addColorStop(1, "#e5bb8000");
        c.fillStyle = gradient;
        c.fillRect(0, 0, 460, 460);
        c.restore();
      }
    });
    scene.textures.get(cloud).add("day", 0, 0, 0, 460, 460);
    this.clouds = Array.from({ length: 10 }, () =>
      this.image(cloud, 0.056)
        .setFrame("day")
        .setPipeline(RIVER_LIGHT_PIPELINE),
    );
    const shadowKey = "river-atmosphere-shadow";
    scene.textures.addCanvas(shadowKey, cloudShadowSprite);
    this.keys.push(shadowKey);
    this.shadows = Array.from({ length: 2 }, () =>
      this.image(shadowKey, 0.047).setOrigin(0),
    );
    const ringKey = this.bake("rings", 704, 504, (c) => {
      c.strokeStyle = "#ffffff";
      c.lineWidth = 2;
      for (let i = 0; i <= 136; i++) {
        const radius = (2 + i / 8) * 2;
        c.beginPath();
        c.ellipse(
          (i % 8) * 88 + 44,
          Math.floor(i / 8) * 28 + 14,
          radius,
          radius * 0.23,
          0,
          0,
          Math.PI * 2,
        );
        c.stroke();
      }
    });
    const ringTexture = scene.textures.get(ringKey);
    for (let i = 0; i <= 136; i++)
      ringTexture.add(i, 0, (i % 8) * 88, Math.floor(i / 8) * 28, 88, 28);
    this.rings = Array.from({ length: 35 }, () =>
      this.image(ringKey, RIVER_LAYERS.ripples, 0).setDisplaySize(44, 14),
    );
  }

  private bake(
    name: string,
    width: number,
    height: number,
    draw: (c: CanvasRenderingContext2D) => void,
  ) {
    const key = `river-atmosphere-${name}`;
    const source = document.createElement("canvas");
    source.width = width;
    source.height = height;
    draw(source.getContext("2d")!);
    this.scene.textures.addCanvas(key, source);
    this.keys.push(key);
    return key;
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
    const glint = dayCycle.glintAt(light.dark, game.clock);
    this.glint.setVisible(!!glint);
    if (glint) {
      const index = dayCycle.stars.indexOf(glint.star);
      if (index !== this.glintStar) {
        this.glintStar = index;
        this.bakeGlint(glint.star.r);
      }
      this.glint
        .setFrame(Math.round(glint.pulse * 15))
        .setPosition(glint.star.x, glint.star.y)
        .setAlpha(light.dark * glint.pulse * 0.95);
    }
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
      shade("#b1e6ec", "#7798b8", light.dark).slice(1),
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
  private bakeGlint(radius: number) {
    const c = this.glintTexture.context;
    c.clearRect(0, 0, 1280, 80);
    for (let i = 0; i < 16; i++) {
      const ray = 6 + radius * 2 + (i / 15) * 2,
        core = radius * 0.6;
      c.save();
      c.translate(i * 80 + 40, 40);
      c.scale(2, 2);
      c.fillStyle = "#fff9e6";
      c.shadowColor = "#dceaff";
      c.shadowBlur = 10;
      c.beginPath();
      c.moveTo(0, -ray);
      c.lineTo(core, -core);
      c.lineTo(ray * 0.85, 0);
      c.lineTo(core, core);
      c.lineTo(0, ray);
      c.lineTo(-core, core);
      c.lineTo(-ray * 0.85, 0);
      c.lineTo(-core, -core);
      c.closePath();
      c.fill();
      c.restore();
    }
    this.glintTexture.refresh();
  }
  destroy() {
    for (const image of this.images) image.destroy();
    for (const key of this.keys) this.scene.textures.remove(key);
  }
}
