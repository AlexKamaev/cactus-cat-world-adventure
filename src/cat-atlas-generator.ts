/** Build-time adapter for the existing poses and artwork of all five coats. */
import { bakeCatAtlas, CAT_CELL } from "./cat-atlas";
import { catSkins } from "./cat-skins";

export function generateCatAtlases() {
  return catSkins.map((skin) => {
    const { canvas, frames } = bakeCatAtlas(skin.id);
    return {
      name: skin.id,
      key: `cat-atlas-${skin.id}`,
      width: CAT_CELL.width,
      height: CAT_CELL.height,
      rootX: CAT_CELL.bodyX,
      rootY: CAT_CELL.feetY,
      count: frames.length,
      png: canvas.toDataURL("image/png"),
      atlas: {
        frames: Object.fromEntries(
          frames.map((frame) => [
            frame.name,
            {
              frame: {
                x: frame.x,
                y: frame.y,
                w: frame.width,
                h: frame.height,
              },
            },
          ]),
        ),
        meta: { size: { w: canvas.width, h: canvas.height } },
      },
    };
  });
}
