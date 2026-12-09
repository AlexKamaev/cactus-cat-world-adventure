import Phaser from "phaser";
import { weather, rainPosition } from "./weather";
import { game } from "./state";
import { WORLD_PIPELINE } from "./world-palette";

const TEXTURE = "weather-rain-streak";

/** Fixed particle pool: shared weather math owns motion, Phaser owns rendering. */
export class PhaserRain {
  private readonly scene: Phaser.Scene;
  private readonly emitters: Phaser.GameObjects.Particles.ParticleEmitter[];
  private readonly particles: Phaser.GameObjects.Particles.Particle[] = [];
  private readonly position = { x: 0, y: 0 };

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
    const source = document.createElement("canvas");
    source.width = 8;
    source.height = 128;
    const ctx = source.getContext("2d")!;
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 4;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(4, 4);
    ctx.lineTo(4, 124);
    ctx.stroke();
    scene.textures.addCanvas(TEXTURE, source);
    this.emitters = [0.06, 1.9].map((depth, index) =>
      scene.add
        .particles(0, 0, TEXTURE, {
          emitting: false,
          lifespan: 1e12,
          speed: 0,
        })
        .setDepth(depth)
        .setScrollFactor(0)
        .setName(`rain-${index ? "front" : "back"}`)
        .setPipeline(WORLD_PIPELINE)
        .setActive(false)
        .setVisible(false),
    );
    const points = weather.sample(game.speed, game.clock, game.distance).points;
    for (const point of points) {
      const particle = this.emitters[point.depth > 0.72 ? 1 : 0].emitParticle(
        1,
        0,
        0,
      )!;
      particle.alpha = 0;
      particle.rotation = Math.atan(0.22);
      this.particles.push(particle);
    }
  }

  sync(visible: boolean, dark: number) {
    for (const emitter of this.emitters) emitter.setVisible(visible);
    if (!visible) return;
    const frame = weather.sample(game.speed, game.clock, game.distance);
    const tint = Number.parseInt(weather.rainTint(dark).slice(1), 16);
    for (let i = 0; i < this.particles.length; i++) {
      const particle = this.particles[i];
      if (i >= frame.count) {
        particle.alpha = 0;
        continue;
      }
      const point = frame.points[i];
      const foreground = point.depth > 0.72;
      const { x, y } = rainPosition(point, this.position);
      particle.x = x + point.length * 0.11;
      particle.y = y - point.length * 0.5;
      particle.scaleX = (0.7 + point.depth * 0.65) / 4;
      particle.scaleY = (point.length * Math.hypot(1, 0.22)) / 120;
      particle.alpha = Math.min(
        foreground ? 0.48 : 0.75,
        (foreground ? 0.24 : 0.35) * frame.gust,
      );
      particle.tint = tint;
    }
  }

  destroy() {
    for (const emitter of this.emitters) emitter.destroy();
    this.scene.textures.remove(TEXTURE);
  }
}
