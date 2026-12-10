import Phaser from "phaser";
import { catFrame, CAT_CELL } from "./cat-atlas";
import { game } from "./state";
import { G } from "./config";
import type { CatSkinId } from "./cat-skins";
import { catAtlases } from "./generated/cat-atlases";

function enqueueCoat(scene: Phaser.Scene, skin: CatSkinId) {
  const art = catAtlases[skin];
  scene.load.atlas(
    art.key,
    import.meta.env.BASE_URL + art.png,
    import.meta.env.BASE_URL + art.json,
  );
}
function initialTexture(scene: Phaser.Scene) {
  const selected = catAtlases[game.skin].key;
  if (scene.textures.exists(selected)) return selected;
  const loaded = Object.values(catAtlases).find((art) =>
    scene.textures.exists(art.key),
  );
  if (!loaded) throw new Error("Generated cat atlas was not loaded");
  return loaded.key;
}
/** Physics remains in jump-physics.ts; this Sprite only displays its current pose. */
export class CatSprite extends Phaser.GameObjects.Sprite {
  static preload(scene: Phaser.Scene) {
    enqueueCoat(scene, game.skin);
  }
  /** Warm the HTTP cache in the menu without keeping five decoded coats on the GPU. */
  static prewarm() {
    const urls = Object.entries(catAtlases)
      .filter(([skin]) => skin !== game.skin)
      .flatMap(([, art]) => [art.png, art.json]);
    const worker = async () => {
      while (urls.length) {
        const url = urls.shift()!;
        try {
          const response = await fetch(import.meta.env.BASE_URL + url, {
            cache: "force-cache",
          });
          if (response.ok) await response.arrayBuffer();
        } catch {
          /* The normal coat loader can retry later. */
        }
      }
    };
    void Promise.all([worker(), worker()]);
  }
  private loading?: { promise: Promise<void>; cancel: () => void };
  private failed?: CatSkinId;
  private disposed = false;
  constructor(scene: Phaser.Scene) {
    super(scene, 133, G, initialTexture(scene), "idle");
    this.setName("cat");
    this.setScrollFactor(0);
    this.setDepth(1);
    this.setOrigin(
      CAT_CELL.bodyX / CAT_CELL.width,
      CAT_CELL.feetY / CAT_CELL.height,
    );
    this.setScale(1 / CAT_CELL.resolution);
    this.once(Phaser.GameObjects.Events.DESTROY, () => {
      this.disposed = true;
      this.loading?.cancel();
    });
    this.sync();
  }
  /** Loads one new coat at a time; keep the current sprite visible during the request. */
  private loadCoat(skin: CatSkinId) {
    let resolve!: () => void, reject!: (error: Error) => void;
    const promise = new Promise<void>((yes, no) => {
      resolve = yes;
      reject = no;
    });
    const scene = this.scene,
      key = catAtlases[skin].key;
    const done = () => {
      this.loading = undefined;
      if (!scene.textures.exists(key)) {
        this.failed = skin;
        reject(new Error(`Unable to load generated cat atlas: ${key}`));
        return;
      }
      // Rapid menu changes skip intermediate coats and retain one GPU texture.
      if (game.skin !== skin) scene.textures.remove(key);
      this.sync();
      resolve();
    };
    this.loading = {
      promise,
      cancel: () => {
        scene.load.off(Phaser.Loader.Events.COMPLETE, done);
        reject(new Error("Cat sprite was destroyed"));
      },
    };
    promise.catch((error: unknown) => {
      if (!this.disposed) console.error(error);
    });
    scene.load.once(Phaser.Loader.Events.COMPLETE, done);
    enqueueCoat(scene, skin);
    if (!scene.load.isLoading()) scene.load.start();
  }
  async ready() {
    while (!this.disposed && this.texture.key !== catAtlases[game.skin].key) {
      this.sync();
      if (this.loading) await this.loading.promise;
      else if (this.failed === game.skin)
        throw new Error("Selected cat atlas failed to load");
    }
  }
  sync() {
    if (this.disposed) return;
    if (this.failed !== game.skin) this.failed = undefined;
    const key = `cat-atlas-${game.skin}`;
    if (this.texture.key !== key) {
      if (this.scene.textures.exists(key)) {
        const old = this.texture.key;
        this.setTexture(key, "idle");
        if (old.startsWith("cat-atlas-")) this.scene.textures.remove(old);
      } else if (!this.loading && this.failed !== game.skin)
        this.loadCoat(game.skin);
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
