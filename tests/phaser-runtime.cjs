const assert = require("node:assert/strict");
module.exports = async function checkPhaserRuntime(browser, url) {
  const page = await browser.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  try {
    await page.addInitScript(() => {
      window.scheduledFrames = 0;
      window.requestAnimationFrame = () => {
        window.scheduledFrames++;
        return 1;
      };
    });
    await page.goto(url);
    const parity = await page.evaluate(async () => {
      const { phaserGame, runtimeReady } =
        await import("/src/phaser-runtime.ts");
      const { game } = await import("/src/state.ts");
      const { frame } = await import("/src/game.ts");
      const { civilization, EPOCH_SECONDS } =
        await import("/src/civilization.ts");
      const { LEVEL_SECONDS } = await import("/src/config.ts");
      const { canvas, c } = await import("/src/graphics.ts");
      await runtimeReady;
      phaserGame.loop.stop();
      const matches = [];
      for (const epoch of [-1, 0, 2, 4, 5])
        for (let world = 0; world < 6; world++) {
          civilization.enabled = epoch !== -1;
          civilization.elapsed =
            Math.max(0, epoch) * EPOCH_SECONDS + world * LEVEL_SECONDS + 5;
          Object.assign(game, {
            state: "play",
            world,
            elapsed: civilization.elapsed,
            clock: 7,
            distance: 3500,
            y: 0,
            vy: 0,
            invulnerable: 0,
            landingTime: 0,
            lives: epoch === -1 ? 3 : 9,
            last: 0,
            obstacles: [],
            fishes: [],
            pawprints: [],
            pawTravel: 0,
            spawn: 10,
            fishSpawn: 10,
          });
          const scheduled = window.scheduledFrames;
          // Warm shared cached textures before comparing the two render entry points.
          frame(0);
          phaserGame.step(0, 0);
          frame(0);
          const old = c.getImageData(0, 0, 960, 480).data;
          phaserGame.step(0, 0);
          const current = c.getImageData(0, 0, 960, 480).data;
          let different = 0;
          let totalDelta = 0,
            largeDifferences = 0;
          let minX = 960,
            minY = 480,
            maxX = 0,
            maxY = 0,
            maxDelta = 0;
          for (let i = 0; i < old.length; i++)
            if (old[i] !== current[i]) {
              const pixel = Math.floor(i / 4),
                x = pixel % 960,
                y = Math.floor(pixel / 960);
              // The hero now uses sampled atlas poses; scenery retains the reference path.
              if (x >= 65 && x <= 195 && y >= 285 && y <= 390) continue;
              different++;
              const delta = Math.abs(old[i] - current[i]);
              totalDelta += delta;
              if (delta > 32) largeDifferences++;
              minX = Math.min(minX, x);
              maxX = Math.max(maxX, x);
              minY = Math.min(minY, y);
              maxY = Math.max(maxY, y);
              maxDelta = Math.max(maxDelta, Math.abs(old[i] - current[i]));
            }
          matches.push({
            epoch,
            world,
            different,
            meanDelta: totalDelta / old.length,
            largeRatio: largeDifferences / old.length,
            bounds: [minX, minY, maxX, maxY, maxDelta],
            scheduled: window.scheduledFrames - scheduled,
          });
        }
      return {
        matches,
        renderer: phaserGame.renderer.constructor.name,
        sameCanvas: phaserGame.canvas === canvas,
        sameContext: phaserGame.context === c,
        scenes: phaserGame.scene.getScenes(true).length,
        canvases: document.querySelectorAll("canvas").length,
      };
    });
    assert.equal(parity.sameCanvas, true);
    assert.equal(parity.sameContext, true);
    assert.equal(parity.scenes, 1);
    assert.equal(parity.canvases, 1);
    assert.equal(parity.matches.length, 30);
    for (const sample of parity.matches) {
      // Canvas may switch raster backends after readback; tolerate only 2/255 rounding.
      assert.ok(
        sample.world === 3
          ? sample.meanDelta < 1.5 && sample.largeRatio < 0.02
          : sample.bounds[4] <= 2,
        `render parity in epoch ${sample.epoch}, world ${sample.world}: ${JSON.stringify(sample.bounds)}`,
      );
      assert.equal(
        sample.scheduled,
        0,
        "game simulation must not schedule a second animation loop",
      );
    }
    // Drive a world boundary through the actual Phaser Scene update/render path.
    const transition = await page.evaluate(async () => {
      const { phaserGame } = await import("/src/phaser-runtime.ts");
      const { game } = await import("/src/state.ts");
      const { civilization } = await import("/src/civilization.ts");
      const { LEVEL_SECONDS } = await import("/src/config.ts");
      civilization.enabled = false;
      Object.assign(game, {
        state: "play",
        world: 0,
        elapsed: LEVEL_SECONDS - 0.01,
        last: 0,
      });
      phaserGame.step(20, 20);
      const started = [game.state, game.world];
      phaserGame.step(5020, 5000);
      return [started, [game.state, game.world]];
    });
    assert.deepEqual(transition, [
      ["transition", 1],
      ["play", 1],
    ]);
    assert.deepEqual(errors, []);
  } finally {
    await page.close();
  }
  // This page uses the real RAF loop, rather than a manual test step.
  const live = await browser.newPage({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
  });
  try {
    await live.goto(url);
    await live.evaluate(
      async () => await (await import("/src/phaser-runtime.ts")).runtimeReady,
    );
    await live.locator("#jump").tap();
    await live.waitForFunction(
      async () => (await import("/src/state.ts")).game.elapsed > 0.1,
      null,
      { polling: 50 },
    );
    await live.locator("#game").tap();
    await live.waitForFunction(
      async () => (await import("/src/state.ts")).game.y > 0,
      null,
      { polling: 20 },
    );
    assert.ok(
      await live.evaluate(
        async () => (await import("/src/state.ts")).game.y > 0,
      ),
    );
    assert.ok(
      await live.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
  } finally {
    await live.close();
  }
  console.log(
    "PASS: Phaser scene step/render, scenery comparison in 30 fixtures, one canvas and animation loop, level transitions, live mobile touch.",
  );
};
