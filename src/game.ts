import { audio } from "./audio";
import { city } from "./city";
import { stepJump, JUMP_SPEED } from "./jump-physics";
import { landingEffects } from "./landing-effects";
import type { Obstacle, Fish } from "./types";
import { game } from "./state";
import { obstacleSystem } from "./obstacles";
import { MAX_LIVES, W, TRANSITION_SECONDS, worlds } from "./config";
import { updatePawprints, heatHaze, drawPawprints, catShadow } from "./effects";
import { collisionSystem } from "./collisions";
import { dayCycle } from "./day-cycle";
import { weather } from "./weather";
import { c, rect } from "./graphics";
import { snowAurora, iceGlints } from "./snow";
import { landscape } from "./scenery";
import { backgroundLife } from "./wildlife";
import { fish, cat } from "./sprites";
import { text, transitionScene } from "./hud";
import { beachLightning } from "./beach-lightning";
import { wind } from "./wind";
import { drawCloudShadows } from "./cloud-shadows";
import { civilization } from "./civilization";
import { gradeWorld, gradedForeground } from "./story-color";
import {
  drawCivilization,
  drawStoryCaption,
  drawStoryEnding,
} from "./story-scenery";

let startingWorld = 0;
const maxLives = () => (civilization.enabled ? 9 : MAX_LIVES);
export function selectStory(enabled: boolean) {
  if (game.state !== "menu") return;
  civilization.enabled = enabled;
  game.lives = maxLives();
  civilization.reset();
  if (enabled) selectStartingWorld(0);
}

export function returnToMenu() {
  beachLightning.reset(true);
  civilization.reset();
  audio.storyMix(0);
  game.state = "menu";
  game.lives = maxLives();
  game.world = game.previousWorld = civilization.enabled ? 0 : startingWorld;
  game.elapsed = game.world * 60;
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
  game.elapsed = world * 60;
  city.reset();
}

export function jump() {
  if (game.state === "ending" && civilization.endingTime < 8) return;
  if (game.state !== "play" && game.state !== "transition") {
    civilization.reset();
    audio.storyMix(0);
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
    game.world = game.previousWorld = civilization.enabled ? 0 : startingWorld;
    game.elapsed = game.world * 60;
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
  game.elapsed += dt;
  let next = Math.floor(game.elapsed / 60) % worlds.length;
  if (next !== game.world) {
    beachLightning.reset();
    game.previousWorld = game.world;
    game.world = next;
    game.elapsed = Math.floor(game.elapsed / 60) * 60;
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
  game.speed = Math.min(1600, 320 + (game.elapsed % 60) * 22);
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
  if (game.world === 2)
    city.update(
      dt,
      game.clock,
      game.distance,
      dayCycle.sample(game.elapsed).dark,
    );
  updatePawprints(dt);
  game.spawn -= dt;
  if (game.spawn <= 0) {
    game.obstacles.push(obstacleSystem.create(game.world, W + 40));
    game.spawn = 1.2 + Math.random() * 0.65;
  }
  for (let o of game.obstacles) {
    o.x -= game.speed * dt;
    if (game.invulnerable === 0 && collisionSystem.obstacle(140, game.y, o)) {
      game.lives--;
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

export function frame(t: number) {
  const rawDt = game.last === null ? 0 : Math.max(0, (t - game.last) / 1000),
    dt = Math.min(rawDt, 0.025);
  game.last = t;
  if (game.state !== "ending") game.clock += dt;
  if (game.state === "play") update(dt);
  else if (game.state === "transition") {
    game.transitionTime = Math.min(
      TRANSITION_SECONDS,
      game.transitionTime + rawDt,
    );
    if (game.transitionTime >= TRANSITION_SECONDS) game.state = "play";
  } else if (game.state === "ending")
    civilization.endingTime += Math.min(rawDt, 0.1);
  if (civilization.enabled && game.state !== "ending")
    audio.storyMix(civilization.current.pollution);
  wind.sample(game.speed, game.clock, game.distance);
  const lighting = dayCycle.sample(game.elapsed),
    p = lighting.phase,
    dark = lighting.dark;
  const weatherState = weather.supports(game.world)
    ? weather.sample(game.speed, game.clock, game.distance)
    : null;
  dayCycle.draw(c, lighting, game.clock);
  snowAurora(dark);
  landscape(dark, weatherState);
  drawCloudShadows(dark, game.clock, game.distance);
  if (game.world === 2) city.haze(dark, p, false);
  heatHaze(dark);
  backgroundLife.draw({
    world: game.world,
    dark,
    time: game.clock,
    distance: game.distance,
  });
  if (civilization.enabled)
    drawCivilization(game.distance, game.clock, game.world, dark);
  drawPawprints(dark);
  iceGlints(dark);
  weather.draw(c, game.world, false, weatherState, dark);
  game.obstacles.forEach((o: Obstacle) =>
    obstacleSystem.draw(game.world, o, lighting, true),
  );
  catShadow(dark);
  game.obstacles.forEach((o: Obstacle) =>
    obstacleSystem.draw(game.world, o, lighting),
  );
  game.fishes.forEach(fish);
  const storyActive = civilization.enabled;
  if (storyActive) gradeWorld(civilization.current.saturation);
  cat();
  const drawForeground = () => {
    landingEffects.draw(dark);
    backgroundLife.drawForeground({
      phase: p,
      world: game.world,
      dark,
      time: game.clock,
      distance: game.distance,
    });
    weather.draw(c, game.world, true, weatherState, dark);
    if (game.world === 2) city.haze(dark, p, true);
  };
  if (storyActive)
    gradedForeground(civilization.current.saturation, drawForeground);
  else drawForeground();
  c.save();
  if (storyActive) c.filter = `saturate(${civilization.current.saturation})`;
  rect(10, 10, 940, 82, "#241c35bb");
  text("СЧЁТ " + game.score, 26, 40);
  text(
    "♥".repeat(game.lives) + "♡".repeat(maxLives() - game.lives),
    28,
    120,
    30,
    "left",
    "#ff839a",
  );
  text("СКОРОСТЬ ×" + (game.speed / 320).toFixed(1), 26, 70, 17);
  text(
    "ДЕНЬ " + (Math.floor(game.elapsed / 60) + 1) + " • " + worlds[game.world],
    480,
    40,
    20,
    "center",
  );
  text(lighting.label, 480, 70, 17, "center");
  text("РЕКОРД " + Math.max(game.best, game.score), 934, 40, 20, "right");
  text(
    (storyActive ? "Следующая эпоха: " : "Новый мир: ") +
      Math.ceil(60 - p) +
      " с",
    934,
    70,
    16,
    "right",
  );
  if (storyActive) drawStoryCaption();
  if (game.state === "transition") transitionScene();
  else if (game.state !== "play" && game.state !== "ending") {
    rect(210, 135, 540, 185, "#39233dee");
    text(
      game.state === "menu" ? "ПРИКЛЮЧЕНИЯ КОТА" : "ИГРА ОКОНЧЕНА",
      480,
      190,
      32,
      "center",
      "#ffcf89",
    );
    text(
      game.state === "menu"
        ? storyActive
          ? "ИСТОРИЯ ЦИВИЛИЗАЦИИ · 6 ЭПОХ"
          : "Старт: " + worlds[game.world]
        : "Твой результат: " + game.score,
      480,
      237,
      19,
      "center",
    );
    text("НАЖМИ ПРОБЕЛ ИЛИ ЭКРАН", 480, 281, 17, "center", "#ffcf89");
  }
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
  requestAnimationFrame(frame);
}
