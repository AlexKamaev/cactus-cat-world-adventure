const assert = require("node:assert/strict");

module.exports = async function checkRiverLayerOrder(browser, url) {
  for (const renderer of ["default", "canvas"]) {
    const page = await browser.newPage();
    const errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    try {
      await page.goto(
        url + (renderer === "canvas" ? "/?renderer=canvas" : "/"),
      );
      await page.waitForFunction(
        () => document.querySelector("#game").dataset.renderer,
      );
      const result = await page.evaluate(async () => {
        const runtimeUrl = performance
          .getEntriesByType("resource")
          .find(
            (entry) =>
              new URL(entry.name).pathname === "/src/phaser-runtime.ts",
          ).name;
        const { phaserGame } = await import(runtimeUrl);
        const { game } = await import("/src/state.ts");
        const { civilization } = await import("/src/civilization.ts");
        const { parallax } = await import("/src/parallax.ts");
        const { sampleRiverLife } = await import("/src/river-life-motion.ts");
        const { riverSurfaceDepth, RIVER_LAYERS } =
          await import("/src/river-layers.ts");
        phaserGame.loop.stop();
        civilization.enabled = false;
        const scene = phaserGame.scene.getScene("world"),
          rows = [];
        for (const distance of [0, 8000, 35000]) {
          Object.assign(game, {
            world: 3,
            state: "play",
            elapsed: 183,
            clock: 12,
            distance,
            last: null,
            obstacles: [],
            fishes: [],
            spawn: 1e6,
            fishSpawn: 1e6,
          });
          phaserGame.step(0, 0);
          const camera = scene.cameras.main,
            view = parallax.sample(game.elapsed, distance);
          const cat = scene.children.getByName("cat");
          let maxError = Math.abs(
            cat.x - camera.scrollX * cat.scrollFactorX - 133,
          );
          const native = !!scene.bank;
          scene.forest.layers.forEach((layer, index) => {
            layer.trees.forEach((image, tree) => {
              if (!image?.visible) return;
              const point = image
                .getWorldTransformMatrix()
                .transformPoint(0, 0);
              const x = point.x - camera.scrollX * layer.outer.scrollFactorX;
              maxError = Math.max(
                maxError,
                Math.abs(
                  x -
                    view.x(`riverForest${index}`, tree * 135 + (tree % 3) * 21),
                ),
              );
            });
          });
          let order = true,
            scrolling = !native;
          if (native) {
            const bank = scene.bank,
              animals = scene.riverAnimals;
            const path = scene.children.getByName("river-bank-strip");
            const hut = bank.cabins[0],
              lily = bank.lilies[3],
              duck = animals.ducks[0];
            order =
              scene.forest.layers[1].outer.depth < hut.depth &&
              hut.depth < scene.forest.layers[2].outer.depth &&
              animals.turtles[0].log.depth > path.depth &&
              riverSurfaceDepth(370) < path.depth &&
              riverSurfaceDepth(432) > RIVER_LAYERS.grassPatches &&
              duck.depth < lily.depth;
            scrolling =
              camera.scrollX === distance &&
              hut.scrollFactorX === 0.11 &&
              bank.grass[0].scrollFactorX === 1;
            const projected = hut.x - camera.scrollX * hut.scrollFactorX + 16;
            maxError = Math.max(
              maxError,
              Math.abs(projected - view.x("riverHuts", 650)),
            );
            const motion = sampleRiverLife(game.clock, game.distance);
            animals.ducks.forEach((image, i) => {
              if (image.visible)
                maxError = Math.max(
                  maxError,
                  Math.abs(
                    image.x -
                      camera.scrollX * image.scrollFactorX -
                      motion.ducks[i].x,
                  ),
                );
            });
          } else {
            order =
              scene.children.getByName("river-huts").depth <
              scene.forest.layers[2].outer.depth;
          }
          rows.push({ distance, order, scrolling, maxError });
        }
        return {
          renderer: document.querySelector("#game").dataset.renderer,
          rows,
        };
      });
      assert.equal(
        result.renderer,
        renderer === "default" ? "webgl" : "canvas",
      );
      for (const row of result.rows) {
        assert.ok(row.order, `Incorrect painter order: ${JSON.stringify(row)}`);
        assert.ok(
          row.scrolling && row.maxError < 0.02,
          `Incorrect Phaser projection: ${JSON.stringify(row)}`,
        );
      }
      assert.deepEqual(errors, []);
    } finally {
      await page.close();
    }
  }
  const fallback = await browser.newPage();
  try {
    await fallback.addInitScript(() => {
      const original = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (type, ...args) {
        return String(type).includes("webgl")
          ? null
          : original.call(this, type, ...args);
      };
    });
    await fallback.goto(url);
    await fallback.waitForFunction(
      () => document.querySelector("#game").dataset.renderer,
    );
    assert.equal(
      await fallback.locator("#game").getAttribute("data-renderer"),
      "canvas",
    );
  } finally {
    await fallback.close();
  }
  console.log(
    "PASS: river layer order, Phaser camera parallax at 3 distances, default WebGL and Canvas fallback",
  );
};
