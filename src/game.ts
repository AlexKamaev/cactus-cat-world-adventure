import { audio } from "./audio";
import { city } from "./city";
import { stepJump, JUMP_SPEED } from "./jump-physics";
import { landingEffects } from "./landing-effects";
import type { Obstacle, Fish } from "./types";
import { game } from "./state";
import { obstacleSystem } from "./obstacles";
import {
  MAX_LIVES,
  W,
  TRANSITION_SECONDS,
  worlds,
  LEVEL_SECONDS,
} from "./config";
import { updatePawprints, heatHaze, drawPawprints, catShadow } from "./effects";
import { collisionSystem } from "./collisions";
import { dayCycle } from "./day-cycle";
import { weather } from "./weather";
import { c } from "./graphics";
import { snowAurora, iceGlints } from "./snow";
import { landscape } from "./scenery";
import { backgroundLife } from "./wildlife";
import { fish, cat } from "./sprites";
import { drawHud, transitionScene } from "./hud";
import { beachLightning } from "./beach-lightning";
import { wind } from "./wind";
import { drawCloudShadows } from "./cloud-shadows";
import {
  civilization,
  NUCLEAR_SECONDS,
  EPOCH_SECONDS,
  chapters,
} from "./civilization";
import { gradeWorld, gradedForeground } from "./story-color";
import { drawCivilization, drawStoryEnding } from "./story-scenery";
import { drawCemetery, drawWarExplosions } from "./story-finale";

let startingWorld = 0;
let startingEpoch = 0;
const startingTime = () =>
  (civilization.enabled ? startingEpoch * EPOCH_SECONDS : 0) +
  startingWorld * LEVEL_SECONDS;
const maxLives = () => (civilization.enabled ? 9 : MAX_LIVES);
export function selectStory(enabled: boolean) {
  if (game.state !== "menu") return;
  civilization.enabled = enabled;
  game.lives = maxLives();
  civilization.reset();
  selectStartingWorld(startingWorld);
}

export function selectStartingEpoch(epoch: number) {
  if (
    game.state !== "menu" ||
    !Number.isInteger(epoch) ||
    epoch < 0 ||
    epoch >= chapters.length
  )
    return;
  startingEpoch = epoch;
  selectStartingWorld(startingWorld);
}

export function returnToMenu() {
  beachLightning.reset(true);
  civilization.reset();
  audio.storyMix(0);
  game.state = "menu";
  game.lives = maxLives();
  game.world = game.previousWorld = startingWorld;
  game.elapsed = startingTime();
  if (civilization.enabled) civilization.elapsed = game.elapsed;
  game.obstacles = [];
  game.fishes = [];
  game.y = game.vy = 0;
  city.reset();
  landingEffects.reset();
}
export function selectStartingWorld(world: number) {
  if (
    game.state !== "menu" ||
    !Number.isInteger(world) ||
    world < 0 ||
    world >= worlds.length
  )
    return;
  startingWorld = world;
  beachLightning.reset(true);
  game.world = game.previousWorld = world;
  game.elapsed = startingTime();
  if (civilization.enabled) civilization.elapsed = game.elapsed;
  city.reset();
}

export function jump() {
  if (game.state === "ending" || game.state === "epilogue") return;
  if (game.state !== "play" && game.state !== "transition") {
    civilization.reset();
    audio.storyMix(civilization.enabled ? civilization.current.pollution : 0);
  }
  audio.unlock();
  if (game.state === "transition") return;
  if (game.state !== "play") {
    beachLightning.reset(true);
    game.state = "play";
    obstacleSystem.reset();
    city.reset();
    landingEffects.reset();
    game.distance = game.score = game.y = game.vy = 0;
    game.world = game.previousWorld = startingWorld;
    game.elapsed = startingTime();
    if (civilization.enabled) civilization.elapsed = game.elapsed;
    audio.storyMix(civilization.enabled ? civilization.current.pollution : 0);
    game.transitionTime = game.landingTime = 0;
    game.speed = 320;
    game.obstacles = [];
    game.spawn = 1.5;
    game.lives = maxLives();
    game.invulnerable = 0;
    game.fishes = [];
    game.fishSpawn = 9 + Math.random() * 7;
    game.pawprints = [];
    game.pawTravel = game.pawSide = 0;
  } else if (game.y === 0) game.vy = JUMP_SPEED;
}

