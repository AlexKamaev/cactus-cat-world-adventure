import Phaser from "phaser";
import { sampleRiverLife } from "./river-life-motion";
import { riverLifeAtlases } from "./generated/river-life-atlases";
import { game } from "./state";
import { G, W } from "./config";
import { RIVER_LIGHT_PIPELINE } from "./river-light-pipeline";
import { dayCycle } from "./day-cycle";
import { sampleRiverDetails } from "./river-water-details";
import { civilization } from "./civilization";
import { createEnhancedRiverSheet, enhancedRiverArt } from "./river-life-art";
import { RIVER_ART_REVISION } from "./river-art-style";
import { RIVER_LAYERS, riverSurfaceDepth } from "./river-layers";
import { bindRiverMotion } from "./phaser-parallax";
import {
  riverVisitorSpecs,
  createRiverVisitorSheet,
  type RiverVisitorName,
} from "./river-visitors-art";
type AtlasInfo = {
  key: string;
  width: number;
  height: number;
  rootX: number;
  rootY: number;
  png: string;
  json: string;
  count: number;
  artRevision?: number;
};
const visitorNames = Object.keys(riverVisitorSpecs) as RiverVisitorName[];
const generatedVisitors: Readonly<Record<string, AtlasInfo | undefined>> =
  riverLifeAtlases;
const ANIMAL_NAMES = [
  "crocodile",
  "wake",
  "fish",
  "splash",
  "mosquito",
  "frog-shadow",
] as const;

/** Decorative river actors, fixed pools and immutable day/night source artwork. */
export class PhaserRiverLife {
  static preload(scene: Phaser.Scene) {
    for (const name of ANIMAL_NAMES) {
      const art = generatedVisitors[name]!;
      if (enhancedRiverArt[name] && art.artRevision !== RIVER_ART_REVISION)
        continue;
      scene.load.atlas(
        art.key,
        import.meta.env.BASE_URL + art.png,
        import.meta.env.BASE_URL + art.json,
      );
    }
    for (const name of visitorNames) {
      const art = generatedVisitors[name];
      const spec = riverVisitorSpecs[name];
      if (
        art &&
        art.artRevision === RIVER_ART_REVISION &&
        art.count === spec.count &&
        art.width === spec.width &&
        art.height === spec.height
      )
        scene.load.atlas(
          art.key,
          import.meta.env.BASE_URL + art.png,
          import.meta.env.BASE_URL + art.json,
        );
    }
  }
  private readonly images: Phaser.GameObjects.Image[] = [];
  private readonly keys: string[] = [];
  private readonly crocodiles: Array<{
    body: Phaser.GameObjects.Image;
    wake: Phaser.GameObjects.Image;
  }> = [];
  private readonly fishes: Phaser.GameObjects.Image[] = [];
  private readonly splashes: Phaser.GameObjects.Image[] = [];
  private readonly mosquitoes: Phaser.GameObjects.Image[] = [];
  private readonly heron: Phaser.GameObjects.Image;
  private readonly kingfisher: Phaser.GameObjects.Image;
  private readonly perch: Phaser.GameObjects.Image;
  private readonly turtles: Array<{
    body: Phaser.GameObjects.Image;
    log: Phaser.GameObjects.Image;
  }> = [];
  private readonly visitorSplashes: Phaser.GameObjects.Image[] = [];
  private readonly ducks: Phaser.GameObjects.Image[] = [];
  private readonly fireflies: Phaser.GameObjects.Image[] = [];
  private readonly underwater: Phaser.GameObjects.Image[] = [];
  private readonly debris: Phaser.GameObjects.Image[] = [];
  private readonly skaters: Phaser.GameObjects.Image[] = [];
  private readonly mist: Phaser.GameObjects.Image[] = [];
  private readonly frogs: Array<{
    body: Phaser.GameObjects.Image;
    shadow: Phaser.GameObjects.Image;
  }> = [];

