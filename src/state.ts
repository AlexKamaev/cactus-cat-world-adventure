import type { GameState } from "./types";
export const game: GameState = {
  skin: "ginger",
  transitionTime: 0,
  previousWorld: 0,
  pawprints: [],
  pawTravel: 0,
  pawSide: 0,
  lives: 3,
  invulnerable: 0,
  fishes: [],
  fishSpawn: 9 + Math.random() * 7,
  state: "menu",
  elapsed: 0,
  clock: 0,
  distance: 0,
  score: 0,
  best: 0,
  speed: 320,
  y: 0,
  vy: 0,
  world: 0,
  obstacles: [],
  spawn: 1,
  last: null,
  landingTime: 0,
};
try {
  game.best = Number(localStorage.getItem("cactusCatBest")) || 0;
} catch {}
