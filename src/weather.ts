import type { Paint, WeatherFrame, WeatherPoint } from "./types";
import { W, H, worldDefinitions, type WeatherKind } from "./config";
import { shade, createLinearGradientCache } from "./graphics";
import { fogSprite } from "./fog-sprite";
import { wind } from "./wind";

export const weather = createWeatherSystem(W, H);
const wrapRain = (value: number, span: number) =>
  ((value % span) + span) % span;

/** Same projection for the Canvas reference and native particle renderer. */
export function rainPosition(
  point: WeatherPoint,
  target: { x: number; y: number },
) {
  target.y = wrapRain(((W - point.x) * H) / (W + 160), H);
  target.x = wrapRain((point.y * W) / H - target.y * 0.22, W);
  return target;
}

function createWeatherSystem(width: number, height: number) {
  const hazeGradients: Record<
    number,
    ReturnType<typeof createLinearGradientCache>
  > = {};
  const seeds = Array.from({ length: 560 }, () => ({
    x: Math.random() * (width + 160),
    y: Math.random() * height,
    depth: 0.3 + Math.random() * 0.7,
    length: 5 + Math.random() * 18,
  }));
  const points = seeds.map((seed, index) => ({
    x: 0,
    y: 0,
    depth: seed.depth,
    length: 0,
    radius: 0.7 + seed.depth,
    flakeRadius: 0.8 + (index % 5) * 0.32,
    index,
  }));
  const clouds = Array.from({ length: 10 }, () => ({ x: 0, y: 0, opacity: 0 }));
  const wrap = (a: number, b: number) => ((a % b) + b) % b;
  type Style = {
    shape: string;
    cloudShape: string;
    particle: string[];
    haze: string[][];
    veil: string[];
    cloud: string[];
  };
  type Colors = {
    dark: number;
    particle: string;
    haze: string[];
    veil: string;
    cloud: string;
  };
  const styles: Record<WeatherKind, Style> = {
    sand: {
      shape: "sand",
      cloudShape: "cloud",
      particle: ["#bd834b", "#c59c70"],
      haze: [
        ["#e6b57222", "#b1865322"],
        ["#edc28766", "#bd8e5a44"],
        ["#dca96744", "#8e664333"],
      ],
      veil: ["#dbb685", "#826a7d"],
      cloud: ["#ffe0a866", "#bd915b44"],
    },
    snow: {
      shape: "snow",
      cloudShape: "ribbon",
      particle: ["#f4fbff", "#f4fbff"],
      haze: [
        ["#d9eaff00", "#d9eaff00"],
        ["#eaf7ff66", "#acbfd766"],
        ["#d9eaff00", "#d9eaff00"],
      ],
      veil: ["#d8e9f2", "#8499b6"],
      cloud: ["#edf8ff70", "#bfd2ea66"],
    },
    rain: {
      shape: "rain",
      cloudShape: "cloud",
      particle: ["#c3e5f2", "#a4bfdc"],
      haze: [
        ["#91b5c31c", "#455e891c"],
        ["#bedde633", "#7c9bb333"],
        ["#8dbecb22", "#506b9622"],
      ],
      veil: ["#8eafbd", "#586e8e"],
      cloud: ["#bfd9e433", "#92adc433"],
    },
    ash: {
      shape: "ash",
      cloudShape: "cloud",
      particle: ["#aaa0ac", "#d5b3a3"],
      haze: [
        ["#8467770c", "#3f334b18"],
        ["#8e677929", "#5d3d5733"],
        ["#9a6c5f1c", "#633e5722"],
      ],
      veil: ["#887181", "#5e455d"],
      cloud: ["#a08b9633", "#8b6c7b33"],
    },
    fog: {
      shape: "fog",
      cloudShape: "cloud",
      particle: ["#dce8eb", "#b4c2d6"],
      haze: [
        ["#dce8eb00", "#b4c2d600"],
        ["#dce8eb00", "#b4c2d600"],
        ["#dce8eb00", "#b4c2d600"],
      ],
      veil: ["#dce8eb", "#b4c2d6"],
      cloud: ["#dce8eb", "#b4c2d6"],
    },
  };
  function styleFor(world: number) {
    const kind = worldDefinitions[world]?.weather;
    return kind ? styles[kind] : undefined;
  }
  let lastSpeed = NaN,
    lastTime = NaN,
    lastDistance = NaN;
  const state = { boost: 0, windTime: 0, gust: 0, count: 0, points, clouds };
  const rain = { x: 0, y: 0 };
  const colorCache: Record<number, Colors | undefined> = {};
  function colorsFor(kind: number, dark: number) {
    const cached = colorCache[kind];
    if (cached?.dark === dark) return cached;
    const style = styleFor(kind)!;
    return (colorCache[kind] = {
      dark,
      particle: shade(style.particle[0], style.particle[1], dark),
      haze: style.haze.map((colors: string[]) =>
        shade(colors[0], colors[1], dark),
      ),
      veil: shade(style.veil[0], style.veil[1], dark),
      cloud: shade(style.cloud[0], style.cloud[1], dark),
    });
  }
  function sample(runSpeed: number, time: number, travel: number) {
    if (runSpeed === lastSpeed && time === lastTime && travel === lastDistance)
      return state;
    const { boost, gust, windTime } = wind.sample(runSpeed, time, travel);
    const count = Math.round(150 + 410 * boost);
    for (let i = 0; i < count; i++) {
      const seed = seeds[i],
        point = points[i];
      point.x =
        wrap(seed.x - windTime * (150 + seed.depth * 350), width + 160) - 80;
      point.y = wrap(
        seed.y + time * (12 + seed.depth * 15) + Math.sin(time * 1.2 + i) * 7,
        height,
      );
      point.length =
        seed.length *
        (0.6 + Math.min(gust, 1.3)) *
        seed.depth *
        (1 + 1.1 * boost);
    }
    for (let i = 0; i < clouds.length; i++) {
      clouds[i].x = wrap(i * 271 - windTime * (35 + i * 9), width + 600) - 300;
      clouds[i].y = 200 + (i % 3) * 75 + Math.sin(time * 0.5 + i) * 25;
      clouds[i].opacity =
        i < 5 ? 1 : Math.max(0, Math.min(1, boost * 5 - (i - 5)));
    }
    lastSpeed = runSpeed;
    lastTime = time;
    lastDistance = travel;
    // A frame view reuses its point buffers; both draw layers consume this same view.
    state.boost = boost;
    state.windTime = windTime;
    state.gust = gust;
    state.count = count;
    return state;
  }
  function stroke(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    toX: number,
    toY: number,
    width: number,
    color: Paint,
  ) {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(toX, toY);
    ctx.stroke();
  }
  function dot(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    r: number,
    color: Paint,
  ) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  function drawAsh(
    ctx: CanvasRenderingContext2D,
    foreground: boolean,
    state: WeatherFrame,
    tint: string,
  ) {
    const groups = Array.from({ length: 3 }, () => ({
      lines: new Path2D(),
      heads: new Path2D(),
      count: 0,
    }));
    for (let i = 0; i < state.count; i++) {
      const point = state.points[i];
      if (point.depth > 0.72 !== foreground) continue;
      const radius = Math.max(point.radius, point.flakeRadius) + 1;
      if (point.x + point.length + radius < 0 || point.x - radius > width)
        continue;
      const spark = i % 13 === 0,
        group = groups[spark ? (i % 2 ? 1 : 2) : 0];
      group.count++;
      group.lines.moveTo(point.x, point.y);
      group.lines.lineTo(
        point.x + point.length * (spark ? 0.65 : 0.55),
        point.y - (spark ? 3 : 2) * point.depth,
      );
      if (spark) {
        group.heads.moveTo(point.x, point.y - point.radius * 2);
        group.heads.lineTo(point.x + point.radius, point.y);
        group.heads.lineTo(point.x, point.y + point.radius * 2);
        group.heads.lineTo(point.x - point.radius, point.y);
        group.heads.closePath();
      } else {
        const r = point.radius * 0.65;
        group.heads.moveTo(point.x + r, point.y);
        group.heads.arc(point.x, point.y, r, 0, Math.PI * 2);
      }
    }
    ctx.lineWidth = 0.7;
    ctx.lineCap = "round";
    const paints = [tint, "#ffb35e", "#ff7651"];
    groups.forEach((group, i) => {
      if (!group.count) return;
      ctx.globalAlpha = i
        ? Math.min(0.85, 0.42 * state.gust)
        : Math.min(
            foreground ? 0.48 : 0.75,
            (foreground ? 0.24 : 0.35) * state.gust,
          );
      ctx.strokeStyle = ctx.fillStyle = paints[i];
      ctx.stroke(group.lines);
      ctx.fill(group.heads);
    });
  }
  function draw(
    ctx: CanvasRenderingContext2D,
    kind: number,
    foreground: boolean,
    weatherState: WeatherFrame | null,
    dark: number,
    particles = true,
  ) {
    const style = styleFor(kind);
    if (!style || !weatherState) return;
    const { boost, gust, count, points, clouds } = weatherState,
      colors = colorsFor(kind, dark),
      tint = colors.particle;
    ctx.save();
    if (style.shape === "fog") {
      for (let i = 0; i < clouds.length; i++) {
        const cloud = clouds[i];
        if (
          (i % 3 === 0) !== foreground ||
          cloud.opacity === 0 ||
          cloud.x + 320 < 0 ||
          cloud.x - 320 > width
        )
          continue;
        ctx.globalAlpha =
          (foreground ? 0.045 : 0.095) *
          (0.7 + 0.3 * boost) *
          Math.min(1.1, gust) *
          cloud.opacity *
          (1 - dark * 0.35);
        ctx.drawImage(fogSprite, cloud.x - 320, cloud.y - 85, 640, 170);
      }
      ctx.restore();
      return;
    }
    if (!foreground) {
      const gradient = (hazeGradients[kind] ??= createLinearGradientCache(
        0,
        0,
        0,
        height,
        [0, 0.7, 1],
      ));
      const haze = gradient(ctx, colors.haze);
      ctx.globalAlpha = Math.min(1, gust);
      ctx.fillStyle = haze;
      ctx.fillRect(0, 0, width, height);
      ctx.globalAlpha = 0.32 * boost;
      ctx.fillStyle = colors.veil;
      ctx.fillRect(0, 0, width, height);
      for (const cloud of clouds) {
        if (cloud.opacity === 0) continue;
        if (cloud.x + 230 < -1 || cloud.x - 230 > width + 1) continue;
        ctx.globalAlpha = Math.min(1, gust) * cloud.opacity;
        if (style.cloudShape === "cloud") {
          const gradient = ctx.createRadialGradient(
            cloud.x,
            cloud.y,
            10,
            cloud.x,
            cloud.y,
            230,
          );
          gradient.addColorStop(0, colors.cloud);
          gradient.addColorStop(1, "#e5bb8000");
          ctx.fillStyle = gradient;
          ctx.fillRect(cloud.x - 230, cloud.y - 230, 460, 460);
        } else {
          ctx.fillStyle = colors.cloud;
          ctx.beginPath();
          ctx.ellipse(
            cloud.x,
            cloud.y,
            230,
            10 + boost * 20,
            0,
            0,
            Math.PI * 2,
          );
          ctx.fill();
        }
      }
    }
    if (!particles) {
      ctx.restore();
      return;
    }
    if (style.shape === "ash") {
      drawAsh(ctx, foreground, weatherState, tint);
      ctx.restore();
      return;
    }
    for (let i = 0; i < count; i++) {
      const point = points[i];
      if (point.depth > 0.72 !== foreground) continue;
      if (style.shape !== "rain") {
        const radius = Math.max(point.radius, point.flakeRadius) + 1;
        if (point.x + point.length + radius < 0 || point.x - radius > width)
          continue;
      }
      ctx.globalAlpha = Math.min(
        foreground ? 0.48 : 0.75,
        (foreground ? 0.24 : 0.35) * gust,
      );
      if (style.shape === "sand") {
        stroke(
          ctx,
          point.x,
          point.y,
          point.x + point.length,
          point.y - 2 * point.depth,
          point.depth * 1.4,
          tint,
        );
        if (i % 3 === 0) {
          ctx.globalAlpha = Math.min(0.8, 0.45 * gust);
          dot(ctx, point.x, point.y, point.radius, tint);
        }
      } else if (style.shape === "rain") {
        // Project the shared wind motion downward: the same particles, gusts,
        // density and speed progression drive all three weather styles.
        const { x, y } = rainPosition(point, rain);
        stroke(
          ctx,
          x,
          y,
          x + point.length * 0.22,
          y - point.length,
          0.7 + point.depth * 0.65,
          tint,
        );
      } else {
        stroke(
          ctx,
          point.x,
          point.y,
          point.x + point.length,
          point.y - 2 * point.depth,
          0.7,
          tint,
        );
        dot(
          ctx,
          point.x,
          point.y,
          point.flakeRadius * (foreground ? 1 : 0.7),
          tint,
        );
      }
    }
    ctx.restore();
  }
  return {
    sample,
    draw,
    rainTint: (dark: number) =>
      shade(styles.rain.particle[0], styles.rain.particle[1], dark),
    rainColors: (dark: number) => colorsFor(3, dark),
    supports: (kind: number) => styleFor(kind) !== undefined,
  };
}
