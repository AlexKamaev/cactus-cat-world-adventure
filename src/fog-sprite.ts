import { smokeSprite } from "./smoke-sprite";
/** A cool, pale version of the shared soft smoke mask, baked once. */
export const fogSprite = document.createElement("canvas");
fogSprite.width = fogSprite.height = 96;
const ctx = fogSprite.getContext("2d")!;
ctx.drawImage(smokeSprite, 0, 0);
ctx.globalCompositeOperation = "source-in";
ctx.fillStyle = "#dce8eb";
ctx.fillRect(0, 0, 96, 96);
