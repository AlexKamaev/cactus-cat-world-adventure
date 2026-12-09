import Phaser from "phaser";
import { bakeCatAtlas, catFrame, CAT_CELL } from "./cat-atlas";
import { game } from "./state";
import { G } from "./config";
import type { CatSkinId } from "./cat-skins";

function textureFor(scene: Phaser.Scene, skin: CatSkinId) {
  const key = `cat-atlas-${skin}`;
  if (scene.textures.exists(key)) return key;
  const atlas = bakeCatAtlas(skin);
  const texture = scene.textures.addCanvas(key, atlas.canvas);
  if (!texture) throw new Error("Cannot create cat atlas");
  for (const frame of atlas.frames)
    texture.add(frame.name, 0, frame.x, frame.y, frame.width, frame.height);
  return key;
}
/** Physics remains in jump-physics.ts; this Sprite only displays its current pose. */
export class CatSprite extends Phaser.GameObjects.Sprite {
  constructor(scene: Phaser.Scene) {
    super(scene, 133, G, textureFor(scene, game.skin), "idle");
    this.setName("cat");
    this.setDepth(1);
    this.setOrigin(
      CAT_CELL.bodyX / CAT_CELL.width,
      CAT_CELL.feetY / CAT_CELL.height,
    );
    this.setScale(1 / CAT_CELL.resolution);
    this.sync();
  }
  sync() {
    const key = `cat-atlas-${game.skin}`;
    if (this.texture.key !== key) {
      const old = this.texture.key;
      this.setTexture(textureFor(this.scene, game.skin), "idle");
      // Only the selected coat occupies texture memory; switching never grows the cache.
      if (old.startsWith("cat-atlas-")) this.scene.textures.remove(old);
    }
    this.setFrame(catFrame(game));
    this.setPosition(133, G - game.y);
    this.setAlpha(
      game.invulnerable > 0 && Math.floor(game.invulnerable * 10) % 2 === 0
        ? 0.3
        : 1,
    );
  }
}
