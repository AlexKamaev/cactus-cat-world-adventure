/** Shared soft smoke texture; baked once for vehicle exhaust and volcanic plumes. */
export const smokeSprite = document.createElement("canvas");
smokeSprite.width = smokeSprite.height = 96;
const ctx = smokeSprite.getContext("2d")!;
const gradient = ctx.createRadialGradient(48, 48, 3, 48, 48, 46);
gradient.addColorStop(0, "#62616b80");
gradient.addColorStop(0.5, "#72717b40");
gradient.addColorStop(1, "#72717b00");
ctx.fillStyle = gradient;
ctx.fillRect(0, 0, 96, 96);
