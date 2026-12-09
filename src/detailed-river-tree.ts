import { shade } from "./graphics";
type RGB = [number, number, number];
type Palette = Record<
  "leaf" | "light" | "shadow" | "bark" | "barkLight" | "barkDark" | "moss",
  RGB
>;
const SIZE = { width: 172, height: 260, x: 86, y: 250, resolution: 2 };
let image: CanvasImageSource | undefined;
let mixed: HTMLCanvasElement | undefined;
let lastDark = NaN;
export function installDetailedTreeImage(source: CanvasImageSource) {
  image = source;
  lastDark = NaN;
}
export function drawDetailedRiverTree(
  ctx: CanvasRenderingContext2D,
  dark: number,
  lean: number,
) {
  if (!image) return false;
  const sw = SIZE.width * 2,
    sh = SIZE.height * 2;
  let source: CanvasImageSource = image,
    sy = dark === 1 ? sh : 0;
  if (dark !== 0 && dark !== 1) {
    if (!mixed) {
      mixed = document.createElement("canvas");
      mixed.width = sw;
      mixed.height = sh;
    }
    if (lastDark !== dark) {
      const c = mixed.getContext("2d")!;
      c.save();
      c.globalCompositeOperation = "copy";
      c.globalAlpha = 1 - dark;
      c.drawImage(image, 0, 0, sw, sh, 0, 0, sw, sh);
      c.globalCompositeOperation = "lighter";
      c.globalAlpha = dark;
      c.drawImage(image, 0, sh, sw, sh, 0, 0, sw, sh);
      c.restore();
      lastDark = dark;
    }
    source = mixed;
    sy = 0;
  }
  ctx.save();
  ctx.transform(1, 0, -lean / 171, 1, 0, 0);
  ctx.drawImage(
    source,
    0,
    sy,
    sw,
    sh,
    -SIZE.x,
    -SIZE.y,
    SIZE.width,
    SIZE.height,
  );
  ctx.restore();
  return true;
}
function paintTree(ctx: CanvasRenderingContext2D, dark: number) {
  let seed = 320;
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const mix = (a: RGB, b: RGB, t: number): RGB => [
    a[0] * (1 - t) + b[0] * t,
    a[1] * (1 - t) + b[1] * t,
    a[2] * (1 - t) + b[2] * t,
  ];
  const paint = (a: RGB) =>
    "rgb(" + a.map((v) => Math.round(v)).join(",") + ")";
  const clamp = (v: number) => Math.max(0, Math.min(1, v));
  const rgb = (day: string, night: string): RGB => {
    const h = shade(day, night, dark);
    return [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)) as RGB;
  };
  const palette: Palette = {
    leaf: rgb("#39775c", "#263f43"),
    light: rgb("#adc58a", "#4a6860"),
    shadow: rgb("#204a38", "#192c33"),
    bark: rgb("#746047", "#3f4545"),
    barkLight: rgb("#b29b70", "#748384"),
    barkDark: rgb("#493d31", "#28333a"),
    moss: rgb("#728f49", "#465b49"),
  };
  function ellipse(
    x: number,
    y: number,
    rx: number,
    ry: number,
    fill: string | CanvasGradient,
    rotation = 0,
  ) {
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, rotation, 0, Math.PI * 2);
    ctx.fill();
  }
  function branch(points: number[], width: number, fill: string) {
    ctx.strokeStyle = fill;
    ctx.lineWidth = width;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(points[0], points[1]);
    if (points.length === 8)
      ctx.bezierCurveTo(
        points[2],
        points[3],
        points[4],
        points[5],
        points[6],
        points[7],
      );
    else if (points.length === 6)
      ctx.quadraticCurveTo(points[2], points[3], points[4], points[5]);
    else ctx.lineTo(points[2], points[3]);
    ctx.stroke();
  }
  const height = 171;
  const crowns = [
    [-25, -height + 22, 42, 31],
    [24, -height + 17, 43, 35],
    [0, -height - 9, 43, 36],
  ];
  const inside = (x: number, y: number) =>
    crowns.some(
      ([cx, cy, rx, ry]) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 < 1,
    );
  function detailed(p: Palette) {
    const bark = ctx.createLinearGradient(-9, 0, 8, 0);
    bark.addColorStop(0, paint(p.barkDark));
    bark.addColorStop(0.4, paint(p.bark));
    bark.addColorStop(0.75, paint(p.barkLight));
    bark.addColorStop(1, paint(p.bark));
    // The old trunk and three-part crown retain their height and overall silhouette.
    for (const [x, y, x2] of [
      [-24, 2, -4],
      [26, 3, 5],
      [-13, 7, -2],
      [15, 6, 3],
    ]) {
      branch(
        [x, y, x * 0.55, -5, x2, -12, 0, -22],
        3 + random() * 2,
        paint(mix(p.bark, p.barkDark, 0.28)),
      );
      branch([x, y - 1, x * 0.45, -6, x2, -15], 0.65, paint(p.barkLight));
    }
    ctx.fillStyle = bark;
    ctx.beginPath();
    ctx.moveTo(-8, 2);
    ctx.bezierCurveTo(-5, -35, -5, -95, -3, -149);
    ctx.quadraticCurveTo(0, -158, 3, -147);
    ctx.bezierCurveTo(4, -97, 5, -31, 9, 2);
    ctx.closePath();
    ctx.fill();
    const limbs = [
      [0, -69, -4, -101, -30, -119, -43, -150],
      [1, -87, 7, -111, 29, -121, 45, -155],
      [-1, -108, -7, -132, -11, -152, -7, -179],
      [0, -116, 9, -134, 20, -150, 19, -178],
      [-1, -101, -16, -112, -30, -120, -44, -126],
    ];
    limbs.forEach((path, i) => {
      branch(path, 5.5 - i * 0.55, paint(p.bark));
      branch(
        path.map((v, j) => (j % 2 === 0 ? v - 1 : v - 1)),
        0.8,
        paint(p.barkLight),
      );
    });
    for (let i = 0; i < 86; i++) {
      const y = -5 - random() * 138,
        x = (random() - 0.5) * (8 + y * 0.025),
        length = 2 + random() * 13;
      branch(
        [
          x,
          y,
          x - 1 + random() * 2,
          y - length * 0.5,
          x + (random() - 0.5) * 1.7,
          y - length,
        ],
        0.25 + random() * 0.6,
        paint(mix(p.barkDark, p.bark, 0.35)),
      );
    }
    for (let i = 0; i < 65; i++) {
      const y = -random() * 56,
        x = (random() - 0.5) * 9;
      ellipse(
        x,
        y,
        0.25 + random() * 0.9,
        0.4 + random() * 1.3,
        paint(mix(p.moss, p.bark, 0.35 + random() * 0.35)),
      );
    }
    crowns.forEach(([x, y, rx, ry]) => {
      const g = ctx.createRadialGradient(x - 10, y - 14, 3, x, y, ry * 1.45);
      g.addColorStop(0, paint(mix(p.leaf, p.light, 0.25)));
      g.addColorStop(1, paint(p.shadow));
      ellipse(x, y, rx, ry, g);
    });
    // Clusters break up the smooth ellipse edges into natural leaf masses.
    const clusters = [];
    for (let i = 0; i < 90; i++) {
      let x, y;
      do {
        x = -64 + random() * 128;
        y = -213 + random() * 97;
      } while (!inside(x, y));
      const r = 5 + random() * 10,
        light = clamp((-y - 120) / 110 - x / 250);
      const base = mix(p.shadow, p.leaf, 0.35 + light * 0.55);
      const g = ctx.createRadialGradient(
        x - r * 0.3,
        y - r * 0.5,
        0,
        x,
        y,
        r * 1.3,
      );
      g.addColorStop(0, paint(mix(base, p.light, 0.12 + light * 0.12)));
      g.addColorStop(1, paint(mix(base, p.shadow, 0.35)));
      ellipse(x, y, r * 1.15, r * 0.8, g, random() * 0.8 - 0.4);
      clusters.push({ x, y, r, light });
    }
    // Branches remain visible in small gaps under the canopy.
    branch(
      [-2, -128, -17, -135, -27, -146],
      1.2,
      paint(mix(p.bark, p.shadow, 0.25)),
    );
    branch(
      [4, -126, 21, -137, 30, -153],
      1.1,
      paint(mix(p.bark, p.shadow, 0.25)),
    );
    for (let i = 0; i < 2500; i++) {
      const group = clusters[i % clusters.length],
        a = random() * Math.PI * 2,
        d = Math.sqrt(random()) * group.r;
      const x = group.x + Math.cos(a) * d * 1.1,
        y = group.y + Math.sin(a) * d * 0.75;
      const light = clamp(group.light * 0.5 + random() * 0.5);
      let leaf = mix(p.shadow, p.leaf, 0.45 + light * 0.55);
      if (random() > 0.64) leaf = mix(leaf, p.light, 0.18 + light * 0.4);
      const rx = 0.55 + random() * 1.25,
        ry = 0.3 + random() * 0.7,
        angle = random() * 2.5 - 0.8;
      ellipse(x, y, rx, ry, paint(leaf), angle);
      if (i % 9 === 0)
        branch(
          [x - rx * 0.35, y + ry * 0.2, x + rx * 0.55, y - ry * 0.25],
          0.16,
          paint(mix(leaf, p.light, 0.3)),
        );
    }
    // Fine young twigs and a handful of stems soften the junction with the ground.
    for (let i = 0; i < 18; i++) {
      const x = (random() - 0.5) * 35,
        h = 2 + random() * 5;
      branch(
        [x, 3, x + random() * 2 - 1, 1, x + random() * 3 - 1.5, -h],
        0.35,
        paint(p.moss),
      );
    }
  }

  detailed(palette);
}
/** Build-time only; the game loads the generated PNG instead of repainting leaves. */
export function generateDetailedTreeAtlas() {
  const canvas = document.createElement("canvas");
  canvas.width = SIZE.width * 2;
  canvas.height = SIZE.height * 4;
  const ctx = canvas.getContext("2d")!;
  for (let dark = 0; dark <= 1; dark++) {
    ctx.save();
    ctx.translate(0, dark * SIZE.height * 2);
    ctx.scale(2, 2);
    ctx.translate(SIZE.x, SIZE.y);
    paintTree(ctx, dark);
    ctx.restore();
  }
  return [
    {
      name: "detailed",
      key: "river-detailed-tree",
      width: SIZE.width,
      height: SIZE.height,
      rootX: SIZE.x,
      rootY: SIZE.y,
      count: 1,
      png: canvas.toDataURL("image/png"),
      atlas: {
        frames: {
          "0": { frame: { x: 0, y: 0, w: SIZE.width * 2, h: SIZE.height * 2 } },
        },
        meta: { size: { w: canvas.width, h: canvas.height } },
      },
    },
  ];
}
