import type { Obstacle, LightingState } from "./types";
import { G, W, worldDefinitions } from "./config";
import { volcanicObstacle } from "./volcano-obstacles";
import { beachObstacle, createBeachObstacle } from "./beach-obstacles";
import { line, ellipse, c, shade, tri, rect } from "./graphics";
import { dayCycle } from "./day-cycle";
import { riverVolume } from "./river-art-style";

export const obstacleSystem = (() => {
  let nextVariant = 0;
  function cactus(o: Obstacle, shadow = false) {
    const { x, h, w } = o,
      variant = (o.variant || 0) % 5,
      outline = 1.8;
    const segments = [],
      pads = [];
    const stem = (offset: number, height: number, width: number) =>
      segments.push([
        x + offset * w,
        G - (width * w) / 2,
        x + offset * w,
        G - height * h + (width * w) / 2,
        width * w,
      ]);
    const arm = (side: number, bottom: number, top: number, width = 0.46) => {
      segments.push([
        x,
        G - bottom * h,
        x + side * 0.78 * w,
        G - bottom * h,
        width * w,
      ]);
      segments.push([
        x + side * 0.78 * w,
        G - bottom * h,
        x + side * 0.78 * w,
        G - top * h + (width * w) / 2,
        width * w,
      ]);
    };
    if (variant === 0) {
      stem(0, 1, 0.88);
      arm(-1, 0.46, 0.79);
      arm(1, 0.29, 0.63);
    } else if (variant === 1) {
      stem(0, 1, 0.62);
      stem(-0.65, 0.68, 0.4);
      stem(0.65, 0.84, 0.4);
    } else if (variant === 2) {
      stem(-0.08, 1, 0.76);
      arm(-1, 0.29, 0.55, 0.42);
      arm(1, 0.46, 0.86, 0.48);
      segments.push([
        x - 0.07 * w,
        G - 0.62 * h,
        x + 0.3 * w,
        G - 0.7 * h,
        0.35 * w,
      ]);
    } else if (variant === 3) {
      stem(0, 1, 0.72);
      arm(-1, 0.26, 0.7, 0.5);
      arm(1, 0.33, 0.72, 0.5);
      segments.push([
        x - 0.25 * w,
        G - 0.52 * h,
        x - 0.25 * w,
        G - 0.88 * h,
        0.35 * w,
      ]);
    } else {
      // Oval pads create a prickly-pear silhouette within the same visual envelope.
      pads.push([x, G - h * 0.49, w * 0.46, h * 0.49]);
      pads.push([x - w * 0.66, G - h * 0.57, w * 0.34, h * 0.18]);
      pads.push([x + w * 0.66, G - h * 0.38, w * 0.34, h * 0.18]);
    }
    const strokes: Array<[string, number]> = shadow
      ? [["#39303c", outline]]
      : [
          ["#174b30", outline],
          ["#347d55", 0],
        ];
    for (const [color, extra] of strokes) {
      for (const [a, b, d, e, width] of segments)
        line(a, b, d, e, width + extra, color);
      for (const [px, py, rx, ry] of pads)
        ellipse(px, py, rx + extra / 2, ry + extra / 2, color);
    }
    if (shadow) return;
    // Subtle ribs emphasize the round stems without thickening the contour.
    c.save();
    c.globalAlpha = 0.32;
    if (variant === 4) {
      line(x, G - h * 0.86, x, G - h * 0.12, 0.8, "#8bbb7d");
      line(
        x - w * 0.66,
        G - h * 0.66,
        x - w * 0.66,
        G - h * 0.48,
        0.7,
        "#8bbb7d",
      );
    } else {
      const offset = variant === 2 ? -0.08 : 0;
      line(
        x + (offset - 0.13) * w,
        G - h + w * 0.45,
        x + (offset - 0.13) * w,
        G - w * 0.6,
        0.7,
        "#8bbb7d",
      );
    }
    c.restore();
  }

  function snowyStump(o: Obstacle, dark: number, shadow = false) {
    const { x, h, w } = o,
      variant = (o.variant || 0) % 5;
    const bark = shadow
      ? "#344b6b"
      : shade(
          ["#84604c", "#916b50", "#7e6255", "#966e56", "#7b5d51"][variant],
          "#4e4b60",
          dark,
        );
    const groove = shade("#5e4b45", "#353d52", dark),
      snow = shadow ? bark : shade("#f8fdff", "#bfd1e8", dark);
    c.fillStyle = bark;
    c.beginPath();
    c.moveTo(x - w / 2, G);
    c.lineTo(x - w / 2 + (variant % 2 ? 2 : 0), G - h + 5);
    c.lineTo(x - w * 0.17, G - h + (variant === 2 ? 6 : 2));
    c.lineTo(x + w * 0.13, G - h + 2);
    c.lineTo(x + w / 2 - (variant === 3 ? 2 : 0), G - h + 6);
    c.lineTo(x + w / 2, G);
    c.closePath();
    c.fill();
    if (variant === 1) {
      tri(x - w / 2, G, x - w / 2 - 3, G - 2, x - w * 0.16, G - 14, bark);
    }
    if (variant === 3) {
      line(x + w * 0.3, G - h * 0.5, x + w * 0.5 + 2, G - h * 0.63, 4, bark);
    }
    if (!shadow)
      for (let i = 0; i < 3; i++) {
        const bx = x - w * 0.3 + i * w * 0.3;
        line(bx, G - h + 15, bx + (i % 2 ? 2 : -1), G - 4, 1, groove);
      }
    if (!shadow && (variant === 2 || variant === 4)) {
      c.strokeStyle = groove;
      c.lineWidth = 1;
      c.beginPath();
      c.ellipse(x + w * 0.1, G - h * 0.48, w * 0.15, 4, 0, 0, Math.PI * 2);
      c.stroke();
    }
    const left = x - w / 2 - 4,
      right = x + w / 2 + 4,
      top = G - h;
    c.fillStyle = snow;
    c.beginPath();
    c.moveTo(left, top + 5);
    c.bezierCurveTo(
      left + 2,
      top,
      left + w * 0.2,
      top,
      left + w * 0.43,
      top + 1,
    );
    c.bezierCurveTo(x + 2, top + 3, right - 3, top - 1, right, top + 5);
    c.lineTo(right, top + 9);
    c.quadraticCurveTo(x + w * 0.2, top + 12 - (variant % 2) * 2, x, top + 9);
    c.quadraticCurveTo(left + 4, top + 11, left, top + 8);
    c.closePath();
    c.fill();
  }

  function barrier(o: Obstacle, light: LightingState, shadow = false) {
    const { x, h, w } = o;
    rect(x - w / 2, G - h, w, h, shadow ? "#39303c" : "#df7a36");
    if (!shadow)
      for (let k = 10; k < h; k += 19) rect(x - w / 2, G - k, w, 8, "#fff1c9");
  }
  function riverWood(o: Obstacle, light: LightingState, shadow = false) {
    const { x, h, w } = o;
    const variant = o.variant ?? 0,
      stump = variant % 2 === 1;
    const bark = shadow
      ? "#39303c"
      : riverVolume(
          variant % 3 ? "#796448" : "#8c7050",
          "#4b4b50",
          light.dark,
          G - h,
          G,
        );
    const edge = shadow ? "#39303c" : shade("#534b36", "#343d42", light.dark);
    if (stump) {
      c.fillStyle = bark;
      c.beginPath();
      c.moveTo(x - w * 0.6, G);
      c.lineTo(x - w * 0.49, G - h + 5);
      c.lineTo(x - w * 0.13, G - h);
      c.lineTo(x + w * 0.53, G - h + 3);
      c.lineTo(x + w * 0.64, G);
      c.closePath();
      c.fill();
      ellipse(
        x,
        G - h + 4,
        w * 0.52,
        4,
        shadow ? "#39303c" : shade("#bea57a", "#817d78", light.dark),
      );
      if (!shadow) {
        ellipse(x, G - h + 4, w * 0.28, 1.5, edge);
        for (const side of [-1, 1])
          line(
            x + side * w * 0.32,
            G - h * 0.7,
            x + side * w * 0.38,
            G - 5,
            2,
            edge,
          );
      }
    } else {
      line(x - w * 0.3, G - 3, x + w * 0.1, G - h * 0.65, w * 0.57, bark);
      line(x + w * 0.1, G - h * 0.65, x - w * 0.26, G - h + 3, w * 0.38, bark);
      line(x, G - h * 0.4, x + w * 0.55, G - h * 0.76, w * 0.26, bark);
      line(
        x - w * 0.12,
        G - h * 0.3,
        x - w * 0.56,
        G - h * 0.55,
        w * 0.25,
        bark,
      );
      if (!shadow)
        line(x - w * 0.23, G - 8, x - w * 0.01, G - h * 0.63, 1.5, edge);
    }
    // Roots and moss share the obstacle silhouette and the existing shadow pass.
    line(x - w * 0.55, G - 2, x + w * 0.58, G - 2, 4, bark);
    if (!shadow) {
      const moss = shade("#719249", "#4a6a51", light.dark);
      const grain = shade("#baa17a", "#7d827c", light.dark);
      if (stump) {
        for (let groove = 0; groove < 7; groove++) {
          const px = x - w * 0.4 + groove * w * 0.13;
          c.strokeStyle = groove % 2 ? edge : grain;
          c.lineWidth = groove % 2 ? 1.2 : 0.65;
          c.beginPath();
          c.moveTo(px, G - h + 10);
          c.bezierCurveTo(
            px - 2,
            G - h * 0.65,
            px + 2,
            G - h * 0.3,
            px - 1,
            G - 4,
          );
          c.stroke();
        }
        for (let ring = 0; ring < 4; ring++) {
          c.strokeStyle = edge;
          c.lineWidth = 0.6;
          c.beginPath();
          c.ellipse(
            x + 1,
            G - h + 4,
            w * (0.1 + ring * 0.1),
            0.8 + ring * 0.55,
            0.05,
            0,
            Math.PI * 2,
          );
          c.stroke();
        }
        c.strokeStyle = edge;
        c.lineWidth = 0.8;
        c.beginPath();
        c.ellipse(x + w * 0.12, G - h * 0.5, w * 0.11, 3.5, 0, 0, Math.PI * 2);
        c.stroke();
        ellipse(x - w * 0.15, G - h + 3, w * 0.43, 3, moss);
        line(x + w * 0.25, G - h + 3, x + w * 0.31, G - h * 0.76, 3, moss);
      } else {
        for (let groove = 0; groove < 4; groove++) {
          const offset = (groove - 1.5) * w * 0.07;
          line(
            x - w * 0.3 + offset,
            G - 7,
            x + w * 0.09 + offset,
            G - h * 0.63,
            0.65,
            groove % 2 ? edge : grain,
          );
          line(
            x + w * 0.09 + offset,
            G - h * 0.63,
            x - w * 0.26 + offset,
            G - h + 5,
            0.65,
            groove % 2 ? grain : edge,
          );
        }
        ellipse(x - w * 0.26, G - h + 3, w * 0.15, 2, grain);
        ellipse(x - w * 0.26, G - h + 3, w * 0.07, 0.85, edge);
        line(
          x + w * 0.03,
          G - h * 0.44,
          x + w * 0.48,
          G - h * 0.75,
          0.7,
          grain,
        );
        line(x - w * 0.2, G - h * 0.15, x + w * 0.02, G - h * 0.44, 3, moss);
        ellipse(x - w * 0.28, G - 3, w * 0.3, 3, moss);
      }
      for (let tuft = 0; tuft < 7; tuft++) {
        const px = x - w * 0.43 + tuft * w * 0.09,
          y = stump ? G - h + 2 + (tuft % 2) : G - 3;
        ellipse(
          px,
          y,
          2.2,
          1.1,
          shade(tuft % 2 ? "#a0b667" : "#536f40", "#536e55", light.dark),
        );
        line(px, y, px + 0.5, y - 1.7, 0.45, grain);
      }
    }
  }
  const kinds = [
    {
      type: "cactus",
      render: (o: Obstacle, light: LightingState, shadow: boolean) =>
        cactus(o, shadow),
    },
    {
      type: "stump",
      render: (o: Obstacle, light: LightingState, shadow: boolean) =>
        snowyStump(o, light.dark, shadow),
    },
    { type: "barrier", render: barrier },
    { type: "riverWood", render: riverWood },
    { type: "volcanic", render: volcanicObstacle },
    { type: "beachCargo", render: beachObstacle },
  ];
  const types = Object.fromEntries(kinds.map((kind) => [kind.type, kind]));
  function create(world: number, x: number) {
    const variant = nextVariant++ % 5;
    if (worldDefinitions[world].obstacle === "beachCargo")
      return createBeachObstacle(x, variant);
    const h = [36, 55, 75, 100, 120][Math.floor(Math.random() * 5)];
    return {
      type: worldDefinitions[world].obstacle,
      x,
      h,
      w: h < 60 ? 18 : 28,
      variant,
    };
  }
  function hitbox(o: Obstacle) {
    return { x: o.x, halfWidth: o.w, minY: 0, maxY: o.h };
  }
  function draw(
    world: number,
    o: Obstacle,
    lighting: LightingState,
    shadow = false,
  ) {
    const fallback = worldDefinitions[world]?.obstacle;
    const kind =
      (o.type ? types[o.type] : undefined) ||
      (fallback ? types[fallback] : undefined);
    if (!kind) return;
    if (shadow) {
      if (o.x < -70 || o.x > W + 70) return;
      const { dx, opacity } = dayCycle.shadowAt(lighting, o.x, o.h),
        slope = dx / o.h;
      c.save();
      c.globalAlpha = opacity * 0.85;
      c.transform(1, 0, -slope, -0.15, slope * G, G + 2 + 0.15 * G);
      kind.render(o, lighting, true);
      c.restore();
    } else kind.render(o, lighting, false);
  }
  // Sprite baking uses the same source shapes, without the projected shadow pass.
  function drawShape(
    world: number,
    o: Obstacle,
    lighting: LightingState,
    shadow = false,
  ) {
    const type = appearance(world, o);
    if (type) types[type].render(o, lighting, shadow);
  }
  function appearance(world: number, o: Obstacle) {
    return o.type && types[o.type] ? o.type : worldDefinitions[world]?.obstacle;
  }
  return {
    create,
    hitbox,
    draw,
    drawShape,
    appearance,
    reset() {
      nextVariant = 0;
    },
  };
})();