export function update(dt: number) {
  if (game.state !== "play") return;
  if (civilization.enabled && civilization.advance(dt)) {
    beachLightning.reset();
    audio.storyMix(1, true);
    game.state = "ending";
    game.best = Math.max(game.best, game.score);
    try {
      localStorage.setItem("cactusCatBest", String(game.best));
    } catch {}
    return;
  }
  if (civilization.enabled) game.elapsed = civilization.elapsed;
  else game.elapsed += dt;
  let next = Math.floor(game.elapsed / LEVEL_SECONDS) % worlds.length;
  if (next !== game.world) {
    beachLightning.reset();
    game.previousWorld = game.world;
    game.world = next;
    if (!civilization.enabled)
      game.elapsed = Math.floor(game.elapsed / LEVEL_SECONDS) * LEVEL_SECONDS;
    city.reset();
    landingEffects.reset();
    game.landingTime = 0;
    game.state = "transition";
    game.transitionTime = 0;
    game.obstacles = [];
    game.fishes = [];
    game.pawprints = [];
    game.pawTravel = game.pawSide = 0;
    game.spawn = 1.5;
    game.speed = 320;
    game.y = game.vy = 0;
    return;
  }
  game.invulnerable = Math.max(0, game.invulnerable - dt);
  game.speed = Math.min(
    1600,
    320 + (game.elapsed % LEVEL_SECONDS) * (60 / LEVEL_SECONDS) * 22,
  );
  game.distance += game.speed * dt;
  game.score = Math.floor(game.distance / 10);
  wind.sample(game.speed, game.clock, game.distance);
  game.landingTime = Math.max(0, game.landingTime - dt);
  landingEffects.update(dt, game.speed);
  const motion = stepJump(game.y, game.vy, dt);
  game.y = motion.height;
  game.vy = motion.velocity;
  if (motion.landed) {
    game.landingTime = 0.18;
    landingEffects.burst(game.world, motion.impact);
    audio.landing(game.world, motion.impact);
  }
  if (game.world === 2 && civilization.traffic)
    city.update(
      dt,
      game.clock,
      game.distance,
      dayCycle.sample(game.elapsed).dark,
    );
  updatePawprints(dt);
  game.spawn -= dt;
  if (game.spawn <= 0) {
    game.obstacles.push(obstacleSystem.create(obstacleWorld(), W + 40));
    game.spawn = 1.2 + Math.random() * 0.65;
  }
  for (let o of game.obstacles) {
    o.x -= game.speed * dt;
    if (game.invulnerable === 0 && collisionSystem.obstacle(140, game.y, o)) {
      if (!civilization.enabled) game.lives--;
      o.hit = true;
      game.invulnerable = 1.5;
      if (game.lives === 0) {
        game.state = "over";
        game.best = Math.max(game.best, game.score);
        try {
          localStorage.setItem("cactusCatBest", String(game.best));
        } catch (e) {}
        return;
      }
    }
  }
  game.obstacles = game.obstacles.filter((o: Obstacle) => !o.hit && o.x > -70);
  game.fishSpawn -= dt;
  if (game.fishSpawn <= 0) {
    game.fishes.push({ x: W + 40, h: 32 + Math.random() * 150 });
    game.fishSpawn = 9 + Math.random() * 7;
  }
  for (let f of game.fishes) {
    f.x -= game.speed * dt;
    if (collisionSystem.fish(140, game.y, f)) {
      game.lives = Math.min(maxLives(), game.lives + 1);
      f.caught = true;
    }
  }
  game.fishes = game.fishes.filter((f: Fish) => !f.caught && f.x > -50);
}

// Keep natural obstacles in places that have not yet been built by humans.
export function obstacleWorld() {
  if (!civilization.enabled) return game.world;
  const chapter = civilization.current.chapter;
  return (game.world === 2 && chapter < 3) ||
    (game.world === 5 && chapter === 0)
    ? 3
    : game.world;
}

/** Advances simulation only; Phaser owns scheduling and calls this from Scene.update. */
export function advanceFrame(t: number) {
  const rawDt = game.last === null ? 0 : Math.max(0, (t - game.last) / 1000),
    dt = Math.min(rawDt, 0.025);
  game.last = t;
  audio.riverMix(
    game.world === 3 && game.state === "play",
    game.clock,
    dayCycle.sample(game.elapsed).dark,
  );
  if (game.state !== "ending") game.clock += dt;
  if (game.state === "play") update(dt);
  else if (game.state === "transition") {
    game.transitionTime = Math.min(
      TRANSITION_SECONDS,
      game.transitionTime + rawDt,
    );
    if (game.transitionTime >= TRANSITION_SECONDS) game.state = "play";
  } else if (game.state === "ending") {
    civilization.endingTime += Math.min(rawDt, 0.1);
    if (civilization.endingTime >= NUCLEAR_SECONDS) {
      game.state = "epilogue";
      game.speed = 42;
      game.y = game.vy = game.invulnerable = game.landingTime = 0;
      game.obstacles = [];
      game.fishes = [];
      landingEffects.reset();
    }
  }
  if (game.state === "epilogue") {
    game.distance += 42 * dt;
    return;
  }
  if (civilization.enabled && game.state !== "ending")
    audio.storyMix(civilization.current.pollution);
}

