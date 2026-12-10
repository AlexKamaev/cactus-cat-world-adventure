import Phaser from "phaser";
import { game } from "./state";
import { G, W } from "./config";
import { dayCycle } from "./day-cycle";
import { RIVER_LIGHT_PIPELINE } from "./river-light-pipeline";
import { WORLD_PIPELINE } from "./world-palette";
import type { Obstacle, LightingState } from "./types";

interface Actor {
  body: Phaser.GameObjects.Image;
  outer: Phaser.GameObjects.Container;
  inner: Phaser.GameObjects.Container;
  shadow: Phaser.GameObjects.Image;
}
/** Fixed generated silhouettes; GPU blends light and projects shadows. Hitboxes stay untouched. */
export class PhaserRiverObstacles {
  private readonly actors: Actor[] = [];
  constructor(private readonly scene: Phaser.Scene) {}
  sync(visible: boolean, lighting: LightingState) {
    let count = 0;
    if (visible)
      for (const o of game.obstacles) {
        if (o.hit || o.x < -100 || o.x > W + 100) continue;
        const h = [36, 55, 75, 100, 120].reduce((a, b) =>
          Math.abs(b - o.h) < Math.abs(a - o.h) ? b : a,
        );
        const variant = (o.variant ?? 0) % 5,
          w = h < 60 ? 18 : 28;
        const half = Math.ceil(w * 1.35 + 8),
          top = h + 8,
          width = half * 2,
          height = top + 8;
        const key = `river-bank-obstacle-${h}-${variant}`,
          shadowKey = `river-atmosphere-obstacle-shadow-${h}-${variant}`;
        let actor = this.actors[count];
        if (!actor) {
          const body = this.scene.add
            .image(0, 0, key, "0")
            .setDepth(0.3)
            .setScrollFactor(0)
            .setPipeline(RIVER_LIGHT_PIPELINE)
            .setName(`river-obstacle-${count}`);
          const outer = this.scene.add
            .container(0, 0)
            .setDepth(0.1)
            .setScrollFactor(0)
            .setName(`river-obstacle-shadow-${count}`);
          const inner = this.scene.add.container(0, 0);
          const shadow = this.scene.make
            .image({ key: shadowKey, frame: "0", add: false })
            .setPipeline(WORLD_PIPELINE);
          outer.add(inner);
          inner.add(shadow);
          actor = { body, outer, inner, shadow };
          this.actors.push(actor);
        }
        const sx = o.w / w / 2,
          sy = o.h / h / 2;
        actor.body
          .setTexture(key, "0")
          .setOrigin(half / width, top / height)
          .setScale(sx, sy)
          .setPosition(o.x, G)
          .setVisible(true);
        const { dx, opacity } = dayCycle.shadowAt(lighting, o.x, o.h),
          shear = -dx / o.h;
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
          .setPosition(o.x, G + 2)
          .setRotation(angle)
          .setScale(stretch, -0.15 / stretch);
        actor.inner.setRotation(-phi);
        actor.shadow
          .setTexture(shadowKey, "0")
          .setOrigin(half / width, top / height)
          .setScale(sx, sy)
          .setAlpha(opacity * 0.85);
        count++;
      }
    for (let i = count; i < this.actors.length; i++) {
      this.actors[i].body.setVisible(false);
      this.actors[i].outer.setVisible(false);
    }
  }
  destroy() {
    for (const a of this.actors) {
      a.body.destroy();
      a.outer.destroy(true);
    }
  }
}
