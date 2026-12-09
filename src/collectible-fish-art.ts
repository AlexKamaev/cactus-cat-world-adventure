import { line, ellipse, circle, tri } from "./graphics";
import { drawRiverStatic, riverVolume } from "./river-art-style";

/** The collectible's original artwork, shared by Canvas and generated sprites. */
export function drawCollectibleFish(detailed = false) {
  if (detailed) {
    ellipse(0, 0, 17, 10, riverVolume("#79d7df", "#79d7df", 0, -10, 10));
    tri(12, 0, 27, -12, 27, 12, "#489fb7");
    tri(0, -8, 5, -13, 9, -7, "#5dafbd");
    tri(1, 7, 7, 12, 10, 6, "#5dafbd");
    for (let row = 0; row < 3; row++)
      for (let scale = 0; scale < 5; scale++) {
        const x = -3 + scale * 3 + (row % 2);
        line(x, -5 + row * 4, x + 1.5, -3 + row * 4, 0.65, "#b3e9dc");
      }
    line(-4, -6, -4, 6, 1, "#4594a5");
    line(17, 0, 25, -8, 0.8, "#9fd8d7");
    line(17, 0, 25, 8, 0.8, "#9fd8d7");
    circle(-9, -2, 3, "#e2e9b9");
    circle(-9, -2, 2, "#243650");
    circle(-9.6, -2.7, 0.65, "#f4ffff");
    line(-14, 3, -9, 4, 0.7, "#427888");
    return;
  }
  ellipse(0, 0, 17, 10, "#80dfed");
  tri(12, 0, 27, -12, 27, 12, "#4fb3d0");
  circle(-8, -2, 2.3, "#243650");
  line(-1, -5, 4, 0, 2, "#d9ffff");
}

export function drawRiverCollectible() {
  drawRiverStatic("river-collectible", 64, 32, 24, 16, 0, () =>
    drawCollectibleFish(true),
  );
}
