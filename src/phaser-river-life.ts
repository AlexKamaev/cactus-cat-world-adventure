import Phaser from "phaser";
import { sampleRiverLife } from "./river-life-motion";
import { riverLifeAtlases } from "./generated/river-life-atlases";
import { game } from "./state";
import { G, W } from "./config";
import { RIVER_LIGHT_PIPELINE } from "./river-light-pipeline";
import { dayCycle } from "./day-cycle";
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
  "frog",
  "frog-shadow",
] as const;

/** Decorative river actors, fixed pools and immutable day/night source artwork. */
export class PhaserRiverLife {
  static preload(scene: Phaser.Scene) {
    for (const name of ANIMAL_NAMES) {
      const art = riverLifeAtlases[name];
      scene.load.atlas(
        art.key,
        import.meta.env.BASE_URL + art.png,
        import.meta.env.BASE_URL + art.json,
      );
    }
    for (const name of visitorNames) {
      const art = generatedVisitors[name];
      if (art)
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
  private readonly ducks: Phaser.GameObjects.Image[] = [];
  private readonly fireflies: Phaser.GameObjects.Image[] = [];
  private readonly frogs: Array<{
    body: Phaser.GameObjects.Image;
    shadow: Phaser.GameObjects.Image;
  }> = [];

  constructor(private readonly scene: Phaser.Scene) {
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
      frog,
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
        body: this.image(frog, `frog-${i}`, i * 2),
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
      .setDepth(0.048)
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
      .setVisible(frame.heron.visible);
    this.ducks.forEach((image, i) => {
      const point = frame.ducks[i];
      image
        .setPosition(point.x, point.y)
        .setFrame(point.pose)
        .setVisible(point.visible);
    });
    const dark = dayCycle.sample(game.elapsed).dark;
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
        .setFrame(i * 2 + (point.stretch === 8 ? 1 : 0))
        .setVisible(point.visible);
      actor.shadow
        .setPosition(point.x, G + 2)
        .setDisplaySize((24 * point.shadowRadius) / 10, 8)
        .setVisible(point.visible);
    });
  }
  destroy() {
    for (const image of this.images) image.destroy();
    for (const key of this.keys) this.scene.textures.remove(key);
  }
}
