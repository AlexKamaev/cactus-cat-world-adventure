import type { LightingState, Paint, CelestialBody } from "./types";
import { W, G, H, DAY_NIGHT_SECONDS } from "./config";
import { mod, createLinearGradientCache } from "./graphics";
const skyGradient = createLinearGradientCache(0, 0, 0, G, [0, 1]);

export const STAR_GLINT_COUNT = 3;

const stars = Array.from({ length: 75 }, (_, i) => ({
  x: 8 + Math.random() * (W - 16),
  y: 8 + Math.random() * 282,
  r: 1 + Math.random() * 0.8,
  phase: i * 2.39996,
  rate: 1.6 + (i % 7) * 0.24,
}));

export const dayCycle = (() => {
  const timing = {
    duration: DAY_NIGHT_SECONDS * 2,
    sunsetStart: DAY_NIGHT_SECONDS * 0.7,
    sunsetPeak: DAY_NIGHT_SECONDS * 0.8,
    nightStart: DAY_NIGHT_SECONDS,
    dawnStart: DAY_NIGHT_SECONDS * 1.8,
    dawnPeak: DAY_NIGHT_SECONDS * 1.9,
    sunReset: DAY_NIGHT_SECONDS * 1.5,
    moonStart: DAY_NIGHT_SECONDS * 0.9,
  };
  const palette = {
    day: ["83ccef", "fff0c2"],
    sunset: ["94558c", "ffad65"],
    night: ["10152f", "40365d"],
    dawn: ["765e99", "ffbc85"],
  };
  const keyframes: Array<[number, keyof typeof palette]> = [
    [0, "day"],
    [timing.sunsetStart, "day"],
    [timing.sunsetPeak, "sunset"],
    [timing.nightStart, "night"],
    [timing.dawnStart, "night"],
    [timing.dawnPeak, "dawn"],
    [timing.duration, "day"],
  ];
  const glintStars = stars.filter((star) => star.y > 14 && star.y < 110);
  let cachedTime = NaN,
    meteorNight = -1;
  let cachedState: LightingState | null = null;
  let meteorPlan: {
    start: number;
    duration: number;
    x: number;
    y: number;
  } | null = null;
  const smooth = (x: number) => {
    x = Math.max(0, Math.min(1, x));
    return x * x * (3 - 2 * x);
  };
  const color = (a: string, b: string, t: number) =>
    "rgb(" +
    a
      .match(/../g)!
      .map((v, i) =>
        Math.round(
          parseInt(v, 16) * (1 - t) +
            parseInt(b.slice(i * 2, i * 2 + 2), 16) * t,
        ),
      )
      .join(",") +
    ")";
  function sample(seconds: number) {
    if (seconds === cachedTime && cachedState) return cachedState;
    const phase = mod(seconds, timing.duration);
    const dark =
      phase < timing.dawnStart
        ? smooth(
            (phase - timing.sunsetPeak) /
              (timing.nightStart - timing.sunsetPeak),
          )
        : 1 -
          smooth(
            (phase - timing.dawnStart) / (timing.duration - timing.dawnStart),
          );
    let i = 0;
    while (i < keyframes.length - 2 && phase >= keyframes[i + 1][0]) i++;
    const [start, from] = keyframes[i],
      [end, to] = keyframes[i + 1],
      blend = smooth((phase - start) / (end - start));
    const sunArc =
      phase < timing.sunReset ? Math.min(phase / timing.nightStart, 1) : 0;
    const moonArc = Math.max(
      0,
      (phase - timing.moonStart) / (timing.duration - timing.moonStart),
    );
    const auroraStart = timing.nightStart - 2;
    cachedTime = seconds;
    cachedState = {
      phase,
      dark,
      nightIndex: Math.floor(seconds / timing.duration),
      label:
        phase >= timing.dawnStart
          ? "🌅 Рассвет"
          : phase >= timing.nightStart
            ? "🌙 Ночь"
            : phase >= timing.sunsetStart
              ? "🌇 Закат"
              : "☀️ День",
      top: color(palette[from][0], palette[to][0], blend),
      bottom: color(palette[from][1], palette[to][1], blend),
      sun: {
        x: 100 + sunArc * 760,
        y: 325 - Math.sin(sunArc * Math.PI) * 215,
        opacity: 1 - dark,
      },
      moon: {
        x: 100 + moonArc * 760,
        y: 325 - Math.sin(moonArc * Math.PI) * 215,
        opacity: dark,
      },
      fullNight: phase >= timing.nightStart && phase < timing.dawnStart,
      heat:
        Math.max(
          0,
          Math.sin(
            (Math.PI * Math.min(phase, timing.sunsetPeak)) / timing.sunsetPeak,
          ),
        ) *
        (1 - dark),
      aurora:
        phase < auroraStart || phase > timing.dawnStart
          ? 0
          : Math.sin(
              ((phase - auroraStart) / (timing.dawnStart - auroraStart)) *
                Math.PI,
            ) * dark,
    };
    return cachedState;
  }
  function shadowAt(state: LightingState, x: number, height: number) {
    const sunWeight = 0.22 * state.sun.opacity,
      moonWeight = 0.055 * state.moon.opacity,
      opacity = sunWeight + moonWeight;
    const sunSlope = (x - state.sun.x) / Math.max(55, G - state.sun.y),
      moonSlope = (x - state.moon.x) / Math.max(55, G - state.moon.y);
    const slope = (sunSlope * sunWeight + moonSlope * moonWeight) / opacity;
    return { dx: Math.max(-2.4, Math.min(2.4, slope)) * height * 0.6, opacity };
  }
  function circleAt(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    r: number,
    fill: Paint,
  ) {
    ctx.fillStyle = fill;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  function glintAt(visibility: number, now: number, slot = 0) {
    const age = now - slot * 0.37;
    const event = Math.floor(age / 1.25),
      progress = mod(age, 1.25) / 1.15;
    if (visibility < 0.1 || event < 0 || progress >= 1 || !glintStars.length)
      return null;
    const star = glintStars[(event * 7 + 5 + slot * 5) % glintStars.length],
      pulse = Math.sin(progress * Math.PI) ** 1.2;
    const ray = 9 + star.r * 2 + pulse * 4,
      core = star.r * 0.85;
    return { star, pulse, ray, core };
  }
  function glint(
    ctx: CanvasRenderingContext2D,
    visibility: number,
    now: number,
  ) {
    for (let slot = 0; slot < STAR_GLINT_COUNT; slot++) {
      const event = glintAt(visibility, now, slot);
      if (!event) continue;
      const { star, pulse, ray, core } = event;
      ctx.save();
      ctx.translate(star.x, star.y);
      ctx.globalAlpha = visibility * pulse;
      ctx.fillStyle = "#fff9e6";
      ctx.shadowColor = "#dceaff";
      ctx.shadowBlur = 7;
      ctx.beginPath();
      ctx.moveTo(0, -ray);
      ctx.lineTo(core, -core);
      ctx.lineTo(ray * 0.85, 0);
      ctx.lineTo(core, core);
      ctx.lineTo(0, ray);
      ctx.lineTo(-core, core);
      ctx.lineTo(-ray * 0.85, 0);
      ctx.lineTo(-core, -core);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }
  function meteorAt(state: LightingState, now: number) {
    if (!state.fullNight) {
      meteorNight = -1;
      meteorPlan = null;
      return null;
    }
    if (meteorNight !== state.nightIndex) {
      meteorNight = state.nightIndex;
      meteorPlan =
        Math.random() < 0.55
          ? {
              start:
                now +
                0.6 +
                Math.random() *
                  Math.max(0, timing.dawnStart - timing.nightStart - 1.8),
              duration: 0.9 + Math.random() * 0.3,
              x: 80 + Math.random() * 420,
              y: 105 + Math.random() * 30,
            }
          : null;
    }
    if (!meteorPlan) return null;
    const progress = (now - meteorPlan.start) / meteorPlan.duration;
    if (progress <= 0 || progress >= 1) return null;
    const x = meteorPlan.x + progress * 310,
      y = meteorPlan.y + progress * 110;
    return { x, y, opacity: Math.sin(progress * Math.PI) * 0.85 };
  }
  function meteor(
    ctx: CanvasRenderingContext2D,
    state: LightingState,
    now: number,
  ) {
    const body = meteorAt(state, now);
    if (!body) return;
    const { x, y } = body;
    ctx.save();
    ctx.globalAlpha = body.opacity;
    const trail = ctx.createLinearGradient(x - 85, y - 30, x, y);
    trail.addColorStop(0, "#c6ddff00");
    trail.addColorStop(0.65, "#d7eaff88");
    trail.addColorStop(1, "#fff6dc");
    ctx.shadowColor = "#d7eaff";
    ctx.shadowBlur = 7;
    ctx.strokeStyle = trail;
    ctx.lineWidth = 2;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(x - 85, y - 30);
    ctx.lineTo(x, y);
    ctx.stroke();
    circleAt(ctx, x, y, 1.8, "#fff6dc");
    ctx.restore();
  }
  const craters = [
    [-10, -8, 6],
    [8, -13, 4],
    [11, 7, 6.5],
    [-7, 12, 3.8],
    [-17, 6, 2.8],
    [1, 0, 2.4],
  ];
  const haloSprite = document.createElement("canvas");
  haloSprite.width = haloSprite.height = 268;
  const haloContext = haloSprite.getContext("2d")!;
  haloContext.scale(2, 2);
  const haloGradient = haloContext.createRadialGradient(67, 67, 30, 67, 67, 65);
  haloGradient.addColorStop(0, "#ffdb8830");
  haloGradient.addColorStop(0.5, "#ffe5ad16");
  haloGradient.addColorStop(1, "#ffe5ad00");
  haloContext.fillStyle = haloGradient;
  haloContext.fillRect(0, 0, 134, 134);
  const moonSprite = document.createElement("canvas");
  moonSprite.width = moonSprite.height = 120;
  const moonContext = moonSprite.getContext("2d")!;
  moonContext.scale(2, 2);
  paintMoon(moonContext, { x: 30, y: 30, opacity: 1 });
  function drawSun(ctx: CanvasRenderingContext2D, body: CelestialBody) {
    ctx.drawImage(haloSprite, body.x - 67, body.y - 67, 134, 134);
    circleAt(ctx, body.x, body.y, 38, "#ffdb88");
  }
  function paintMoon(ctx: CanvasRenderingContext2D, body: CelestialBody) {
    circleAt(ctx, body.x, body.y, 28, "#fff4cf");
    if (body.opacity === 0) return;
    ctx.save();
    ctx.beginPath();
    ctx.arc(body.x, body.y, 28, 0, Math.PI * 2);
    ctx.clip();
    for (const [x, y, r] of craters) {
      ctx.globalAlpha = body.opacity * 0.27;
      circleAt(ctx, body.x + x, body.y + y, r, "#bdb496");
      ctx.globalAlpha = body.opacity * 0.24;
      ctx.strokeStyle = "#fffce0";
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.arc(
        body.x + x + 0.5,
        body.y + y + 0.5,
        r,
        0.1 * Math.PI,
        0.8 * Math.PI,
      );
      ctx.stroke();
    }
    ctx.restore();
  }
  function drawMoon(ctx: CanvasRenderingContext2D, body: CelestialBody) {
    ctx.drawImage(moonSprite, body.x - 30, body.y - 30, 60, 60);
  }
  function draw(
    ctx: CanvasRenderingContext2D,
    state: LightingState,
    now: number,
  ) {
    ctx.save();
    const gradient = skyGradient(ctx, [state.top, state.bottom]);
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, W, H);
    ctx.save();
    if (state.dark > 0)
      for (const star of stars) {
        ctx.globalAlpha =
          state.dark * (0.85 + 0.15 * Math.sin(now * star.rate + star.phase));
        circleAt(ctx, star.x, star.y, star.r, "#fff5dc");
      }
    ctx.restore();
    glint(ctx, state.dark, now);
    meteor(ctx, state, now);
    if (state.sun.opacity > 0) {
      ctx.globalAlpha = state.sun.opacity;
      drawSun(ctx, state.sun);
    }
    if (state.moon.opacity > 0) {
      ctx.globalAlpha = state.moon.opacity;
      drawMoon(ctx, state.moon);
    }
    ctx.restore();
  }
  return {
    sample,
    draw,
    stars,
    glintAt,
    meteorAt,
    drawSun,
    drawMoon,
    shadowAt,
    nightDuration: timing.dawnStart - timing.nightStart,
  };
})();