  constructor(private readonly scene: Phaser.Scene) {
    for (const [name, spec] of Object.entries(enhancedRiverArt)) {
      const key = `river-life-${name}`;
      if (!scene.textures.exists(key)) {
        const texture = scene.textures.addCanvas(
          key,
          createEnhancedRiverSheet(name),
        )!;
        for (let i = 0; i < spec.count; i++)
          texture.add(
            i,
            0,
            i * spec.width * 2,
            0,
            spec.width * 2,
            spec.height * 2,
          );
      }
    }
    for (const name of ANIMAL_NAMES) {
      const art = riverLifeAtlases[name];
      if (!scene.textures.exists(art.key))
        throw new Error(`Missing generated river atlas: ${art.key}`);
      this.keys.push(art.key);
    }
    for (const name of visitorNames) {
      const spec = riverVisitorSpecs[name],
        key = `river-life-${name}`;
      if (!scene.textures.exists(key)) {
        const texture = scene.textures.addCanvas(
          key,
          createRiverVisitorSheet(name),
        )!;
        for (let i = 0; i < spec.count; i++)
          texture.add(
            i,
            0,
            i * spec.width * 2,
            0,
            spec.width * 2,
            spec.height * 2,
          );
      }
      this.keys.push(key);
    }
    this.heron = this.image(
      { key: "river-life-heron", ...riverVisitorSpecs.heron },
      "heron",
    );
    this.perch = this.image(
      {
        key: "river-life-kingfisher-perch",
        ...riverVisitorSpecs["kingfisher-perch"],
      },
      "kingfisher-perch",
    );
    this.kingfisher = this.image(
      { key: "river-life-kingfisher", ...riverVisitorSpecs.kingfisher },
      "kingfisher",
    );
    for (let i = 0; i < 2; i++)
      this.turtles.push({
        log: this.image(
          { key: "river-life-turtle-log", ...riverVisitorSpecs["turtle-log"] },
          `turtle-log-${i}`,
        ),
        body: this.image(
          { key: "river-life-turtle", ...riverVisitorSpecs.turtle },
          `turtle-${i}`,
        ),
      });
    for (let i = 0; i < 4; i++)
      this.visitorSplashes.push(
        this.image(riverLifeAtlases.splash, `visitor-splash-${i}`),
      );
    for (const [name, count, depth, pool] of [
      ["underwater", 15, RIVER_LAYERS.underwater, this.underwater],
      ["debris", 12, RIVER_LAYERS.surface, this.debris],
      ["skater", 4, RIVER_LAYERS.surface, this.skaters],
      ["mist", 3, RIVER_LAYERS.mist, this.mist],
    ] as const) {
      for (let i = 0; i < count; i++)
        pool.push(
          this.image(
            { key: `river-life-${name}`, ...riverVisitorSpecs[name] },
            `${name}-${i}`,
          ).setDepth(depth),
        );
    }
    for (let i = 0; i < 4; i++)
      this.ducks.push(
        this.image(
          { key: "river-life-duck", ...riverVisitorSpecs.duck },
          `duck-${i}`,
        ),
      );
    for (let i = 0; i < 12; i++)
      this.fireflies.push(
        this.image(
          { key: "river-life-firefly", ...riverVisitorSpecs.firefly },
          `firefly-${i}`,
        ),
      );
    const {
      crocodile: croc,
      wake,
      fish,
      splash,
      mosquito,
      "frog-shadow": shadow,
    } = riverLifeAtlases;
    // Preserve the Canvas painter order, including each animal's own wake/shadow.
    for (let i = 0; i < 2; i++)
      this.crocodiles.push({
        wake: this.image(wake, `crocodile-wake-${i}`),
        body: this.image(croc, `crocodile-${i}`),
      });
    for (let i = 0; i < 2; i++) {
      this.fishes.push(this.image(fish, `jumping-fish-${i}`, i));
      this.splashes.push(
        this.image(splash, `fish-takeoff-${i}`),
        this.image(splash, `fish-landing-${i}`),
      );
    }
    for (let i = 0; i < 15; i++)
      this.mosquitoes.push(this.image(mosquito, `mosquito-${i}`));
    for (let i = 0; i < 2; i++)
      this.frogs.push({
        shadow: this.image(shadow, `frog-shadow-${i}`),
        body: this.image(
          { key: "river-life-frog", ...riverVisitorSpecs.frog },
          `frog-${i}`,
          i * 6,
        ),
      });
  }

