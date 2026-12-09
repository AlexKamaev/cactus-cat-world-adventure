import { W, H, G } from "./config";
import { mod } from "./graphics";
import type { WeatherFrame } from "./types";

const rings = Array.from({ length: 35 }, () => ({
  x: 0,
  y: 0,
  radius: 0,
  alpha: 0,
}));
const frame = { amplitude: 0, phase: 0, count: 0, rings };

/** Canvas and GPU consume the same water motion, including rain-driven rings. */
export function sampleRiverWater(
  time: number,
  travel: number,
  weather: WeatherFrame | null,
) {
  const boost = weather?.boost ?? 0,
    gust = weather?.gust ?? 0.5;
  frame.amplitude = 1.2 + boost * 1.2;
  frame.phase = mod((travel * 0.45 - time * 23) / 65, Math.PI * 2);
  frame.count = Math.ceil((weather?.count ?? 150) / 16);
  for (let i = 0; i < frame.count; i++) {
    const age = mod(time * (1.5 + gust * 0.25) + i * 0.618, 1);
    Object.assign(rings[i], {
      x: mod(i * 137.51 - travel * 0.45, W),
      y: G + 12 + ((i * 31.73) % (H - G - 22)),
      radius: 2 + age * (10 + boost * 7),
      alpha: (1 - age) * 0.4,
    });
  }
  return frame;
}