/** Existing cached Canvas renderers are retained during the staged engine migration. */
export function drawScenery() {
  drawSky();
  drawTerrain();
}

export function drawSky() {
  if (game.state === "epilogue") {
    drawCemetery(game.distance);
    return;
  }
  wind.sample(game.speed, game.clock, game.distance);
  const lighting = dayCycle.sample(game.elapsed),
    dark = lighting.dark;
  dayCycle.draw(c, lighting, game.clock);
  snowAurora(dark);
}

export function drawTerrain(
  riverTrees = true,
  weatherParticles = true,
  reflections?: () => void,
) {
  if (game.state === "epilogue") return;
  const lighting = dayCycle.sample(game.elapsed),
    dark = lighting.dark;
  const weatherState = weather.supports(game.world)
    ? weather.sample(game.speed, game.clock, game.distance)
    : null;
  landscape(dark, weatherState, riverTrees, reflections);
  drawTerrainDetails(weatherParticles);
}

/** Shared actors/story layer, separate from the native river surface. */
function drawTerrainDetails(weatherParticles = true) {
  if (game.state === "epilogue") return;
  const dark = dayCycle.sample(game.elapsed).dark;
  const p = game.elapsed % LEVEL_SECONDS;
  const weatherState = weather.supports(game.world)
    ? weather.sample(game.speed, game.clock, game.distance)
    : null;
  drawCloudShadows(dark, game.clock, game.distance);
  if (game.world === 2 && civilization.traffic) city.haze(dark, p, false);
  heatHaze(dark);
  backgroundLife.draw({
    world: game.world,
    dark,
    time: game.clock,
    distance: game.distance,
  });
  drawCivilizationLayer();
  drawPawprints(dark);
  iceGlints(dark);
  weather.draw(c, game.world, false, weatherState, dark, weatherParticles);
}

export function drawCivilizationLayer() {
  if (civilization.enabled && game.state !== "epilogue")
    drawCivilization(
      game.distance,
      game.clock,
      game.world,
      dayCycle.sample(game.elapsed).dark,
    );
}

export function drawCatShadow() {
  if (game.state !== "epilogue") catShadow(dayCycle.sample(game.elapsed).dark);
}

export function drawWorldGrade() {
  if (game.state === "epilogue") return;
  drawFishLayer();
  if (civilization.enabled) gradeWorld(civilization.current.saturation);
  drawExplosionLayer();
}
export function drawFishLayer() {
  if (game.state !== "epilogue") game.fishes.forEach(fish);
}
export function drawExplosionLayer() {
  if (civilization.enabled && civilization.current.war)
    drawWarExplosions(game.clock);
}

export function drawBackground() {
  drawScenery();
  if (game.state === "epilogue") return;
  const lighting = dayCycle.sample(game.elapsed);
  game.obstacles.forEach((o: Obstacle) =>
    obstacleSystem.draw(obstacleWorld(), o, lighting, true),
  );
  drawCatShadow();
  game.obstacles.forEach((o: Obstacle) =>
    obstacleSystem.draw(obstacleWorld(), o, lighting),
  );
  drawWorldGrade();
}

export function drawForeground(
  t: number,
  gpu = false,
  weatherParticles = true,
  landing = true,
) {
  if (game.state === "epilogue") return;
  const lighting = dayCycle.sample(game.elapsed),
    p = game.elapsed % LEVEL_SECONDS,
    dark = lighting.dark;
  const weatherState = weather.supports(game.world)
    ? weather.sample(game.speed, game.clock, game.distance)
    : null;
  const storyActive = civilization.enabled;
  const drawForeground = () => {
    if (landing) landingEffects.draw(dark);
    backgroundLife.drawForeground(
      {
        phase: p,
        world: game.world,
        dark,
        time: game.clock,
        distance: game.distance,
      },
      civilization.traffic,
    );
    weather.draw(c, game.world, true, weatherState, dark, weatherParticles);
    if (game.world === 2 && civilization.traffic) city.haze(dark, p, true);
  };
  if (storyActive && !gpu)
    gradedForeground(civilization.current.saturation, drawForeground);
  else drawForeground();
  c.save();
  if (storyActive && !gpu)
    c.filter = `saturate(${civilization.current.saturation})`;
  drawHud(maxLives());
  if (game.state === "transition") transitionScene();
  c.restore();
  beachLightning.draw(
    !storyActive &&
      game.state === "play" &&
      game.world === 5 &&
      lighting.fullNight,
    lighting.nightIndex,
    t,
  );
  if (game.state === "ending") drawStoryEnding(civilization.endingTime);
}

/** Reference Canvas path retained for deterministic browser checks. */
export function drawFrame(t: number) {
  drawBackground();
  cat();
  drawForeground(t);
}
/** Deterministic single step, also used by the repository's browser checks. */
export function frame(t: number) {
  advanceFrame(t);
  drawFrame(t);
}
