import Phaser from "phaser";
import { riverLifeAtlases } from "./generated/river-life-atlases";
/** Immutable scene artwork is produced by the existing sprite workflow. */
export function preloadRiverScene(scene: Phaser.Scene) {
  for (const art of Object.values(riverLifeAtlases))
    if (/^river-(bank-|atmosphere-|story-|explosion-)/.test(art.key))
      scene.load.atlas(
        art.key,
        import.meta.env.BASE_URL + art.png,
        import.meta.env.BASE_URL + art.json,
      );
}
