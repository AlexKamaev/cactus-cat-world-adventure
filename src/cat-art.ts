import { getCatSkin } from "./cat-skins";

export interface CatPose {
  air: boolean;
  rising: boolean;
  stride: number;
  squash: number;
}
/** Source artwork shared by the atlas baker and the deterministic Canvas reference. */
export function drawCatArt(
  ctx: CanvasRenderingContext2D,
  skin: ReturnType<typeof getCatSkin>,
  pose: CatPose,
) {
  const line = (
    x: number,
    y: number,
    a: number,
    b: number,
    w: number,
    color: string,
  ) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = w;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(a, b);
    ctx.stroke();
  };
  const ellipse = (
    x: number,
    y: number,
    rx: number,
    ry: number,
    color: string,
  ) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
  };
  const circle = (x: number, y: number, r: number, color: string) =>
    ellipse(x, y, r, r, color);
  const tri = (
    x: number,
    y: number,
    a: number,
    b: number,
    d: number,
    e: number,
    color: string,
  ) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(a, b);
    ctx.lineTo(d, e);
    ctx.closePath();
    ctx.fill();
  };
  ctx.save();
  ctx.translate(0, 22);
  ctx.scale(1 + 0.1 * pose.squash, 1 - 0.1 * pose.squash);
  ctx.translate(0, -22);
  if (pose.air) ctx.rotate(pose.rising ? -0.035 : 0.025);
  const f = skin.fur,
    d = skin.stripes,
    s = pose.stride,
    air = pose.air;
  ctx.strokeStyle = f;
  ctx.lineWidth = 10;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(-23, 0);
  ctx.quadraticCurveTo(-56, 1, -48, -26);
  ctx.stroke();
  line(-18, 7, air ? -8 : -18 + s, air ? 12 : 21, 10, air ? skin.paws : d);
  line(14, 7, air ? 6 : 14 - s, air ? 12 : 21, 10, air ? skin.paws : d);
  ellipse(0, 0, 30, 22, f);
  circle(22, -18, 23, f);
  tri(3, -31, 4, -58, 22, -35, f);
  tri(27, -35, 43, -55, 44, -18, f);
  tri(8, -35, 8, -49, 18, -36, skin.ears);
  tri(30, -37, 40, -47, 40, -30, skin.ears);
  circle(29, -22, 4, skin.eye);
  circle(30, -23, 1.3, "white");
  circle(41, -11, 3, skin.nose);
  line(-8, -18, -4, -10, 4, d);
  line(0, -18, 4, -11, 4, d);
  if (air)
    for (const x of [-17, 11]) {
      line(x, 8, x - 6, 16, 9, skin.paws);
      ellipse(x - 4, 16, 7, 4, skin.paws);
    }
  else {
    line(-18, 10, -18 - s, 21, 10, f);
    line(12, 10, 12 + s, 21, 10, f);
  }
  ctx.restore();
}