  private image(
    art: {
      key: string;
      width: number;
      height: number;
      rootX: number;
      rootY: number;
    },
    name: string,
    frame = 0,
  ) {
    const image = this.scene.add
      .image(0, 0, art.key, frame)
      .setOrigin(art.rootX / art.width, art.rootY / art.height)
      .setDisplaySize(art.width, art.height)
      .setDepth(RIVER_LAYERS.flyingLife)
      .setScrollFactor(0)
      .setName(`river-animal-${name}`)
      .setPipeline(RIVER_LIGHT_PIPELINE)
      .setVisible(false);
    this.images.push(image);
    return image;
  }
  sync(visible: boolean) {
    for (const image of this.images) image.setVisible(visible);
    if (!visible) return;
    const frame = sampleRiverLife(game.clock, game.distance);
    this.heron
      .setPosition(frame.heron.x, frame.heron.y)
      .setFrame(frame.heron.pose)
      .setAlpha(frame.heron.alpha)
      .setVisible(frame.heron.visible);
    this.ducks.forEach((image, i) => {
      const point = frame.ducks[i];
      image
        .setPosition(point.x, point.y)
        .setFrame(point.pose)
        .setVisible(point.visible);
    });
    const dark = dayCycle.sample(game.elapsed).dark;
    const classic = !civilization.enabled,
      daylight = Math.max(0, Math.min(1, (0.7 - dark) / 0.2));
    this.perch
      .setPosition(frame.perch.x, frame.perch.y)
      .setVisible(classic && frame.perch.visible);
    const bird = frame.kingfisher;
    this.kingfisher
      .setPosition(bird.x, bird.y)
      .setFrame(bird.pose)
      .setRotation(bird.rotation)
      .setFlipX(bird.flipX)
      .setAlpha(daylight * bird.alpha)
      .setVisible(classic && bird.visible && daylight > 0);
    this.turtles.forEach((actor, i) => {
      const p = frame.turtles[i];
      actor.log.setPosition(p.logX, p.logY).setVisible(classic && p.logVisible);
      actor.body
        .setPosition(p.x, p.y)
        .setFrame(p.pose)
        .setFlipX(p.flipX)
        .setRotation(p.rotation)
        .setAlpha(p.alpha * daylight)
        .setVisible(classic && p.visible && daylight > 0);
    });
    this.visitorSplashes.forEach((image, i) => {
      const p = frame.visitorSplashes[i];
      image.setVisible(classic && p.visible && daylight > 0).setAlpha(daylight);
      if (p.visible)
        image
          .setPosition(p.x, p.y)
          .setFrame(Math.max(0, Math.min(64, Math.round(p.age * 64))));
    });
    const details = sampleRiverDetails(
      game.clock,
      game.distance,
      game.elapsed,
      dark,
    );
    this.underwater.forEach((image, i) => {
      const p = details.fish[i];
      image
        .setPosition(p.x, p.y)
        .setFrame(p.pose)
        .setDisplaySize(48 * p.scale, 20 * p.scale)
        .setFlipX(p.direction < 0)
        .setAlpha(p.alpha)
        .setVisible(p.x > -40 && p.x < W + 40);
    });
    this.debris.forEach((image, i) => {
      const p = details.debris[i];
      image
        .setPosition(p.x, p.y)
        .setFrame(p.pose)
        .setRotation(p.rotation)
        .setAlpha(0.8)
        .setVisible(p.x > -40 && p.x < W + 40);
    });
    this.skaters.forEach((image, i) => {
      const p = details.skaters[i];
      image
        .setPosition(p.x, p.y)
        .setFrame(p.pose)
        .setAlpha(p.alpha)
        .setVisible(p.x > -40 && p.x < W + 40);
    });
    this.mist.forEach((image, i) => {
      const p = details.mist[i];
      image
        .setPosition(p.x, p.y)
        .setAlpha(p.alpha)
        .setVisible(p.alpha > 0.001 && p.x > -250 && p.x < W + 250);
    });
    const night = Math.max(0, Math.min(1, (dark - 0.2) / 0.6));
    this.fireflies.forEach((image, i) => {
      const point = frame.fireflies[i];
      const alpha = point.alpha * night;
      image
        .setPosition(point.x, point.y)
        .setAlpha(alpha)
        .setVisible(alpha > 0.01 && point.x > -12 && point.x < W + 12);
    });
    const wake = Math.round((frame.wakePhase * 64) / (Math.PI * 2)) % 64;
    this.crocodiles.forEach((actor, i) => {
      const point = frame.crocodiles[i];
      actor.wake
        .setPosition(point.x, point.y)
        .setFrame(wake)
        .setVisible(point.visible);
      actor.body.setPosition(point.x, point.y).setVisible(point.visible);
    });
    this.fishes.forEach((image, i) => {
      const point = frame.fishes[i];
      image
        .setPosition(point.x, point.y)
        .setRotation(point.rotation)
        .setVisible(point.visible);
    });
    this.splashes.forEach((image, i) => {
      const point = frame.splashes[i];
      image.setVisible(point.visible);
      if (point.visible)
        image
          .setPosition(point.x, point.y)
          .setFrame(Math.max(0, Math.min(64, Math.round(point.age * 64))));
    });
    this.mosquitoes.forEach((image, i) => {
      const point = frame.mosquitoes[i];
      image
        .setPosition(point.x, point.y)
        .setVisible(point.x >= -8 && point.x <= W + 8);
    });
    this.frogs.forEach((actor, i) => {
      const point = frame.frogs[i];
      actor.body
        .setPosition(point.x, point.y)
        .setFrame(i * 6 + point.pose)
        .setVisible(point.visible);
      actor.shadow
        .setPosition(point.x, G + 2)
        .setDisplaySize((24 * point.shadowRadius) / 10, 8)
        .setVisible(point.visible);
    });
    this.heron.setDepth(
      frame.heron.pose === 0 ? RIVER_LAYERS.shoreLife : RIVER_LAYERS.flyingLife,
    );
    this.perch.setDepth(riverSurfaceDepth(frame.perch.y));
    this.ducks.forEach((image) => image.setDepth(riverSurfaceDepth(image.y)));
    this.turtles.forEach((actor, i) => {
      const p = frame.turtles[i];
      actor.log.setDepth(riverSurfaceDepth(p.logY));
      actor.body.setDepth(riverSurfaceDepth(Math.max(p.logY, p.y), 2));
    });
    this.crocodiles.forEach((actor, i) => {
      actor.wake.setDepth(riverSurfaceDepth(frame.crocodiles[i].y));
      actor.body.setDepth(riverSurfaceDepth(frame.crocodiles[i].y, 1));
    });
    this.fishes.forEach((image, i) =>
      image.setDepth(riverSurfaceDepth(G + 43 + i * 32, 2)),
    );
    this.splashes.forEach((image) =>
      image.setDepth(riverSurfaceDepth(image.y, 3)),
    );
    this.visitorSplashes.forEach((image) =>
      image.setDepth(riverSurfaceDepth(image.y, 3)),
    );
    this.debris.forEach((image) => image.setDepth(riverSurfaceDepth(image.y)));
    this.skaters.forEach((image) => image.setDepth(riverSurfaceDepth(image.y)));
    const cameraX = this.scene.cameras.main.scrollX;
    bindRiverMotion(this.heron, cameraX, 0.14);
    bindRiverMotion(this.kingfisher, cameraX, 0.16);
    bindRiverMotion(this.perch, cameraX, 0.16);
    this.turtles.forEach((actor) => {
      bindRiverMotion(actor.log, cameraX, 0.18);
      bindRiverMotion(actor.body, cameraX, 0.18);
    });
    this.ducks.forEach((image) => bindRiverMotion(image, cameraX, 0.12));
    this.crocodiles.forEach((actor) => {
      bindRiverMotion(actor.wake, cameraX, 0.1);
      bindRiverMotion(actor.body, cameraX, 0.1);
    });
    this.fishes.forEach((image) => bindRiverMotion(image, cameraX, 0.12));
    this.splashes.forEach((image) => bindRiverMotion(image, cameraX, 0.12));
    this.visitorSplashes.forEach((image, i) =>
      bindRiverMotion(image, cameraX, i < 2 ? 0.16 : 0.18),
    );
    this.mosquitoes.forEach((image) => bindRiverMotion(image, cameraX, 0.08));
    this.fireflies.forEach((image) => bindRiverMotion(image, cameraX, 0.16));
    this.frogs.forEach((actor) => {
      bindRiverMotion(actor.body, cameraX, 1);
      bindRiverMotion(actor.shadow, cameraX, 1);
    });
    this.underwater.forEach((image) => bindRiverMotion(image, cameraX, 0.23));
    this.debris.forEach((image, i) =>
      bindRiverMotion(image, cameraX, 0.22 + (i % 3) * 0.04),
    );
    this.skaters.forEach((image) => bindRiverMotion(image, cameraX, 0.28));
    this.mist.forEach((image) => bindRiverMotion(image, cameraX, 0.055));
  }
  destroy() {
    for (const image of this.images) image.destroy();
    for (const key of this.keys) this.scene.textures.remove(key);
  }
}
