function polygon(points: readonly (readonly number[])[]) {
  const p = new Path2D();
  points.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y)));
  p.closePath();
  return p;
}
const profiles = [
  { width: 620, height: 125, crater: -40, radius: 38, color: "#7b6574" },
  { width: 360, height: 235, crater: 12, radius: 25, color: "#5d5267" },
  { width: 500, height: 188, crater: -65, radius: 32, color: "#705668" },
  { width: 570, height: 180, crater: -94, radius: 27, color: "#625866" },
  { width: 590, height: 147, crater: 0, radius: 71, color: "#806a76" },
  { width: 450, height: 174, crater: 47, radius: 43, color: "#685565" },
];
function flow(crater: number, height: number, index: number, branch = false) {
  const points = Array.from({ length: 49 }, (_, i) => {
    const t = i / 48,
      start = branch ? 0.38 : 0,
      u = start + (1 - start) * t;
    const x =
      crater +
      u * (index % 2 ? 38 : -27) +
      Math.sin(u * Math.PI * (2.2 + index * 0.13)) *
        Math.sin(u * Math.PI) *
        (12 + u * 23) +
      (branch ? t * t * 65 : 0);
    const y = -height + 8 + u * (height - 10),
      width =
        (branch ? 2.5 : 4.5) +
        u * (branch ? 3 : 5) +
        Math.sin(u * 11 + index) * 1.1;
    return { x, y, width };
  });
  const ribbon = polygon([
    ...points.map((p) => [p.x - p.width, p.y]),
    ...[...points].reverse().map((p) => [p.x + p.width, p.y]),
  ]);
  const core = new Path2D();
  points.forEach((p, i) => (i ? core.lineTo(p.x, p.y) : core.moveTo(p.x, p.y)));
  return { ribbon, core, points };
}
export const volcanoPeaks = profiles.map((spec, index) => {
  const { width: w, height: h, crater: x, radius: r } = spec;
  let body: Path2D;
  if (index === 0) {
    body = new Path2D();
    body.moveTo(-w / 2, 0);
    body.bezierCurveTo(-w * 0.3, -h * 0.16, x - 110, -h * 0.78, x - r, -h);
    body.lineTo(x + r, -h + 5);
    body.bezierCurveTo(x + 125, -h * 0.78, w * 0.27, -h * 0.18, w / 2, 0);
    body.closePath();
  } else if (index === 2)
    body = polygon([
      [-w / 2, 0],
      [-w * 0.33, -h * 0.38],
      [-w * 0.28, -h * 0.77],
      [x - r, -h],
      [x + r, -h + 6],
      [w * 0.05, -h * 0.6],
      [w * 0.23, -h * 0.41],
      [w * 0.39, -h * 0.12],
      [w / 2, 0],
    ]);
  else if (index === 3)
    body = polygon([
      [-w / 2, 0],
      [-w * 0.34, -h * 0.52],
      [x - r, -h],
      [x + r, -h + 5],
      [-8, -h * 0.58],
      [63, -h * 0.92],
      [98, -h * 0.9],
      [w * 0.36, -h * 0.34],
      [w / 2, 0],
    ]);
  else if (index === 4)
    body = polygon([
      [-w / 2, 0],
      [-w * 0.3, -h * 0.55],
      [-104, -h + 9],
      [-r, -h],
      [0, -h + 20],
      [r, -h + 4],
      [113, -h + 19],
      [w * 0.36, -h * 0.36],
      [w / 2, 0],
    ]);
  else if (index === 5)
    body = polygon([
      [-w / 2, 0],
      [-w * 0.37, -h * 0.4],
      [x - r - 24, -h * 0.85],
      [x - r, -h],
      [x + r, -h + 7],
      [w * 0.33, -h * 0.62],
      [w * 0.37, -h * 0.16],
      [w / 2, 0],
    ]);
  else
    body = polygon([
      [-w / 2, 0],
      [-w * 0.25, -h * 0.45],
      [x - r, -h],
      [x + r, -h + 5],
      [w * 0.24, -h * 0.51],
      [w / 2, 0],
    ]);
  const face = polygon([
    [x + r, -h + 5],
    [w * 0.24, -h * 0.51],
    [w / 2, 0],
    [w * 0.02, 0],
    [x + 5, -h + 14],
  ]);
  const rim = polygon([
    [x - r, -h],
    [x - r * 0.45, -h - 3],
    [x + r, -h + 5],
    [x + r * 0.65, -h + 12],
    [x - r * 0.7, -h + 8],
  ]);
  return {
    ...spec,
    body,
    face,
    rim,
    flows: [
      flow(x, h, index),
      ...(index === 2 || index === 4 ? [flow(x, h, index, true)] : []),
    ],
  };
});
