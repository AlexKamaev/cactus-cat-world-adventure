import { c, line, shade } from "./graphics";
import { G, W } from "./config";
import { wind } from "./wind";
import { drawDetailedRiverTree } from "./detailed-river-tree";

type LeafColor = "green" | "highlight";
interface Crown {
  path: Path2D;
  color: LeafColor;
}
const foliage = [
  "#4f8053",
  "#729456",
  "#39775c",
  "#7c9f65",
  "#518b73",
  "#879854",
];
const scales = [0.56, 0.78, 1];
// Depth comes from scale, palette and parallax; every trunk meets the same bank.
export const RIVER_TREE_GROUND_Y = G - 25;
const dayColors = scales.flatMap((_, layer) =>
  foliage.map((color) => shade(color, "#a4c0ae", (2 - layer) * 0.17)),
);
function ellipsePath(x: number, y: number, rx: number, ry: number) {
  const path = new Path2D();
  path.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  return path;
}
function segment(x: number, y: number, toX: number, toY: number) {
  const path = new Path2D();
  path.moveTo(x, y);
  path.lineTo(toX, toY);
  return path;
}
const trees = Array.from({ length: 72 }, (_, id) => {
  const layer = Math.floor(id / 24),
    index = id % 24,
    seed = index * 47 + layer * 113;
  const variant = seed % 5,
    height = 115 + ((seed * 13) % 72);
  const crown: Crown[] = [];
  const leaf = (
    x: number,
    y: number,
    rx: number,
    ry: number,
    color: LeafColor = "green",
  ) => crown.push({ path: ellipsePath(x, y, rx, ry), color });
  if (variant === 0) {
    leaf(-25, -height + 22, 42, 31);
    leaf(24, -height + 17, 43, 35);
    leaf(0, -height - 9, 43, 36, "highlight");
  } else if (variant === 1) {
    leaf(0, -height + 10, 58, 35);
    leaf(-30, -height + 5, 34, 28, "highlight");
    leaf(17, -height - 12, 36, 29);
  } else if (variant === 2) leaf(0, -height + 10, 51, 33);
  else if (variant === 3) {
    leaf(-14, -height + 22, 26, 40);
    leaf(13, -height - 5, 30, 42, "highlight");
  } else {
    leaf(0, -height + 17, 24, 65);
    leaf(-7, -height - 6, 19, 39, "highlight");
  }
  return {
    seed,
    variant,
    height,
    crown,
    scale: scales[layer],
    color: layer * 6 + (seed % 6),
    branches: [
      segment(0, -height * 0.45, -25, -height * 0.72),
      segment(0, -height * 0.55, 28, -height * 0.8),
    ],
    patches:
      variant === 3
        ? Array.from({ length: 4 }, (_, k) =>
            segment(-3, -18 - k * 21, 3, -19 - k * 21),
          )
        : [],
  };
});
let lastDark = NaN;
let colors: Array<{ green: string; highlight: string }> = [];
let trunks: string[] = [],
  patchColor = "";
function updateColors(dark: number) {
  if (dark === lastDark) return;
  const light = shade("#adc58a", "#4a6860", dark);
  colors = dayColors.map((day) => {
    const green = shade(day, "#263f43", dark);
    return { green, highlight: shade(green, light, 0.3) };
  });
  trunks = [
    shade("#746047", "#3f4545", dark),
    shade("#c2c3a4", "#748384", dark),
  ];
  patchColor = shade("#756d60", "#465558", dark);
  lastDark = dark;
}
export function drawRiverTree(
  x: number,
  index: number,
  layer: number,
  dark: number,
  time: number,
) {
  if (x < -120 || x > W + 120) return;
  updateColors(dark);
  const tree = trees[layer * 24 + index],
    { seed } = tree;
  const lean = Math.sin(time * 0.55 + seed) * 1.2;
  c.save();
  c.translate(x, RIVER_TREE_GROUND_Y);
  c.scale(tree.scale, tree.scale);
  c.transform(1, 0, -wind.current.bend * 0.008, 1, 0, 0);
  drawRiverTreeShape(index, layer, dark, lean);
  c.restore();
}

export function riverTreeInfo(index: number, layer: number) {
  return trees[layer * 24 + index];
}

/** Untransformed source art used by the Phaser texture baker. */
export function drawRiverTreeShape(
  index: number,
  layer: number,
  dark: number,
  lean: number,
) {
  if (drawDetailedRiverTree(c, dark, lean, index, layer)) return;
  updateColors(dark);
  const tree = trees[layer * 24 + index],
    { variant, height } = tree;
  const color = colors[tree.color],
    trunk = trunks[variant === 3 ? 1 : 0];
  line(0, 0, lean, -height + 26, variant === 3 ? 7 : 11, trunk);
  c.strokeStyle = trunk;
  c.lineWidth = 4;
  for (const path of tree.branches) c.stroke(path);
  for (const leaf of tree.crown) {
    c.fillStyle = color[leaf.color];
    c.fill(leaf.path);
  }
  if (variant === 2) {
    c.lineWidth = 7;
    for (let branch = 0; branch < 7; branch++) {
      const bx = -43 + branch * 14;
      c.strokeStyle = branch % 2 ? color.highlight : color.green;
      c.beginPath();
      c.moveTo(bx * 0.7, -height + 1);
      c.quadraticCurveTo(
        bx + lean,
        -height + 30,
        bx + lean * 2,
        -height + 63 + Math.abs(branch - 3) * 3,
      );
      c.stroke();
    }
  } else if (variant === 3) {
    c.strokeStyle = patchColor;
    c.lineWidth = 2;
    for (const path of tree.patches) c.stroke(path);
  }
}
