const { chromium } = require("playwright");
const { spawn } = require("node:child_process");
const path = require("node:path");
const assert = require("node:assert/strict");
const fixture = require("./fixtures/legacy-collisions.json");
const root = path.resolve(__dirname, "..");
const url = "http://127.0.0.1:5181";
const server = spawn(
  process.execPath,
  [
    path.join(root, "node_modules/vite/bin/vite.js"),
    "--host",
    "127.0.0.1",
    "--port",
    "5181",
    "--strictPort",
    "--bypass-lock",
  ],
  { cwd: root, windowsHide: true, stdio: ["ignore", "pipe", "pipe"] },
);
let serverOutput = "";
server.stdout.on("data", (chunk) => {
  serverOutput += chunk;
});
server.stderr.on("data", (chunk) => {
  serverOutput += chunk;
});

(async () => {
  let browser;
  try {
    let ready = false;
    for (let i = 0; i < 100; i++) {
      if (server.exitCode !== null)
        throw new Error(`Vite failed to start: ${serverOutput}`);
      try {
        if ((await fetch(url)).ok) {
          ready = true;
          break;
        }
      } catch {}
      await new Promise((r) => setTimeout(r, 100));
    }
    if (!ready) throw new Error(`Vite startup timeout: ${serverOutput}`);
    browser = await chromium.launch({ channel: "chrome", headless: true });
    const page = await browser.newPage({
      viewport: { width: 1100, height: 800 },
    });
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.addInitScript(() => {
      window.requestAnimationFrame = (callback) => {
        window.nextFrame = callback;
        return 1;
      };
      const NativeAudio = window.Audio;
      window.Audio = function (src) {
        const track = new NativeAudio(src);
        window.musicUnderTest = track;
        return track;
      };
    });
    await page.goto(url);
    await page.evaluate(async () => {
      const [
        { game },
        engine,
        { city },
        { collisionSystem },
        { stepJump },
        { landingEffects },
        { weather },
      ] = await Promise.all([
        import("/src/state.ts"),
        import("/src/game.ts"),
        import("/src/city.ts"),
        import("/src/collisions.ts"),
        import("/src/jump-physics.ts"),
        import("/src/landing-effects.ts"),
        import("/src/weather.ts"),
      ]);
      window.api = {
        game,
        ...engine,
        city,
        collisionSystem,
        stepJump,
        landingEffects,
        weather,
      };
      window.nextFrame(0);
    });
    await page.locator("#jump").click();
    await page.waitForFunction(
      () => window.musicUnderTest.currentTime > 0,
      null,
      { timeout: 10000, polling: 100 },
    );
    assert.ok(
      await page.evaluate(
        () => window.musicUnderTest.loop && window.musicUnderTest.volume <= 0.2,
      ),
    );
    await page.locator("#sound").click();
    assert.equal(await page.evaluate(() => window.musicUnderTest.paused), true);
    await page.keyboard.press("Space");
    assert.equal(await page.evaluate(() => window.api.game.vy), 760);

    const physics = await page.evaluate(() => {
      return [0.005, 1 / 60, 0.025].map((dt) => {
        let h = 0,
          v = 760,
          time = 0,
          peak = 0,
          ascent = 0,
          landing = false;
        while (time < 2) {
          const motion = window.api.stepJump(h, v, dt);
          h = motion.height;
          v = motion.velocity;
          time += dt;
          peak = Math.max(peak, h);
          if (v > 0) ascent = time;
          if (motion.landed) {
            landing = true;
            break;
          }
        }
        return { time, peak, ascent, landing };
      });
    });
    for (const result of physics) {
      assert.ok(result.landing && result.peak > 190 && result.peak < 194);
      assert.ok(result.time > 0.9 && result.time < 0.96);
      assert.ok(result.ascent > result.time - result.ascent);
    }

    const collision = await page.evaluate(() => {
      const { collisionSystem } = window.api,
        obstacle = [],
        fish = [];
      for (const world of [0, 1, 2, 3])
        for (let variant = 0; variant < 5; variant++)
          for (const h of [36, 55, 75, 100, 120]) {
            const w = h < 60 ? 18 : 28,
              boundary = 32 + w;
            for (const offset of [
              -boundary - 1,
              -boundary + 0.1,
              0,
              boundary - 0.1,
              boundary + 1,
            ])
              for (const height of [0, h - 0.1, h + 0.1])
                obstacle.push(
                  collisionSystem.obstacle(140, height, {
                    x: 140 + offset,
                    h,
                    w,
                    variant,
                  }),
                );
          }
      for (const world of [0, 1, 2, 3])
        for (const height of [0, 60, 150])
          for (const offset of [-44.01, -44, -43.99, 0, 43.99, 44, 44.01])
            for (const h of [
              height - 10.01,
              height - 10,
              height - 9.99,
              height + 84.99,
              height + 85,
              height + 85.01,
            ])
              fish.push(
                collisionSystem.fish(140, height, { x: 140 + offset, h }),
              );
      return { obstacle, fish };
    });
    assert.deepEqual(collision.obstacle, fixture.obstacle);
    assert.deepEqual(collision.fish, fixture.fish);

    const landing = await page.evaluate(() => {
      const { game, update, landingEffects } = window.api;
      Object.assign(game, {
        state: "play",
        world: 0,
        elapsed: 0,
        y: 40,
        vy: -500,
        spawn: 1e6,
        fishSpawn: 1e6,
        obstacles: [],
        fishes: [],
      });
      while (game.y > 0) update(0.01);
      const result = {
        squash: game.landingTime,
        particles: landingEffects.count,
      };
      for (let i = 0; i < 80; i++) update(0.01);
      return { ...result, expired: landingEffects.count };
    });
    assert.ok(landing.squash > 0 && landing.particles > 0);
    assert.equal(landing.expired, 0);

    const city = await page.evaluate(() => {
      const { city, game, frame, update } = window.api;
      city.reset();
      const opacity = [0, 10, 20, 25].map((p) => city.opacity(p));
      const nightOpacity = city.opacity(14);
      city.update(0.3, 0, 0);
      const smoke = city.activePuffs;
      Object.assign(game, {
        state: "play",
        world: 2,
        elapsed: 46,
        y: 0,
        vy: 0,
        spawn: 1e6,
        fishSpawn: 1e6,
        obstacles: [],
        fishes: [],
        last: null,
      });
      frame(0);
      const backgroundOnly =
        game.obstacles.length === 0 && game.fishes.length === 0;
      game.elapsed = 59.99;
      update(0.02);
      return {
        opacity,
        nightOpacity,
        smoke,
        backgroundOnly,
        world: game.world,
        reset: city.opacity(0),
      };
    });
    assert.equal(city.opacity[0], 0);
    assert.ok(Math.abs(city.opacity.at(-1) - 0.97 * 0.3) < 0.0001);
    assert.ok(city.opacity.every((n, i, a) => i === 0 || n >= a[i - 1]));
    assert.ok(
      Math.abs(city.nightOpacity / city.opacity.at(-1) - 0.7) < 0.001,
      "Smog thins by 30% at night",
    );
    assert.ok(city.smoke > 0 && city.backgroundOnly);
    assert.equal(city.world, 3);
    assert.equal(city.reset, 0);

    for (const [seconds, world] of [
      [20, 1],
      [40, 2],
      [60, 3],
      [80, 4],
      [100, 5],
      [120, 0],
    ]) {
      await page.evaluate((seconds) => {
        const { game, update } = window.api;
        Object.assign(game, {
          state: "play",
          world: Math.floor(seconds / 20) - 1,
          elapsed: seconds - 0.01,
          lives: 2,
          obstacles: [],
          fishes: [],
          last: 0,
        });
        update(0.02);
      }, seconds);
      assert.deepEqual(
        await page.evaluate(() => [
          window.api.game.state,
          window.api.game.world,
          window.api.game.lives,
        ]),
        ["transition", world, 2],
      );
      await page.keyboard.press("Space");
      await page.evaluate(() => window.api.frame(4999));
      assert.equal(
        await page.evaluate(() => window.api.game.state),
        "transition",
      );
      await page.evaluate(() => window.api.frame(5000));
      assert.equal(await page.evaluate(() => window.api.game.state), "play");
    }
    await page.setViewportSize({ width: 390, height: 844 });
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    const mobile = await browser.newPage({
      viewport: { width: 390, height: 844 },
      hasTouch: true,
      isMobile: true,
    });
    await mobile.addInitScript(() => {
      window.requestAnimationFrame = () => 1;
    });
    await mobile.goto(url);
    await mobile.locator("#jump").tap();
    await mobile.locator("canvas").tap();
    assert.equal(
      await mobile.evaluate(
        async () => (await import("/src/state.ts")).game.vy,
      ),
      760,
    );
    await require("./visual-regressions.cjs")(page);
    await require("./level-menu.cjs")(browser, url);
    await require("./menu-sprite-preload.cjs")(browser, url);
    await require("./river.cjs")(page);
    await require("./river-rendering.cjs")(page);
    await require("./rendering-budgets.cjs")(page);
    await require("./volcano.cjs")(page);
    await require("./civilization.cjs")(browser, url);
    await require("./music-decay.cjs")(browser, url);
    await require("./phaser-runtime.cjs")(browser, url);
    await require("./phaser-cat.cjs")(browser, url);
    await require("./phaser-obstacles.cjs")(browser, url);
    await require("./phaser-river-forest.cjs")(browser, url);
    await require("./forest-performance.cjs")(browser, url);
    await require("./phaser-rain.cjs")(browser, url);
    await require("./phaser-river-life.cjs")(browser, url);
    await require("./river-animation.cjs")(browser, url);
    await require("./heron-visibility.cjs")(browser, url);
    await require("./river-crocodile-spacing.cjs")(browser, url);
    await require("./river-layer-order.cjs")(browser, url);
    await require("./river-native-rendering.cjs")(browser, url);
    await require("./river-occlusion.cjs")(browser, url);
    await require("./river-forest-cache.cjs")(browser, url);
    await require("./phaser-river-gameplay.cjs")(browser, url);
    await require("./phaser-river-surface.cjs")(browser, url);
    await require("./webgl.cjs")(browser, url);
    assert.deepEqual(errors, []);
    console.log(
      "PASS: music playback/mute, keyboard/touch, jump, five coats, 2004 legacy collision cases, six worlds and transitions, shared weather, decorative wildlife, volcanic obstacles, rendering caches, mobile layout, no browser errors.",
    );
  } finally {
    await browser?.close();
    server.kill();
  }
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
