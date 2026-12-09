import Phaser from "phaser";
import { riverLifeAtlases } from "./generated/river-life-atlases";
import { game } from "./state";
import { G } from "./config";
import { landingEffects } from "./landing-effects";
import { dayCycle } from "./day-cycle";
import { WORLD_PIPELINE } from "./world-palette";
import { RIVER_ART_REVISION } from "./river-art-style";
import { withRenderTarget } from "./graphics";
import { drawCollectibleFish } from "./collectible-fish-art";
const collectibleVersion: { key: string; artRevision?: number } =
  riverLifeAtlases.collectible;

const ASSETS = [
  riverLifeAtlases.collectible,
  riverLifeAtlases["landing-grain"],
];
type Particle = Phaser.GameObjects.Particles.Particle;

/** River-only rendering. Pickups and landing physics remain in their existing modules. */
export class PhaserRiverGameplay {
  static preload(scene: Phaser.Scene) {
    for (const art of ASSETS) {
      if (
        art.key === collectibleVersion.key &&
        collectibleVersion.artRevision !== RIVER_ART_REVISION
      )
        continue;
      scene.load.atlas(
        art.key,
        import.meta.env.BASE_URL + art.png,
        import.meta.env.BASE_URL + art.json,
      );
    }
  }
  private readonly fish: Phaser.GameObjects.Image[] = [];
  private readonly grains: Array<{ circle: Particle; snowLine: Particle }> = [];
  private readonly emitter: Phaser.GameObjects.Particles.ParticleEmitter;
  constructor(private readonly scene: Phaser.Scene) {
    if (!scene.textures.exists(collectibleVersion.key)) {
      const source = document.createElement("canvas");
      source.width = 128;
      source.height = 128;
      const ctx = source.getContext("2d")!;
      for (let row = 0; row < 2; row++) {
        ctx.save();
        ctx.scale(2, 2);
        ctx.translate(24, 16 + row * 32);
        withRenderTarget(ctx, () => drawCollectibleFish(true));
        ctx.restore();
      }
      scene.textures
        .addCanvas(collectibleVersion.key, source)!
        .add("0", 0, 0, 0, 128, 64);
    }
    this.emitter = scene.add
      .particles(0, 0, riverLifeAtlases["landing-grain"].key, {
        frame: "0",
        emitting: false,
        lifespan: 1e12,
        speed: 0,
      })
      .setName("river-landing-particles")
      .setDepth(1.8)
      .setScrollFactor(0)
      .setPipeline(WORLD_PIPELINE)
      .setActive(false)
      .setVisible(false);
  }
  sync(visible: boolean) {
    const art = riverLifeAtlases.collectible;
    for (let i = 0; visible && i < game.fishes.length; i++) {
      let image = this.fish[i];
      if (!image) {
        image = this.scene.add
          .image(0, 0, art.key, "0")
          .setOrigin(art.rootX / art.width, art.rootY / art.height)
          .setDisplaySize(art.width, art.height)
          .setDepth(0.4)
          .setScrollFactor(0)
          .setPipeline(WORLD_PIPELINE)
          .setName(`river-collectible-${i}`);
        this.fish.push(image);
      }
      const fish = game.fishes[i];
      image.setPosition(fish.x, G - fish.h).setVisible(true);
    }
    for (let i = visible ? game.fishes.length : 0; i < this.fish.length; i++)
      this.fish[i].setVisible(false);
    const items = landingEffects.particles;
    this.emitter.setVisible(visible && items.length > 0);
    if (!visible) return;
    const dark = dayCycle.sample(game.elapsed).dark;
    for (let i = 0; i < items.length; i++) {
      if (!this.grains[i]) {
        const circle = this.emitter.emitParticle(1, 0, 0)!;
        const snowLine = this.emitter.emitParticle(1, 0, 0)!;
        snowLine.frame = this.scene.textures
          .get(riverLifeAtlases["landing-grain"].key)
          .get("1");
        this.grains.push({ circle, snowLine });
      }
      const grain = items[i],
        pair = this.grains[i];
      const alpha = (1 - grain.age / grain.life) * 0.65;
      const tint = Number.parseInt(
        landingEffects.color(grain, dark).slice(1),
        16,
      );
      pair.circle.x = pair.snowLine.x = grain.x;
      pair.circle.y = pair.snowLine.y = grain.y;
      pair.circle.tint = pair.snowLine.tint = tint;
      pair.circle.alpha = alpha;
      pair.circle.scaleX = pair.circle.scaleY = grain.size / 12;
      pair.snowLine.alpha = grain.world === 1 ? alpha : 0;
      pair.snowLine.scaleX = pair.snowLine.scaleY = 0.25;
    }
    for (let i = items.length; i < this.grains.length; i++)
      this.grains[i].circle.alpha = this.grains[i].snowLine.alpha = 0;
  }
  destroy() {
    for (const image of this.fish) image.destroy();
    this.emitter.destroy();
    for (const art of ASSETS) this.scene.textures.remove(art.key);
  }
}
