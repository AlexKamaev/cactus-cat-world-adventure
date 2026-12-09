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
import { drawRiverFrog } from "./river-life-art";

export const riverVisitorSpecs = {
  heron: { width: 128, height: 128, rootX: 64, rootY: 80, count: 13 },
  frog: { width: 52, height: 32, rootX: 26, rootY: 16, count: 12 },
  duck: { width: 68, height: 42, rootX: 34, rootY: 28, count: 3 },
  firefly: { width: 24, height: 24, rootX: 12, rootY: 12, count: 1 },
  underwater: { width: 48, height: 20, rootX: 24, rootY: 10, count: 3 },
  debris: { width: 48, height: 24, rootX: 24, rootY: 12, count: 3 },
  skater: { width: 64, height: 24, rootX: 32, rootY: 12, count: 4 },
  mist: { width: 480, height: 80, rootX: 240, rootY: 40, count: 1 },
  kingfisher: { width: 72, height: 60, rootX: 36, rootY: 38, count: 10 },
  "kingfisher-perch": {
    width: 128,
    height: 128,
    rootX: 64,
    rootY: 108,
    count: 1,
  },
  turtle: { width: 76, height: 40, rootX: 38, rootY: 25, count: 2 },
  "turtle-log": { width: 112, height: 42, rootX: 56, rootY: 22, count: 1 },
} as const;
export type RiverVisitorName = keyof typeof riverVisitorSpecs;

function riverLog(dark: number, branch: boolean) {
  const bark = shade("#7d6950", "#424858", dark);
  const grain = shade("#b19b70", "#697186", dark);
  ellipse(-3, 1, 45, 6, shade("#456e68", "#35465e", dark));
  line(-40, -2, 37, -5, 10, bark);
  ellipse(38, -5, 5, 5, grain);
  ellipse(38, -5, 2.5, 3, bark);
  line(-34, -5, 26, -7, 1.2, grain);
  line(-25, 0, 18, -2, 1, grain);
  line(-19, -6, -28, -17, 4, bark);
  if (branch) {
    line(-12, -5, 10, -54, 7, bark);
    line(10, -54, 20, -92, 4, bark);
    line(3, -42, -24, -68, 4, bark);
    line(10, -85, 32, -92, 2.5, bark);
    line(-10, -7, 9, -52, 1.2, grain);
  }
  line(-47, 7, 44, 5, 0.8, shade("#a6d3cf", "#5b7996", dark));
}

function kingfisher(pose: number, dark: number) {
  const blue = shade("#258ead", "#376a85", dark),
    wing = shade("#21607d", "#2b435f", dark);
  const orange = shade("#da8d47", "#a37965", dark),
    white = shade("#eee8c9", "#b3b9bc", dark);
  const flying = pose >= 2,
    fish = pose === 1 || pose >= 6;
  tri(-8, -7, -23, -3, -11, -1, blue);
  ellipse(0, -8, 11, flying ? 5 : 9, blue);
  ellipse(4, -6, 7, flying ? 3 : 6, orange);
  if (flying) {
    const flap = Math.sin((((pose - 2) % 4) * Math.PI) / 2);
    for (const side of [-1, 1]) {
      c.fillStyle = side < 0 ? wing : blue;
      c.beginPath();
      c.moveTo(-6, -9);
      c.quadraticCurveTo(-8, -16 + side * flap * 11, 9, -11 + side * flap * 22);
      c.lineTo(12, -8 + side * flap * 13);
      c.lineTo(4, -6);
      c.closePath();
      c.fill();
    }
  } else {
    ellipse(-3, -9, 6, 8, wing);
    line(-3, 0, -4, 3, 1.3, "#ad7850");
    line(3, 0, 5, 3, 1.3, "#ad7850");
  }
  circle(9, -17, 7, blue);
  ellipse(12, -12, 4, 3, white);
  line(2, -21, 9, -23, 1.2, shade("#65c1c8", "#658f9e", dark));
  tri(14, -18, 31, -15, 14, -14, shade("#344453", "#29364e", dark));
  circle(12, -18, 1.2, "#172c38");
  circle(12.4, -18.5, 0.4, white);
  if (fish) {
    ellipse(24, -8, 2.8, 6, shade("#b4d3c5", "#829daf", dark));
    tri(24, -4, 20, 1, 27, 0, shade("#93b7b1", "#627f99", dark));
    circle(24, -11, 0.65, "#304b53");
  }
}

