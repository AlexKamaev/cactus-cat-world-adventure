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

let startingWorld = 0;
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
  audio.unlock();
  if (game.state === "transition") return;
  if (game.state !== "play") {
    beachLightning.reset(true);
    game.state = "play";
    obstacleSystem.reset();
    city.reset();
    landingEffects.reset();
    game.distance = game.score = game.y = game.vy = 0;
    game.elapsed = startingWorld * 60;
    game.world = game.previousWorld = startingWorld;
    game.transitionTime = game.landingTime = 0;
    game.speed = 320;
    game.obstacles = [];
    game.spawn = 1.5;
    game.lives = MAX_LIVES;
    game.invulnerable = 0;
    game.fishes = [];
    game.fishSpawn = 9 + Math.random() * 7;
    game.pawprints = [];
    game.pawTravel = game.pawSide = 0;
  } else if (game.y === 0) game.vy = JUMP_SPEED;
}

export function update(dt: number) {
  if (game.state !== "play") return;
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
      game.lives = Math.min(MAX_LIVES, game.lives + 1);
      f.caught = true;
    }
  }
  game.fishes = game.fishes.filter((f: Fish) => !f.caught && f.x > -50);
}

export function frame(t: number) {
  const rawDt = game.last === null ? 0 : Math.max(0, (t - game.last) / 1000),
    dt = Math.min(rawDt, 0.025);
  game.last = t;
  game.clock += dt;
  if (game.state === "play") update(dt);
  else if (game.state === "transition") {
    game.transitionTime = Math.min(
      TRANSITION_SECONDS,
      game.transitionTime + rawDt,
    );
    if (game.transitionTime >= TRANSITION_SECONDS) game.state = "play";
  }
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
  cat();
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
  rect(10, 10, 940, 82, "#241c35bb");
  text("СЧЁТ " + game.score, 26, 40);
  text(
    "♥".repeat(game.lives) + "♡".repeat(MAX_LIVES - game.lives),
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
  text("Новый мир: " + Math.ceil(60 - p) + " с", 934, 70, 16, "right");
  if (game.state === "transition") transitionScene();
  else if (game.state !== "play") {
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
        ? "Старт: " + worlds[game.world]
        : "Твой результат: " + game.score,
      480,
      237,
      19,
      "center",
    );
    text("НАЖМИ ПРОБЕЛ ИЛИ ЭКРАН", 480, 281, 17, "center", "#ffcf89");
  }
  beachLightning.draw(
    game.state === "play" && game.world === 5 && lighting.fullNight,
    lighting.nightIndex,
    t,
  );
  requestAnimationFrame(frame);
}
