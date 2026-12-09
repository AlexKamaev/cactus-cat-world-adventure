import type Phaser from "phaser";
import { parallax } from "./parallax";

/** Only tile recycling is computed here; Phaser's camera applies the actual parallax. */
export function riverWorldX(name: string, seed: number, cameraX: number) {
  const layer = parallax.layer(name);
  const tile = layer.span
    ? Math.floor((seed - cameraX * layer.rate) / layer.span)
    : 0;
  return seed - tile * (layer.span ?? 0) - (layer.margin ?? 0);
}

/** Shared animal simulations return viewport coordinates for Canvas compatibility. */
export function bindRiverMotion(
  image: Phaser.GameObjects.Image,
  cameraX: number,
  rate: number,
) {
  image.setScrollFactor(rate, 0);
  if (image.visible) image.x += cameraX * rate;
}
