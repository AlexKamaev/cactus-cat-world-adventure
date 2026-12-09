import { line, ellipse, circle, tri } from "./graphics";

/** The collectible's original artwork, shared by Canvas and generated sprites. */
export function drawCollectibleFish() {
  ellipse(0, 0, 17, 10, "#80dfed");
  tri(12, 0, 27, -12, 27, 12, "#4fb3d0");
  circle(-8, -2, 2.3, "#243650");
  line(-1, -5, 4, 0, 2, "#d9ffff");
}
