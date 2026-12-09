import {
  c,
  circle,
  ellipse,
  line,
  shade,
  tri,
  withRenderTarget,
} from "./graphics";
import { riverLifeAtlases } from "./generated/river-life-atlases";

export const riverVisitorSpecs = {
  heron: { width: 112, height: 100, rootX: 56, rootY: 78, count: 9 },
  duck: { width: 68, height: 42, rootX: 34, rootY: 28, count: 3 },
  firefly: { width: 24, height: 24, rootX: 12, rootY: 12, count: 1 },
  underwater: { width: 48, height: 20, rootX: 24, rootY: 10, count: 3 },
  debris: { width: 48, height: 24, rootX: 24, rootY: 12, count: 3 },
  skater: { width: 64, height: 24, rootX: 32, rootY: 12, count: 4 },
  mist: { width: 480, height: 80, rootX: 240, rootY: 40, count: 1 },
} as const;
export type RiverVisitorName = keyof typeof riverVisitorSpecs;

function heron(pose: number, dark: number) {
  const feather = shade("#b9c9cd", "#76889d", dark);
  const wing = shade("#758d9a", "#455a76", dark);
  const light = shade("#edf0d9", "#a6b3bc", dark);
  if (!pose) {
    line(-5, -18, -8, -2, 1.5, "#73704e");
    line(1, -18, 4, -1, 1.5, "#73704e");
    line(-8, -2, -2, 0, 1.3, "#73704e");
    line(4, -1, 9, 0, 1.3, "#73704e");
    ellipse(-4, -25, 11, 16, feather);
    ellipse(-7, -25, 7, 12, wing);
    c.strokeStyle = light;
    c.lineWidth = 5;
    c.beginPath();
    c.moveTo(3, -23);
    c.bezierCurveTo(17, -35, -4, -38, 8, -48);
    c.stroke();
    circle(10, -49, 5, light);
    tri(14, -50, 30, -47, 14, -46, "#c9a24e");
    line(5, -52, -5, -54, 1.5, wing);
    circle(12, -50, 1, "#202e33");
  } else {
    const flap = Math.sin(((pose - 1) / 8) * Math.PI * 2);
    line(-10, -14, -35, -9, 1.5, "#73704e");
    line(-10, -11, -34, -5, 1.4, "#73704e");
    ellipse(0, -17, 15, 6, feather);
    for (const side of [-1, 1]) {
      c.fillStyle = side < 0 ? wing : feather;
      c.beginPath();
      c.moveTo(-8, -18);
      c.quadraticCurveTo(2, -25 + side * flap * 30, 29, -18 + side * flap * 40);
      c.lineTo(17, -12 + side * flap * 30);
      c.lineTo(5, -12 + side * flap * 17);
      c.closePath();
      c.fill();
    }
    line(10, -18, 22, -26, 4, light);
    circle(25, -27, 4, light);
    tri(28, -28, 43, -26, 28, -24, "#c9a24e");
    circle(26, -28, 0.9, "#202e33");
  }
}

function duck(pose: number, dark: number) {
  const small = pose === 2;
  c.save();
  if (small) c.scale(0.58, 0.58);
  const body = shade(
    small ? "#d9bd65" : pose ? "#998064" : "#acaa99",
    "#6a7180",
    dark,
  );
  const head = shade(
    small ? "#ebce71" : pose ? "#ad9370" : "#386f54",
    "#4e645e",
    dark,
  );
  // A small wake is baked into every bird's sprite.
  line(-28, 2, -15, 1, 0.8, shade("#a6d3ce", "#597d96", dark));
  line(-24, 5, 10, 5, 0.7, shade("#a6d3ce", "#597d96", dark));
  tri(-12, -3, -24, -10, -19, -1, body);
  ellipse(-3, -5, 17, 8, body);
  ellipse(-5, -7, 10, 4, shade(pose ? "#735e49" : "#777e80", "#48566a", dark));
  ellipse(11, -12, 6, 9, head);
  circle(13, -19, 6, head);
  if (!pose) line(7, -12, 16, -11, 1.5, shade("#ede8c5", "#9aa6ad", dark));
  tri(18, -20, 28, -17, 18, -15, shade("#d7a541", "#9d8759", dark));
  circle(15, -20, 1, "#222f34");
  if (pose) {
    line(-12, -9, -6, -7, 0.8, "#c1ab7b");
    line(-7, -11, 0, -9, 0.8, "#c1ab7b");
  }
  c.restore();
}

