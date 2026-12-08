import { worlds, LEVEL_SECONDS } from "./config";

export const WORLD_SECONDS = LEVEL_SECONDS;
export const EPOCH_SECONDS = worlds.length * WORLD_SECONDS;
export const STORY_DURATION = 6 * EPOCH_SECONDS;
export const NUCLEAR_SECONDS = 8;
export const chapters = [
  "nature",
  "settlement",
  "renaissance",
  "decline",
  "petroleum",
  "end",
] as const;
const smooth = (from: number, to: number, value: number) => {
  const t = Math.max(0, Math.min(1, (value - from) / (to - from)));
  return t * t * (3 - 2 * t);
};
export function sampleCivilization(seconds: number) {
  const chapter = Math.min(5, Math.max(0, Math.floor(seconds / EPOCH_SECONDS)));
  const progress = (seconds % EPOCH_SECONDS) / EPOCH_SECONDS;
  return {
    chapter,
    epoch: chapters[chapter],
    progress,
    saturation:
      chapter < 3
        ? 1.18
        : chapter >= 5
          ? 0
          : 1.18 * (1 - smooth(3 * EPOCH_SECONDS, 5 * EPOCH_SECONDS, seconds)),
    settlement: chapter >= 1 ? 1 : 0,
    industry: chapter >= 4 ? 1 : chapter === 3 ? 0.2 + progress * 0.4 : 0,
    oil: chapter >= 4 ? 1 : 0,
    military: chapter === 5 ? 1 : 0,
    war: chapter === 5 ? 1 : 0,
    pollution:
      chapter < 3
        ? 0
        : chapter === 3
          ? 0.08 + progress * 0.22
          : chapter === 4
            ? 0.4 + progress * 0.5
            : 1,
    cabins: chapter === 1 || chapter === 2,
    ancientRuins: chapter >= 2,
    modernHomes: chapter >= 3,
    skyscrapers: chapter >= 4,
    traffic: chapter >= 4,
    aircraft: chapter >= 4,
    satellites: chapter >= 4,
    ships: chapter >= 1,
    motorShips: chapter >= 4,
    lighthouse: chapter >= 2,
    pyramids:
      chapter === 0
        ? "absent"
        : chapter === 1
          ? "construction"
          : chapter === 2
            ? "intact"
            : chapter === 3
              ? "crumbling"
              : "ruins",
  };
}
export const civilization = {
  enabled: false,
  elapsed: 0,
  endingTime: 0,
  reset() {
    this.elapsed = 0;
    this.endingTime = 0;
  },
  advance(dt: number) {
    this.elapsed = Math.min(STORY_DURATION, this.elapsed + dt);
    return this.elapsed >= STORY_DURATION;
  },
  get current() {
    return sampleCivilization(this.elapsed);
  },
  get traffic() {
    return !this.enabled || this.current.traffic;
  },
};
