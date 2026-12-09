import Phaser from "phaser";
import { obstacleSystem } from "./obstacles";
import { withRenderTarget, c } from "./graphics";
import { dayCycle } from "./day-cycle";
import { G, W } from "./config";
import type { Obstacle, LightingState } from "./types";
import { webglTrial } from "./render-backend";
import { WORLD_PIPELINE } from "./world-palette";

const RESOLUTION = 2;
const CACHE_LIMIT = 24;
interface Picture {
  key: string;
  day: HTMLCanvasElement;
  night: HTMLCanvasElement;
  shadow: HTMLCanvasElement;
  texture: Phaser.Textures.CanvasTexture;
  shadowTexture?: Phaser.Textures.CanvasTexture;
  ctx: CanvasRenderingContext2D;
  halfWidth: number;
  top: number;
  width: number;
  height: number;
  dark: number;
}
function buffer(width: number, height: number) {
  const canvas = document.createElement("canvas");
  canvas.width = width * RESOLUTION;
  canvas.height = height * RESOLUTION;
  return canvas;
}
/** Bounded lazy texture cache. Source geometry is painted only for a new appearance. */
export class ObstacleTextures {
  private pictures = new Map<string, Picture>();
  constructor(private readonly scene: Phaser.Scene) {}
  get(world: number, obstacle: Obstacle, lighting: LightingState): Picture {
    const kind = obstacleSystem.appearance(world, obstacle);
    const key = `obstacle:${kind}:${obstacle.variant ?? 0}:${obstacle.w}:${obstacle.h}`;
    let picture = this.pictures.get(key);
    if (picture) {
      this.pictures.delete(key);
      this.pictures.set(key, picture);
    } else {
      const halfWidth = Math.ceil(obstacle.w * 1.35 + 8),
        top = Math.ceil(obstacle.h + 8),
        width = halfWidth * 2,
        height = top + 8;
      const day = buffer(width, height),
        night = buffer(width, height),
        shadow = buffer(width, height),
        mixed = buffer(width, height);
      const shape = { ...obstacle, x: 0 };
      for (const [target, dark, isShadow] of [
        [day, 0, false],
        [night, 1, false],
        [shadow, 0, true],
      ] as const) {
        const ctx = target.getContext("2d")!;
        ctx.save();
        ctx.scale(RESOLUTION, RESOLUTION);
        ctx.translate(halfWidth, top - G);
        withRenderTarget(ctx, () =>
          obstacleSystem.drawShape(
            world,
            shape,
            { ...lighting, dark },
            isShadow,
          ),
        );
        ctx.restore();
      }
      const texture = this.scene.textures.addCanvas(key, mixed);
      if (!texture) throw new Error("Cannot create obstacle texture");
      const shadowTexture = webglTrial
        ? this.scene.textures.addCanvas(`obstacle-shadow:${key}`, shadow) ||
          undefined
        : undefined;
      if (webglTrial && !shadowTexture)
        throw new Error("Cannot create obstacle shadow texture");
      picture = {
        key,
        day,
        night,
        shadow,
        texture,
        shadowTexture,
        ctx: mixed.getContext("2d")!,
        halfWidth,
        top,
        width,
        height,
        dark: NaN,
      };
      this.pictures.set(key, picture);
    }
    if (picture.dark !== lighting.dark) {
      const ctx = picture.ctx;
      ctx.save();
      // Add premultiplied day/night colors, preserving edge alpha at all light levels.
      ctx.globalCompositeOperation = "copy";
      ctx.globalAlpha = 1 - lighting.dark;
      ctx.drawImage(picture.day, 0, 0);
      ctx.globalCompositeOperation = "lighter";
      ctx.globalAlpha = lighting.dark;
      ctx.drawImage(picture.night, 0, 0);
      ctx.restore();
      picture.dark = lighting.dark;
      if (webglTrial) picture.texture.refresh();
      // CanvasRenderer reads the source directly; no per-frame GPU upload is needed.
    }
    return picture;
  }
  trim(active: ReadonlySet<string>) {
    for (const [key] of this.pictures) {
      if (this.pictures.size <= CACHE_LIMIT) break;
      if (!active.has(key)) {
        this.scene.textures.remove(key);
        const shadow = this.pictures.get(key)?.shadowTexture;
        if (shadow) this.scene.textures.remove(shadow.key);
        this.pictures.delete(key);
      }
    }
  }
  destroy() {
    for (const [key, picture] of this.pictures) {
      this.scene.textures.remove(key);
      if (picture.shadowTexture)
        this.scene.textures.remove(picture.shadowTexture.key);
    }
    this.pictures.clear();
  }
}
interface Actor {
  obstacle: Obstacle;
  sprite: Phaser.GameObjects.Sprite;
  picture: Picture;
}
/** Recycles native sprites and projects cached silhouettes using the shared light math. */
export class PhaserObstacles {
  private readonly textures: ObstacleTextures;
  private readonly pool: Phaser.GameObjects.Sprite[] = [];
  private actors: Actor[] = [];
  private readonly shadows: Array<{
    outer: Phaser.GameObjects.Container;
    inner: Phaser.GameObjects.Container;
    image: Phaser.GameObjects.Image;
  }> = [];
  constructor(private readonly scene: Phaser.Scene) {
    this.textures = new ObstacleTextures(scene);
  }
  sync(
    world: number,
    obstacles: readonly Obstacle[],
    lighting: LightingState,
    visible: boolean,
    nativeShadows = false,
  ) {
    this.actors = [];
    const active = new Set<string>();
    if (visible)
      for (const obstacle of obstacles) {
        if (obstacle.x < -100 || obstacle.x > W + 100 || obstacle.hit) continue;
        const index = this.actors.length,
          picture = this.textures.get(world, obstacle, lighting);
        let sprite = this.pool[index];
        if (!sprite) {
          sprite = this.scene.add
            .sprite(0, 0, picture.key)
            .setDepth(0.3)
            .setName(`obstacle-${index}`);
          sprite.setScrollFactor(0);
          this.pool.push(sprite);
          if (webglTrial) sprite.setPipeline(WORLD_PIPELINE);
        }
        sprite
          .setTexture(picture.key)
          .setOrigin(
            picture.halfWidth / picture.width,
            picture.top / picture.height,
          )
          .setScale(1 / RESOLUTION)
          .setPosition(obstacle.x, G)
          .setVisible(true);
        this.actors.push({ obstacle, sprite, picture });
        active.add(picture.key);
      }
    for (let i = this.actors.length; i < this.pool.length; i++)
      this.pool[i].setVisible(false);
    this.syncShadows(lighting, visible && nativeShadows);
    this.textures.trim(active);
  }
  private syncShadows(lighting: LightingState, visible: boolean) {
    let count = 0;
    if (visible)
      for (const { obstacle, picture } of this.actors) {
        if (obstacle.x < -70 || obstacle.x > W + 70 || !picture.shadowTexture)
          continue;
        let actor = this.shadows[count];
        if (!actor) {
          const outer = this.scene.add
            .container(0, 0)
            .setDepth(0.1)
            .setScrollFactor(0)
            .setName(`obstacle-shadow-${count}`);
          const inner = this.scene.add.container(0, 0);
          const image = this.scene.make
            .image({ key: picture.shadowTexture.key, add: false })
            .setPipeline(WORLD_PIPELINE);
          outer.add(inner);
          inner.add(image);
          actor = { outer, inner, image };
          this.shadows.push(actor);
        }
        const { dx, opacity } = dayCycle.shadowAt(
          lighting,
          obstacle.x,
          obstacle.h,
        );
        const shear = -dx / obstacle.h;
        // Exact SVD of [1 shear; 0 -0.15], including the reflected vertical axis.
        const phi = 0.5 * Math.atan2(2 * shear, 1 - shear * shear - 0.0225);
        const stretch = Math.sqrt(
          (1 +
            shear * shear +
            0.0225 +
            Math.hypot(1 - shear * shear - 0.0225, 2 * shear)) /
            2,
        );
        const angle = Math.atan2(
          -0.15 * Math.sin(phi),
          Math.cos(phi) + shear * Math.sin(phi),
        );
        actor.outer
          .setVisible(true)
          .setPosition(obstacle.x, G + 2)
          .setRotation(angle)
          .setScale(stretch, -0.15 / stretch);
        actor.inner.setRotation(-phi);
        actor.image
          .setTexture(picture.shadowTexture.key)
          .setOrigin(
            picture.halfWidth / picture.width,
            picture.top / picture.height,
          )
          .setScale(1 / RESOLUTION)
          .setAlpha(opacity * 0.85);
        count++;
      }
    for (let i = count; i < this.shadows.length; i++)
      this.shadows[i].outer.setVisible(false);
  }
  drawShadows(lighting: LightingState) {
    for (const { obstacle, picture } of this.actors) {
      if (obstacle.x < -70 || obstacle.x > W + 70) continue;
      const { dx, opacity } = dayCycle.shadowAt(
        lighting,
        obstacle.x,
        obstacle.h,
      );
      c.save();
      c.globalAlpha = opacity * 0.85;
      c.translate(obstacle.x, G + 2);
      c.transform(1, 0, -dx / obstacle.h, -0.15, 0, 0);
      c.drawImage(
        picture.shadow,
        -picture.halfWidth,
        -picture.top,
        picture.width,
        picture.height,
      );
      c.restore();
    }
  }
  destroy() {
    for (const shadow of this.shadows) shadow.outer.destroy();
    this.shadows.length = 0;
    for (const sprite of this.pool) sprite.destroy();
    this.pool.length = 0;
    this.actors = [];
    this.textures.destroy();
  }
}
