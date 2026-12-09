/** Paired CPU diagnostic, deliberately separate from visual pixel readback tests. */
module.exports = async function measureForest(browser, url) {
  const page = await browser.newPage();
  await page.addInitScript(() => (window.requestAnimationFrame = () => 1));
  try {
    await page.goto(url);
    const result = await page.evaluate(async () => {
      const { phaserGame, runtimeReady } =
        await import("/src/phaser-runtime.ts");
      const { game } = await import("/src/state.ts");
      const { drawScenery } = await import("/src/game.ts");
      const { civilization } = await import("/src/civilization.ts");
      const { PhaserRiverForest } = await import("/src/phaser-river-forest.ts");
      await runtimeReady;
      phaserGame.loop.stop();
      civilization.enabled = false;
      Object.assign(game, {
        state: "play",
        world: 3,
        elapsed: 65,
        clock: 100,
        distance: 35000,
        y: 0,
        vy: 0,
        last: 0,
        landingTime: 0,
        invulnerable: 0,
        lives: 3,
        spawn: 1e6,
        fishSpawn: 1e6,
        obstacles: [],
        fishes: [],
        pawprints: [],
        pawTravel: 0,
      });
      const scene = phaserGame.scene.getScene("world");
      // Profile both paths through the same Scene; no live product debug controls.
      const sky = scene.children
        .getChildren()
        .find((o) => o.type === "CanvasLayer" && o.depth === 0);
      const terrain = scene.children
        .getChildren()
        .find((o) => o.type === "CanvasLayer" && o.depth === 0.05);
      const oldSky = sky.draw,
        oldTerrain = terrain.draw,
        sync = PhaserRiverForest.prototype.sync;
      let legacy = false;
      sky.draw = () => (legacy ? drawScenery() : oldSky());
      terrain.draw = () => {
        if (!legacy) oldTerrain();
      };
      PhaserRiverForest.prototype.sync = function (...args) {
        return sync.call(this, legacy ? false : args[0], ...args.slice(1));
      };
      const timings = [];
      try {
        for (const phase of [5, 9, 14]) {
          game.elapsed = 60 + phase;
          for (let i = 0; i < 12; i++) {
            game.clock = 100 + i * 0.017;
            phaserGame.step(0, 0);
          }
          let canvas = 0,
            textures = 0;
          for (let i = 0; i < 40; i++) {
            game.clock = 101 + i * 0.017;
            const a = () => {
              legacy = true;
              const start = performance.now();
              phaserGame.step(0, 0);
              canvas += performance.now() - start;
            };
            const b = () => {
              legacy = false;
              const start = performance.now();
              phaserGame.step(0, 0);
              textures += performance.now() - start;
            };
            if (i % 2) {
              a();
              b();
            } else {
              b();
              a();
            }
          }
          timings.push({
            phase,
            canvasMs: canvas / 40,
            textureMs: textures / 40,
          });
        }
      } finally {
        sky.draw = oldSky;
        terrain.draw = oldTerrain;
        PhaserRiverForest.prototype.sync = sync;
      }
      return timings;
    });
    console.log(
      "Forest paired CPU timings, ms (same Phaser scene, no readback): " +
        JSON.stringify(result),
    );
    return result;
  } finally {
    await page.close();
  }
};
