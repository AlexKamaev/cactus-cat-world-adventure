import type { CatSkinId } from "./cat-skins";

export interface Obstacle {
  x: number;
  h: number;
  w: number;
  variant?: number;
  type?: string;
  hit?: boolean;
}
export interface Fish {
  x: number;
  h: number;
  caught?: boolean;
}
export interface Pawprint {
  x: number;
  y: number;
  age: number;
}
export interface GameState {
  skin: CatSkinId;
  transitionTime: number;
  previousWorld: number;
  pawprints: Pawprint[];
  pawTravel: number;
  pawSide: number;
  lives: number;
  invulnerable: number;
  fishes: Fish[];
  fishSpawn: number;
  state: "menu" | "play" | "transition" | "over" | "ending" | "epilogue";
  elapsed: number;
  clock: number;
  distance: number;
  score: number;
  best: number;
  speed: number;
  y: number;
  vy: number;
  world: number;
  obstacles: Obstacle[];
  spawn: number;
  last: number | null;
  landingTime: number;
}
export interface CelestialBody {
  x: number;
  y: number;
  opacity: number;
}
export interface LightingState {
  phase: number;
  dark: number;
  nightIndex: number;
  label: string;
  top: string;
  bottom: string;
  sun: CelestialBody;
  moon: CelestialBody;
  fullNight: boolean;
  heat: number;
  aurora: number;
}
export interface Collider {
  x: number;
  halfWidth: number;
  minY: number;
  maxY: number;
}
export interface ActorFrame {
  phase?: number;
  world: number;
  dark: number;
  time: number;
  distance: number;
}
export type Paint = string | CanvasGradient | CanvasPattern;
export interface WeatherPoint {
  x: number;
  y: number;
  depth: number;
  length: number;
  radius: number;
  flakeRadius: number;
  index: number;
}
export interface WeatherFrame {
  boost: number;
  windTime: number;
  gust: number;
  count: number;
  points: WeatherPoint[];
  clouds: Array<{ x: number; y: number; opacity: number }>;
}