function turtle(pose: number, dark: number) {
  const green = shade("#7c9158", "#50665b", dark),
    shell = shade("#677c49", "#405746", dark);
  const edge = shade("#435b3c", "#2d4142", dark),
    light = shade("#a5ae6a", "#71816a", dark);
  if (!pose)
    for (const side of [-1, 1]) {
      ellipse(-10, side * 4, 5, 2.3, green);
      ellipse(10, side * 4, 5, 2.3, green);
    }
  tri(-17, -1, -25, 1, -17, 2, green);
  ellipse(0, -3, 18, pose ? 5 : 10, edge);
  ellipse(0, -5, 16, pose ? 4 : 9, shell);
  for (let i = -1; i <= 1; i++) {
    line(i * 8 - 4, pose ? -7 : -10, i * 8, -4, 0.8, light);
    line(i * 8, -4, i * 8 + 5, -6, 0.8, edge);
  }
  ellipse(21, -3, 8, 4, green);
  line(17, -3, 25, -3, 1, light);
  circle(25, -5, 1, "#263f36");
  if (pose) {
    line(-27, 2, 28, 2, 0.8, shade("#9ecbc7", "#5e819b", dark));
    line(-32, 5, 8, 5, 0.7, shade("#9ecbc7", "#5e819b", dark));
  }
}

function heron(pose: number, dark: number) {
  const feather = shade("#b9c9cd", "#76889d", dark);
  const wing = shade("#758d9a", "#455a76", dark);
  const light = shade("#edf0d9", "#a6b3bc", dark);
  const flying = Math.min(1, pose / 4);
  const mix = (a: number, b: number) => a + (b - a) * flying;
  line(mix(-5, -10), -18, mix(-8, -35), mix(-2, -9), 1.5, "#73704e");
  line(mix(1, -10), mix(-18, -14), mix(4, -34), mix(-1, -5), 1.5, "#73704e");
  line(mix(-8, -35), mix(-2, -9), mix(-2, -30), mix(0, -9), 1.3, "#73704e");
  line(mix(4, -34), mix(-1, -5), mix(9, -29), mix(0, -5), 1.3, "#73704e");
  ellipse(mix(-4, 0), mix(-25, -20), mix(11, 15), mix(16, 6), feather);
  if (flying < 1) {
    c.save();
    c.globalAlpha *= 1 - flying;
    ellipse(-7, -25, 7, 12, wing);
    c.restore();
  }
  if (flying > 0) {
    const flap =
      pose >= 5 ? Math.sin(((pose - 5) / 8) * Math.PI * 2) : -0.5 * flying;
    c.save();
    c.globalAlpha *= flying;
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
    c.restore();
  }
  c.strokeStyle = light;
  c.lineWidth = 5;
  c.beginPath();
  c.moveTo(mix(3, 10), mix(-23, -20));
  c.bezierCurveTo(
    mix(17, 15),
    mix(-35, -21),
    mix(-4, 16),
    mix(-38, -28),
    mix(8, 22),
    mix(-48, -30),
  );
  c.stroke();
  const headX = mix(10, 25),
    headY = mix(-49, -31);
  circle(headX, headY, mix(5, 4), light);
  tri(
    headX + 4,
    headY - 1,
    headX + 20,
    headY + 2,
    headX + 4,
    headY + 3,
    "#c9a24e",
  );
  line(headX - 5, headY - 3, headX - 15, headY - 5, 1.5, wing);
  circle(headX + 2, headY - 1, 1, "#202e33");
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
        else if (name === "frog")
          drawRiverFrog(Math.floor(pose / 6), 3, dark, pose % 6);
        else if (name === "duck") duck(pose, dark);
        else if (name === "kingfisher") kingfisher(pose, dark);
        else if (name === "kingfisher-perch") riverLog(dark, true);
        else if (name === "turtle-log") riverLog(dark, false);
        else if (name === "turtle") turtle(pose, dark);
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
const generatedSheets: Readonly<
  Record<
    string,
    { png: string; width: number; height: number; count: number } | undefined
  >
> = riverLifeAtlases;
export function riverVisitorSheet(name: RiverVisitorName) {
  let sheet = sheets.get(name);
  if (!sheet) {
    sheet = createRiverVisitorSheet(name);
    sheets.set(name, sheet);
    const asset = generatedSheets[name];
    const spec = riverVisitorSpecs[name];
    if (
      asset &&
      asset.width === spec.width &&
      asset.height === spec.height &&
      asset.count === spec.count
    ) {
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
