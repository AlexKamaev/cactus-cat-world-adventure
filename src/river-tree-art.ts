/** Approved Canvas drawings; imported only by the build-time generator. */
import { shade } from "./graphics";
type RGB = [number, number, number];
type Palette = Record<
  | "leaf"
  | "light"
  | "shadow"
  | "bark"
  | "barkLight"
  | "barkDark"
  | "dark"
  | "moss",
  RGB
>;
type Shape = { height: number; crowns: number[][] };
function roundTree(
  ctx: CanvasRenderingContext2D,
  p: Palette,
  initialSeed: number,
) {
  let seed = initialSeed;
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

  detailed(p);
}
function willowTree(
  ctx: CanvasRenderingContext2D,
  p: Palette,
  initialSeed: number,
) {
  let seed = initialSeed;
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
  const height = 134;
  const crowns = [[0, -height + 10, 51, 33]];
  const inside = (x: number, y: number) =>
    crowns.some(
      ([cx, cy, rx, ry]) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 < 1,
    );
  function detailed(p: Palette) {
    const bark = ctx.createLinearGradient(-8, 0, 8, 0);
    bark.addColorStop(0, paint(p.barkDark));
    bark.addColorStop(0.4, paint(p.bark));
    bark.addColorStop(0.8, paint(p.barkLight));
    bark.addColorStop(1, paint(p.bark));
    for (const x of [-25, -13, 17, 29]) {
      branch([x, 3, x * 0.4, -4, 0, -19], 3.2, paint(p.bark));
      branch([x, 2, x * 0.4, -6, 0, -18], 0.5, paint(p.barkLight));
    }
    ctx.fillStyle = bark;
    ctx.beginPath();
    ctx.moveTo(-9, 2);
    ctx.bezierCurveTo(-5, -35, -5, -73, -3, -121);
    ctx.quadraticCurveTo(0, -128, 3, -120);
    ctx.bezierCurveTo(5, -76, 6, -33, 10, 2);
    ctx.closePath();
    ctx.fill();
    for (const [x, y] of [
      [-42, -123],
      [42, -128],
      [-24, -141],
      [22, -143],
    ]) {
      branch([0, -67, x * 0.26, -97, x * 0.64, -113, x, y], 3.6, paint(p.bark));
      branch(
        [-1, -69, x * 0.26 - 1, -98, x * 0.64 - 1, -114, x - 1, y - 1],
        0.6,
        paint(p.barkLight),
      );
    }
    for (let i = 0; i < 85; i++) {
      const y = -random() * 115,
        x = (random() - 0.5) * (10 + y * 0.04);
      branch(
        [x, y, x + random() - 0.5, y - 4 - random() * 12],
        0.25 + random() * 0.45,
        paint(mix(p.barkDark, p.bark, 0.25)),
      );
    }
    for (let i = 0; i < 55; i++)
      ellipse(
        (random() - 0.5) * 10,
        -random() * 45,
        0.3 + random() * 0.8,
        0.6 + random() * 1.5,
        paint(mix(p.moss, p.bark, random() * 0.5)),
      );
    const g = ctx.createRadialGradient(-17, -145, 1, 0, -124, 62);
    g.addColorStop(0, paint(mix(p.leaf, p.light, 0.35)));
    g.addColorStop(1, paint(p.shadow));
    ellipse(0, -124, 51, 33, g);
    for (let i = 0; i < 65; i++) {
      let x, y;
      do {
        x = -49 + random() * 98;
        y = -155 + random() * 62;
      } while (!inside(x, y));
      const radius = 4 + random() * 8,
        light = clamp((-y - 98) / 70 - x / 220);
      ellipse(
        x,
        y,
        radius * 1.25,
        radius * 0.8,
        paint(mix(p.shadow, p.leaf, 0.45 + light * 0.45)),
      );
    }
    for (let i = 0; i < 1200; i++) {
      let x, y;
      do {
        x = -51 + random() * 102;
        y = -157 + random() * 66;
      } while (!inside(x, y));
      const light = clamp((-y - 95) / 75 - x / 240 + random() * 0.25);
      let color = mix(p.shadow, p.leaf, 0.5 + light * 0.4);
      if (i % 4 === 0) color = mix(color, p.light, 0.2 + light * 0.3);
      ellipse(
        x,
        y,
        0.4 + random() * 0.55,
        1 + random() * 1.2,
        paint(color),
        random() * 0.9 - 0.45,
      );
    }
    // Individual flexible shoots, with two rows of thin willow leaves.
    for (let strand = 0; strand < 42; strand++) {
      const x = -53 + strand * 2.6 + (random() - 0.5) * 2;
      const startX = x * 0.7,
        startY = -137 + random() * 14;
      const endX = x - 3 + random() * 6,
        endY = -65 + random() * 19 - Math.abs(x) * 0.08;
      const controlX = x + random() * 6 - 3,
        controlY = startY + 24;
      branch(
        [startX, startY, controlX, controlY, endX, endY],
        0.35 + random() * 0.4,
        paint(mix(p.shadow, p.bark, 0.25)),
      );
      const light = clamp(0.38 - x / 190 + random() * 0.22);
      for (let j = 0; j < 38; j++) {
        const u = (j + 0.5) / 38,
          v = 1 - u;
        const px = v * v * startX + 2 * v * u * controlX + u * u * endX;
        const py = v * v * startY + 2 * v * u * controlY + u * u * endY;
        for (const side of [-1, 1]) {
          const offset = side * (0.8 + random() * 0.7),
            leafLight = light * 0.7 + random() * 0.3;
          let color = mix(p.shadow, p.leaf, 0.45 + leafLight * 0.5);
          if ((j + strand) % 5 === 0)
            color = mix(color, p.light, 0.27 + leafLight * 0.25);
          ellipse(
            px + offset,
            py + 1,
            0.36 + random() * 0.35,
            1.45 + random() * 1.05,
            paint(color),
            side * 0.25 + (random() - 0.5) * 0.3,
          );
        }
      }
    }
    for (let i = 0; i < 14; i++) {
      const x = (random() - 0.5) * 38;
      branch(
        [x, 3, x + random() * 2 - 1, -1 - random() * 5],
        0.35,
        paint(p.moss),
      );
    }
  }

  detailed(p);
}
function otherTree(
  ctx: CanvasRenderingContext2D,
  p: Palette,
  initialSeed: number,
  kind: "wide" | "birch" | "tall",
  tree: Shape,
) {
  let seed = initialSeed;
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
  function ellipse(
    x: number,
    y: number,
    rx: number,
    ry: number,
    fill: string | CanvasGradient,
    angle = 0,
  ) {
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, angle, 0, Math.PI * 2);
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
  function inside(tree: Shape, x: number, y: number) {
    return tree.crowns.some(
      ([cx, cy, rx, ry]) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 < 1,
    );
  }
  function trunk(tree: Shape, p: Palette) {
    const h = tree.height,
      width = kind === "birch" ? 4.2 : kind === "tall" ? 5.2 : 7.4;
    const bark = ctx.createLinearGradient(-width, 0, width, 0);
    bark.addColorStop(0, paint(p.dark));
    bark.addColorStop(0.3, paint(p.bark));
    bark.addColorStop(0.72, paint(p.barkLight));
    bark.addColorStop(1, paint(p.bark));
    for (const x of [-width * 2.7, -width * 1.3, width * 1.7, width * 3]) {
      branch(
        [x, 3, x * 0.42, -5, 0, -20],
        kind === "birch" ? 2.2 : 3.5,
        paint(p.bark),
      );
      branch([x, 2, x * 0.42, -6, 0, -18], 0.5, paint(p.barkLight));
    }
    ctx.fillStyle = bark;
    ctx.beginPath();
    ctx.moveTo(-width, 2);
    ctx.bezierCurveTo(-width * 0.6, -h * 0.3, -3, -h * 0.65, -2, -h + 14);
    ctx.quadraticCurveTo(0, -h + 5, 2, -h + 14);
    ctx.bezierCurveTo(4, -h * 0.6, width * 0.7, -h * 0.2, width, 2);
    ctx.closePath();
    ctx.fill();
    const limbs =
      kind === "wide"
        ? [
            [-44, -h + 4],
            [43, -h + 2],
            [-21, -h - 18],
            [21, -h - 20],
          ]
        : kind === "birch"
          ? [
              [-27, -h + 13],
              [29, -h - 4],
              [-16, -h - 17],
              [17, -h - 29],
            ]
          : [
              [-16, -h + 26],
              [18, -h + 12],
              [-13, -h - 16],
              [11, -h - 31],
            ];
    limbs.forEach(([x, y], i) => {
      const b = [0, -h * 0.47, x * 0.18, -h * 0.66, x * 0.62, y + 16, x, y];
      branch(b, 3.3 - i * 0.35, paint(p.bark));
      branch(
        b.map((v, j) => (j % 2 ? v - 1 : v - 0.6)),
        0.55,
        paint(p.barkLight),
      );
    });
    if (kind === "birch") {
      for (let i = 0; i < 34; i++) {
        const y = -7 - random() * (h - 30),
          x = (random() - 0.5) * 4.5,
          w = 1.5 + random() * 4;
        ctx.fillStyle = paint(mix(p.dark, p.bark, random() * 0.25));
        ctx.beginPath();
        ctx.moveTo(x - w, y);
        ctx.lineTo(x + w * 0.8, y - 0.9);
        ctx.lineTo(x + w * 0.55, y + 1.1);
        ctx.lineTo(x - w * 0.6, y + 1.8);
        ctx.closePath();
        ctx.fill();
        branch(
          [x - w, y - 0.6, x + w * 0.7, y - 1.3],
          0.35,
          paint(p.barkLight),
        );
        if (i % 5 === 0) {
          branch(
            [x - w, y + 2, x - w - 1, y + 4, x - w + 0.5, y + 5],
            0.4,
            paint(p.barkLight),
          );
        }
      }
    } else {
      for (let i = 0; i < 105; i++) {
        const y = -random() * (h - 24),
          x = (random() - 0.5) * (width * 1.3 + y * 0.016),
          length = 3 + random() * 13;
        branch(
          [
            x,
            y,
            x + random() * 1.2 - 0.6,
            y - length * 0.45,
            x + random() - 0.5,
            y - length,
          ],
          0.23 + random() * 0.45,
          paint(mix(p.dark, p.bark, 0.25)),
        );
      }
    }
    for (let i = 0; i < 55; i++)
      ellipse(
        (random() - 0.5) * width * 1.3,
        -random() * 42,
        0.3 + random() * 0.6,
        0.5 + random() * 0.9,
        paint(mix(p.moss, p.bark, random() * 0.55)),
      );
  }
  function detailed(tree: Shape, p: Palette) {
    trunk(tree, p);
    const h = tree.height;
    tree.crowns.forEach(([x, y, rx, ry]) => {
      const g = ctx.createRadialGradient(
        x - rx * 0.25,
        y - ry * 0.4,
        1,
        x,
        y,
        Math.max(rx, ry) * 1.5,
      );
      g.addColorStop(0, paint(mix(p.leaf, p.light, 0.32)));
      g.addColorStop(1, paint(p.shadow));
      ellipse(x, y, rx, ry, g);
    });
    const minX = Math.min(...tree.crowns.map((e) => e[0] - e[2]));
    const maxX = Math.max(...tree.crowns.map((e) => e[0] + e[2]));
    const minY = Math.min(...tree.crowns.map((e) => e[1] - e[3]));
    const maxY = Math.max(...tree.crowns.map((e) => e[1] + e[3]));
    const points = [];
    for (let i = 0; i < 85; i++) {
      let x, y;
      do {
        x = minX + random() * (maxX - minX);
        y = minY + random() * (maxY - minY);
      } while (!inside(tree, x, y));
      const radius =
        kind === "tall"
          ? 4 + random() * 6
          : kind === "birch"
            ? 4 + random() * 8
            : 6 + random() * 10;
      const light = clamp(((maxY - y) / (maxY - minY)) * 0.75 - x / 250);
      const ry = radius * (kind === "tall" ? 1.5 : 0.85),
        rx = radius * (kind === "tall" ? 0.85 : 1.2);
      const g = ctx.createRadialGradient(
        x - radius * 0.25,
        y - radius * 0.45,
        0,
        x,
        y,
        radius * 1.65,
      );
      g.addColorStop(0, paint(mix(p.leaf, p.light, 0.12 + light * 0.25)));
      g.addColorStop(1, paint(mix(p.shadow, p.leaf, 0.35)));
      ellipse(x, y, rx, ry, g);
      points.push({ x, y, rx, ry, light });
    }
    const leafCount = kind === "wide" ? 2600 : kind === "birch" ? 2100 : 1950;
    for (let i = 0; i < leafCount; i++) {
      const group = points[i % points.length],
        angle = random() * Math.PI * 2,
        d = Math.sqrt(random());
      const x = group.x + Math.cos(angle) * d * group.rx,
        y = group.y + Math.sin(angle) * d * group.ry;
      const light = clamp(group.light * 0.65 + random() * 0.4);
      let leaf = mix(p.shadow, p.leaf, 0.45 + light * 0.55);
      if (i % 3 === 0) leaf = mix(leaf, p.light, 0.18 + light * 0.38);
      const rx = 0.5 + random() * (kind === "wide" ? 1.2 : 0.7),
        ry = kind === "tall" ? 1 + random() * 1.2 : 0.4 + random() * 0.65;
      const tilt =
        kind === "tall" ? random() * 0.9 - 0.45 : random() * 2.2 - 1.1;
      if (kind === "birch" && i % 4 === 0) {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(tilt);
        ctx.fillStyle = paint(leaf);
        ctx.beginPath();
        ctx.moveTo(0, -ry * 1.4);
        ctx.quadraticCurveTo(rx * 1.4, 0, 0, ry);
        ctx.quadraticCurveTo(-rx, 0, 0, -ry * 1.4);
        ctx.fill();
        ctx.restore();
      } else ellipse(x, y, rx, ry, paint(leaf), tilt);
      if (i % 13 === 0)
        branch(
          [x - rx * 0.45, y + ry * 0.2, x + rx * 0.5, y - ry * 0.25],
          0.15,
          paint(mix(leaf, p.light, 0.4)),
        );
    }
    if (kind === "birch")
      for (let i = 0; i < 12; i++) {
        const x = (random() - 0.5) * 35,
          y = -h * 0.6 - random() * h * 0.35;
        branch(
          [x * 0.4, y + 7, x, y, x + 4, y - 5],
          0.35,
          paint(mix(p.bark, p.shadow, 0.4)),
        );
      }
    for (let i = 0; i < 15; i++) {
      const x = (random() - 0.5) * 34;
      branch(
        [x, 3, x + random() * 2 - 1, -1 - random() * 5],
        0.35,
        paint(p.moss),
      );
    }
  }

  detailed(tree, p);
}
const greens = [
  "#4f8053",
  "#729456",
  "#39775c",
  "#7c9f65",
  "#518b73",
  "#879854",
];
const bases: Record<number, Shape> = {
  0: { height: 171, crowns: [] },
  1: {
    height: 132,
    crowns: [
      [0, -122, 58, 35],
      [-30, -127, 34, 28],
      [17, -144, 36, 29],
    ],
  },
  2: { height: 134, crowns: [] },
  3: {
    height: 167,
    crowns: [
      [-14, -145, 26, 40],
      [13, -172, 30, 42],
    ],
  },
  4: {
    height: 169,
    crowns: [
      [0, -152, 24, 65],
      [-7, -175, 19, 39],
    ],
  },
};
export function generateDetailedTreeAtlas() {
  return Array.from({ length: 72 }, (_, id) => {
    const layer = Math.floor(id / 24),
      index = id % 24,
      seed = index * 47 + layer * 113,
      variant = seed % 5,
      height = 115 + ((seed * 13) % 72);
    const width = 192,
      rootX = 96,
      rootY = Math.ceil(height * 1.5 + 12),
      frameHeight = rootY + 14;
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = frameHeight * 2;
    const ctx = canvas.getContext("2d")!;
    for (let dark = 0; dark <= 1; dark++) {
      const rgb = (day: string, night: string): RGB => {
        const c = shade(day, night, dark);
        return [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)) as RGB;
      };
      const barkDark = rgb(variant === 3 ? "#655f50" : "#493d31", "#28333a");
      const palette: Palette = {
        leaf: rgb(
          shade(greens[seed % 6], "#a4c0ae", (2 - layer) * 0.17),
          "#263f43",
        ),
        light: rgb("#adc58a", "#4a6860"),
        shadow: rgb("#204a38", "#192c33"),
        bark: rgb(
          variant === 3 ? "#c2c3a4" : "#746047",
          variant === 3 ? "#748384" : "#3f4545",
        ),
        barkLight: rgb(variant === 3 ? "#ece9d1" : "#b29b70", "#748384"),
        barkDark,
        dark: barkDark,
        moss: rgb("#728f49", "#465b49"),
      };
      ctx.save();
      ctx.translate(rootX, dark * frameHeight + rootY);
      ctx.scale(0.94 + ((seed * 7) % 13) / 100, height / bases[variant].height);
      if (variant === 0) roundTree(ctx, palette, seed);
      else if (variant === 2) willowTree(ctx, palette, seed);
      else
        otherTree(
          ctx,
          palette,
          seed,
          variant === 1 ? "wide" : variant === 3 ? "birch" : "tall",
          bases[variant],
        );
      ctx.restore();
    }
    return {
      name: "tree-" + layer + "-" + index,
      key: "river-tree-source-" + layer + "-" + index,
      width,
      height: frameHeight,
      rootX,
      rootY,
      count: 1,
      png: canvas.toDataURL("image/png"),
      atlas: {
        frames: { "0": { frame: { x: 0, y: 0, w: width, h: frameHeight } } },
        meta: { size: { w: width, h: canvas.height } },
      },
    };
  });
}
