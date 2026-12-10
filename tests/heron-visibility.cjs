const assert = require("node:assert/strict");
module.exports = async (browser, url) => {
  const page = await browser.newPage();
  try {
    await page.goto(url);
    await page.waitForFunction(
      () => document.querySelector("#game").dataset.renderer,
    );
    const result = await page.evaluate(async () => {
      const moduleUrl = performance
        .getEntriesByType("resource")
        .find(
          (e) => new URL(e.name).pathname === "/src/phaser-runtime.ts",
        ).name;
      const { phaserGame: runtime } = await import(moduleUrl);
      const { game } = await import("/src/state.ts");
      const { sampleRiverLife } = await import("/src/river-life-motion.ts");
      runtime.loop.stop();
      const scene = runtime.scene.getScene("world"),
        failures = [];
      const forestDepth = Math.max(
        ...scene.forest.layers.map((l) => l.outer.depth),
      );
      let badDepth = 0,
        frames = 0;
      for (const distance of [0, 8000, 18000, 22000, 35000]) {
        game.distance = distance;
        scene.cameras.main.setScroll(distance, 0);
        for (let tick = 0; tick <= 2280; tick++) {
          game.clock = tick / 30;
          scene.riverAnimals.sync(true);
          const bird = sampleRiverLife(game.clock, distance).heron;
          const image = scene.riverAnimals.heron;
          if (
            bird.x > 0 &&
            bird.x < 960 &&
            bird.y > 0 &&
            bird.y < 480 &&
            bird.alpha > 0.999 &&
            !image.visible
          )
            if (failures.length < 5)
              failures.push({
                time: game.clock,
                distance,
                x: bird.x,
                y: bird.y,
              });
          if (image.visible && image.depth <= forestDepth) badDepth++;
          frames++;
        }
      }
      return { failures, badDepth, frames };
    });
    assert.deepEqual(
      result.failures,
      [],
      "Heron disappears inside the visible forest: " +
        JSON.stringify(result.failures),
    );
    assert.equal(result.badDepth, 0, "Forest must not cover a visible heron");
    console.log(
      "PASS: heron exits the viewport before hiding, above forest layers, " +
        result.frames +
        " frames",
    );
  } finally {
    await page.close();
  }
};
