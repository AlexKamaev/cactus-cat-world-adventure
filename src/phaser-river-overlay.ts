import Phaser from "phaser";
import { game } from "./state";
import { civilization } from "./civilization";
import { dayCycle } from "./day-cycle";
import { G, W, H, MAX_LIVES, TRANSITION_SECONDS } from "./config";
import { mod } from "./graphics";
import { WORLD_PIPELINE } from "./world-palette";

/** Native HUD, story scenery and ending. All animated elements stay on the GPU. */
export class PhaserRiverOverlay {
  private readonly story: Phaser.GameObjects.Image[] = [];
  private readonly ancient: Phaser.GameObjects.Image[] = [];
  private readonly smoke: Phaser.GameObjects.Image[] = [];
  private readonly explosions: Phaser.GameObjects.Image[] = [];
  private readonly haze: Phaser.GameObjects.Image;
  private readonly details: Phaser.GameObjects.Graphics;
  private readonly hud: Phaser.GameObjects.Graphics;
  private readonly ending: Phaser.GameObjects.Graphics;
  private readonly hearts: Array<{ x: number; y: number }[]>;
  private hudRevision = "";
  constructor(private readonly scene: Phaser.Scene) {
    this.haze = this.image("river-story-haze")
      .setOrigin(0)
      .setDisplaySize(W, H);
    for (let i = 0; i < 5; i++) {
      this.story.push(this.image("river-story-village"));
      this.ancient.push(this.image("river-story-ancient-0"));
      for (let j = 0; j < 9; j++)
        this.smoke.push(this.image("river-story-smoke"));
    }
    for (let i = 0; i < 4; i++)
      this.explosions.push(this.image("river-explosion-0").setDepth(0.5));
    for (const image of this.explosions) image.resetPipeline();
    this.haze.setDepth(0.0501);
    this.details = scene.add
      .graphics()
      .setDepth(0.05)
      .setScrollFactor(0)
      .setPipeline(WORLD_PIPELINE)
      .setName("river-story-details")
      .setDepth(0.0502);
    this.hud = scene.add
      .graphics()
      .setDepth(2)
      .setScrollFactor(0)
      .setPipeline(WORLD_PIPELINE)
      .setName("river-hud");
    this.ending = scene.add
      .graphics()
      .setDepth(3)
      .setScrollFactor(0)
      .setName("river-story-ending");
    const heart = [
      ...new Phaser.Curves.CubicBezier(
        new Phaser.Math.Vector2(0, 5),
        new Phaser.Math.Vector2(-18, -6),
        new Phaser.Math.Vector2(-9, -16),
        new Phaser.Math.Vector2(0, -7),
      ).getPoints(16),
      ...new Phaser.Curves.CubicBezier(
        new Phaser.Math.Vector2(0, -7),
        new Phaser.Math.Vector2(9, -16),
        new Phaser.Math.Vector2(18, -6),
        new Phaser.Math.Vector2(0, 5),
      ).getPoints(16),
    ];
    this.hearts = Array.from({ length: 9 }, (_, i) =>
      heart.map((p) => ({ x: p.x + 26 + i * 25, y: p.y + 24 })),
    );
  }
  private image(key: string) {
    return this.scene.add
      .image(0, 0, key, "0")
      .setOrigin(0)
      .setScrollFactor(0)
      .setDepth(0.05)
      .setPipeline(WORLD_PIPELINE)
      .setVisible(false);
  }
  sync(visible: boolean) {
    this.hud.setVisible(visible);
    this.details.clear().setVisible(visible);
    this.ending.clear().setVisible(visible);
    for (const image of [
      ...this.story,
      ...this.ancient,
      ...this.smoke,
      ...this.explosions,
      this.haze,
    ])
      image.setVisible(false);
    if (!visible) return;
    const dark = dayCycle.sample(game.elapsed).dark;
    if (civilization.enabled) this.drawStory(dark);
    const revision = [
      game.state,
      game.lives,
      civilization.enabled,
      game.state === "transition" ? game.transitionTime : 0,
    ].join(":");
    if (revision !== this.hudRevision) {
      this.hudRevision = revision;
      const g = this.hud.clear();
      for (let i = 0; i < (civilization.enabled ? 9 : MAX_LIVES); i++) {
        g.fillStyle(
          i < game.lives ? 0xff839a : 0x332c3a,
          i < game.lives ? 1 : 0.533,
        );
        g.fillPoints(this.hearts[i], true);
      }
      if (game.state === "menu" || game.state === "over") {
        g.fillStyle(0x241c35, 0.667)
          .fillCircle(W / 2, H / 2, 39)
          .fillStyle(0xffcf89);
        if (game.state === "menu")
          g.fillTriangle(
            W / 2 - 10,
            H / 2 - 18,
            W / 2 + 20,
            H / 2,
            W / 2 - 10,
            H / 2 + 18,
          );
        else {
          g.lineStyle(5, 0xffcf89);
          g.beginPath();
          g.arc(W / 2, H / 2, 19, -0.7, Math.PI * 1.45);
          g.strokePath();
          g.fillTriangle(
            W / 2 + 22,
            H / 2 - 21,
            W / 2 + 22,
            H / 2 - 2,
            W / 2 + 5,
            H / 2 - 9,
          );
        }
      }
      if (game.state === "transition") {
        g.fillStyle(0x211b32, 0.4)
          .fillRect(0, 0, W, H)
          .fillStyle(0x705073)
          .fillRect(280, H / 2, 400, 6)
          .fillStyle(0xffbe70)
          .fillRect(
            280,
            H / 2,
            (400 * game.transitionTime) / TRANSITION_SECONDS,
            6,
          );
      }
    }
    if (game.state === "ending") {
      const t = civilization.endingTime,
        g = this.ending;
      if (t < 0.45) g.fillStyle(0xffffff, 1 - t / 0.6).fillRect(0, 0, W, H);
      else {
        const age = t - 0.45;
        g.fillStyle(0xdddddd)
          .fillEllipse(
            650,
            G - 40 - Math.min(100, age * 45),
            (35 + age * 65) * 2,
            (17 + age * 19) * 2,
          )
          .fillRect(630 - age * 6, G - 110, 40 + age * 12, 110);
        g.lineStyle(12, 0xf3f3f3).strokeEllipse(650, G, age * 840, age * 310);
      }
      g.fillStyle(0, Phaser.Math.Clamp((t - 1.8) / 1.4, 0, 1)).fillRect(
        0,
        0,
        W,
        H,
      );
    }
  }
  private drawStory(dark: number) {
    const era = civilization.current,
      time = game.clock,
      distance = game.distance,
      g = this.details;
    if (!era.settlement) return;
    for (let i = 0; i < 5; i++) {
      const x = mod(i * 365 - distance * 0.16, 1825) - 380;
      if (x < -310 || x > W) continue;
      const kind =
        era.chapter === 5
          ? i % 2
            ? "ruin"
            : "bunker"
          : era.chapter === 4
            ? i % 3 === 0
              ? "oil"
              : "factory"
            : era.chapter === 3 && i % 4 === 0
              ? "factory"
              : "village";
      const building =
        era.chapter === 2
          ? "renaissance"
          : era.chapter === 3 && kind === "village"
            ? "modern"
            : era.chapter === 4 && i % 2 === 0
              ? "skyscraper"
              : null;
      this.story[i]
        .setTexture(
          building ? `river-story-${building}-${i % 3}` : `river-story-${kind}`,
          "0",
        )
        .setPosition(x, G - 220 * 0.72)
        .setDisplaySize(216, 158.4)
        .setAlpha(era.settlement * (1 - dark * 0.25))
        .setVisible(true);
      this.ancient[i]
        .setPosition(x + 210, G - 110)
        .setDisplaySize(150, 110)
        .setAlpha(era.settlement * (1 - dark * 0.25))
        .setVisible(era.ancientRuins && i % 3 === 1);
      if ((kind === "factory" || kind === "ruin") && !building)
        for (let j = 0; j < 9; j++) {
          const rise = mod(time * 0.15 + j / 9 + i * 0.31, 1),
            size = 40 + rise * 155;
          this.smoke[i * 9 + j]
            .setPosition(
              x + 31 + rise * 125 - size / 2,
              G - 183 * 0.72 - rise * 180 - size / 2,
            )
            .setDisplaySize(size, size)
            .setAlpha(era.industry * (1 - rise) * 0.52)
            .setVisible(true);
        }
    }
    if (era.pollution > 0) {
      this.haze.setAlpha(era.pollution * 0.53).setVisible(true);
      for (let i = 0; i < 8; i++) {
        const x = mod(i * 209 - distance * 0.45, 1672) - 80,
          a = era.pollution * 0.8;
        g.fillStyle(0x665e47, a)
          .fillRect(x, G + 6, 13, 18)
          .fillStyle(0x3a4038, a)
          .fillRect(x - 2, G + 10, 17, 3)
          .fillRect(x + 29, G + 20, 12, 4);
        if (i % 3 === 0) {
          g.lineStyle(4, 0x4f5141, a);
          g.beginPath();
          g.moveTo(x + 72, G);
          g.lineTo(x + 70, G - 58);
          g.moveTo(x + 71, G - 23);
          g.lineTo(x + 49, G - 43);
          g.moveTo(x + 70, G - 36);
          g.lineTo(x + 88, G - 52);
          g.strokePath();
        }
      }
      g.fillStyle(0x484733, era.pollution * 0.27).fillRect(
        0,
        G + 30,
        W,
        H - G - 30,
      );
      for (let i = 0; i < 7; i++)
        g.fillStyle(
          i % 2 ? 0x62613d : 0x5c4561,
          era.pollution * 0.27,
        ).fillEllipse(
          mod(i * 177 - distance * 0.1, W + 180) - 90,
          G + 46 + (i % 3) * 8,
          122,
          6,
        );
    }
    if (era.aircraft) {
      g.fillStyle(0x4a5048, 0.9);
      for (let i = 0; i < 3; i++) {
        const x = mod(time * 42 + i * 410, W + 360) - 180,
          y = 140 + i * 30;
        g.fillPoints(
          [
            { x: x - 46, y },
            { x: x + 48, y },
            { x: x + 12, y: y + 7 },
            { x: x - 26, y: y + 6 },
            { x: x - 46, y: y - 12 },
          ],
          true,
        ).fillRect(x - 7, y - 16, 12, 38);
      }
    }
    if (era.satellites) {
      const x = mod(time * 17 + 270, W + 140) - 70;
      g.fillStyle(0xd2d6d8, 0.8)
        .fillRect(x, 112, 8, 6)
        .fillStyle(0x6e8795, 0.8)
        .fillRect(x - 14, 110, 11, 10)
        .fillRect(x + 11, 110, 11, 10);
    }
    if (era.war)
      this.explosions.forEach((image, i) => {
        const phase = mod(time * 0.35 + i * 0.24, 1);
        image
          .setTexture(`river-explosion-${Math.floor(phase * 8) % 8}`, "0")
          .setPosition(225 + i * 211, G - 160)
          .setAlpha(Math.sin(phase * Math.PI) * 0.9)
          .setVisible(true);
      });
  }
  destroy() {
    for (const image of [
      ...this.story,
      ...this.ancient,
      ...this.smoke,
      ...this.explosions,
      this.haze,
    ])
      image.destroy();
    this.hud.destroy();
    this.details.destroy();
    this.ending.destroy();
  }
}