/** Small immutable sheets: poses across, day/night in two rows. */
export function createRiverVisitorSheet(name: RiverVisitorName) {
  const spec = riverVisitorSpecs[name],
    scale = 2;
  const source = document.createElement("canvas");
  source.width = spec.width * spec.count * scale;
  source.height = spec.height * 2 * scale;
  const ctx = source.getContext("2d")!;
  for (let dark = 0; dark <= 1; dark++)
    for (let pose = 0; pose < spec.count; pose++) {
      ctx.save();
      ctx.scale(scale, scale);
      ctx.translate(pose * spec.width, dark * spec.height);
      ctx.beginPath();
      ctx.rect(0, 0, spec.width, spec.height);
      ctx.clip();
      ctx.translate(spec.rootX, spec.rootY);
      withRenderTarget(ctx, () => {
        if (name === "heron") heron(pose, dark);
        else if (name === "duck") duck(pose, dark);
        else if (name === "underwater") {
          const color = shade("#225c67", "#203d55", dark);
          const tail = (pose - 1) * 2;
          ellipse(0, 0, 12, 3.4, color);
          tri(-8, 0, -19, -4 + tail, -19, 4 + tail, color);
          tri(-1, -2, -5, -6, 5, -2, color);
        } else if (name === "debris") {
          if (pose === 2) {
            line(-16, 1, 15, -2, 2.5, shade("#79644c", "#47505a", dark));
            line(2, -1, 7, -7, 1.3, shade("#79644c", "#47505a", dark));
            line(-9, 0, -14, -4, 1.1, shade("#998564", "#596276", dark));
          } else {
            ellipse(
              0,
              0,
              8,
              3,
              shade(pose ? "#b79249" : "#78985b", "#4c625b", dark),
            );
            line(-7, 1, 10, -1, 0.7, shade("#d0b875", "#778478", dark));
          }
          line(-17, 5, 9, 5, 0.6, shade("#a5d9d9", "#557b96", dark));
        } else if (name === "skater") {
          ctx.strokeStyle = shade("#a8d8d7", "#647f9a", dark);
          ctx.globalAlpha = 0.35 * (1 - pose / 5);
          ctx.beginPath();
          ctx.ellipse(-8, 1, 5 + pose * 5, 1 + pose * 1.4, 0, 0, Math.PI * 2);
          ctx.stroke();
          ctx.globalAlpha = 1;
          const color = shade("#455a4b", "#9aa8a8", dark);
          for (const side of [-1, 1]) {
            line(-1, 0, -9, side * 4, 0.6, color);
            line(1, 0, 8, side * 4, 0.6, color);
          }
          ellipse(0, 0, 2.6, 0.9, color);
        } else if (name === "mist") {
          const haze = ctx.createRadialGradient(0, 0, 3, 0, 0, 230);
          haze.addColorStop(0, shade("#e4efe8cc", "#acbdcfaa", dark));
          haze.addColorStop(1, "#c9ddd800");
          ctx.save();
          ctx.scale(1, 0.16);
          circle(0, 0, 230, haze);
          ctx.restore();
        } else {
          const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, 10);
          glow.addColorStop(0, "#edffb1bb");
          glow.addColorStop(0.25, "#c7f57c55");
          glow.addColorStop(1, "#b3e36900");
          circle(0, 0, 10, glow);
          circle(0, 0, 1.3, "#f2ffc4");
        }
      });
      ctx.restore();
    }
  return source;
}

export function generateRiverVisitorAtlases() {
  return (Object.keys(riverVisitorSpecs) as RiverVisitorName[]).map((name) => {
    const spec = riverVisitorSpecs[name],
      source = createRiverVisitorSheet(name);
    return {
      name,
      key: `river-life-${name}`,
      ...spec,
      png: source.toDataURL("image/png"),
      atlas: {
        frames: Object.fromEntries(
          Array.from({ length: spec.count }, (_, i) => [
            String(i),
            {
              frame: {
                x: i * spec.width * 2,
                y: 0,
                w: spec.width * 2,
                h: spec.height * 2,
              },
            },
          ]),
        ),
        meta: { size: { w: source.width, h: source.height } },
      },
    };
  });
}

// Local previews can use the same baked artwork before the Actions generator runs.
const sheets = new Map<
  RiverVisitorName,
  HTMLCanvasElement | HTMLImageElement
>();
const generatedSheets: Readonly<Record<string, { png: string } | undefined>> =
  riverLifeAtlases;
export function riverVisitorSheet(name: RiverVisitorName) {
  let sheet = sheets.get(name);
  if (!sheet) {
    sheet = createRiverVisitorSheet(name);
    sheets.set(name, sheet);
    const asset = generatedSheets[name];
    if (asset) {
      const image = new Image();
      image.onload = () => sheets.set(name, image);
      image.src = import.meta.env.BASE_URL + asset.png;
    }
  }
  return sheet;
}

export function drawRiverVisitor(
  name: RiverVisitorName,
  pose: number,
  dark: number,
) {
  const spec = riverVisitorSpecs[name],
    sheet = riverVisitorSheet(name);
  const alpha = c.globalAlpha;
  for (let night = 0; night <= 1; night++) {
    const blend = night ? dark : 1 - dark;
    if (blend <= 0) continue;
    c.globalAlpha = alpha * blend;
    c.drawImage(
      sheet,
      pose * spec.width * 2,
      night * spec.height * 2,
      spec.width * 2,
      spec.height * 2,
      -spec.rootX,
      -spec.rootY,
      spec.width,
      spec.height,
    );
  }
  c.globalAlpha = alpha;
}
