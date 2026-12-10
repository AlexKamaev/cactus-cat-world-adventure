const assert = require("node:assert/strict");

module.exports = async function checkRiverForestCache(browser, url) {
  const page = await browser.newPage();
  try {
    await page.goto(url);
    await page.waitForFunction(
      () => document.querySelector("#game").dataset.renderer,
    );
    const result = await page.evaluate(async () => {
      const moduleUrl = (path) =>
        performance
          .getEntriesByType("resource")
          .find((entry) => new URL(entry.name).pathname === path)?.name ?? path;
      const { phaserGame: runtime } = await import(
        moduleUrl("/src/phaser-runtime.ts")
      );
      const { game } = await import("/src/state.ts");
      const { civilization } = await import("/src/civilization.ts");
      const { drawRiverTree, riverTreeInfo } =
        await import("/src/river-trees.ts");
      const { parallax } = await import("/src/parallax.ts");
      const { withRenderTarget } = await import(moduleUrl("/src/graphics.ts"));
      const { dayCycle } = await import("/src/day-cycle.ts");
      const { wind } = await import("/src/wind.ts");
      runtime.loop.stop();
      civilization.enabled = false;
      Object.assign(game, {
        world: 3,
        state: "play",
        elapsed: 183,
        clock: 100,
        distance: 0,
        last: null,
        obstacles: [],
        fishes: [],
        spawn: 1e6,
        fishSpawn: 1e6,
      });
      const scene = runtime.scene.getScene("world");
      const view0 = parallax.sample(game.elapsed, game.distance);
      let expectedTrees = 0;
      for (let layer = 0; layer < 3; layer++)
        for (let i = 0; i < 24; i++) {
          const x = view0.x(`riverForest${layer}`, i * 135 + (i % 3) * 21);
          if (x >= -120 && x <= 1080) expectedTrees++;
        }
      let images = [];
      for (let i = 0; i < 80; i++) {
        runtime.step(0, 0);
        images = scene.forest.layers.flatMap((layer) =>
          layer.trees.filter((image) => image?.visible),
        );
        if (
          images.length === expectedTrees &&
          images.every(
            (image) =>
              image.texture.source[0].image instanceof HTMLImageElement,
          )
        )
          break;
        await new Promise((resolve) => setTimeout(resolve, 40));
      }
      const entries = [...scene.forest.textures.entries.values()];
      const singlePng = images.every(
        (image) =>
          image.texture.source[0].image instanceof HTMLImageElement &&
          image.frame.cutWidth === image.texture.source[0].width,
      );
      const actualPixels = entries.reduce(
        (sum, entry) =>
          sum + entry.texture.source[0].width * entry.texture.source[0].height,
        0,
      );
      const oldPixels = entries.reduce((sum, entry) => {
        const [, layer, index] = entry.key.split(":");
        const model = riverTreeInfo(Number(index), Number(layer));
        return (
          sum +
          (Math.ceil(96 * model.scale) + 3) *
            2 *
            5 *
            (Math.ceil((model.height * 1.5 + 16) * model.scale) + 12) *
            2
        );
      }, 0);
      scene.sys.sceneUpdate = () => {};
      for (const child of scene.children.list) child.setVisible(false);
      scene.add
        .rectangle(0, 0, 960, 480, 0x7e9d9a)
        .setOrigin(0)
        .setDepth(-1)
        .setScrollFactor(0);
      runtime.renderer.config.clearBeforeRender = true;
      const reference = document.createElement("canvas");
      reference.width = 960;
      reference.height = 480;
      const ctx = reference.getContext("2d"),
        gl = runtime.renderer.gl,
        errors = [];
      for (const elapsed of [183, 209, 222]) {
        game.elapsed = elapsed;
        const dark = dayCycle.sample(elapsed).dark;
        wind.sample(game.speed, game.clock, game.distance);
        scene.forest.sync(true, dark, game.clock, game.distance);
        for (const layer of scene.forest.layers)
          for (const reflection of layer.reflections)
            reflection?.setVisible(false);
        runtime.step(0, 0);
        const pixels = new Uint8Array(960 * 480 * 4);
        gl.readPixels(0, 0, 960, 480, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
        ctx.fillStyle = "#7e9d9a";
        ctx.fillRect(0, 0, 960, 480);
        const view = parallax.sample(elapsed, 0);
        withRenderTarget(ctx, () => {
          for (let layer = 0; layer < 3; layer++)
            for (let index = 0; index < 24; index++)
              drawRiverTree(
                view.x(`riverForest${layer}`, index * 135 + (index % 3) * 21),
                index,
                layer,
                dark,
                game.clock,
              );
        });
        const expected = ctx.getImageData(0, 0, 960, 480).data;
        let error = 0;
        for (let y = 0; y < 480; y++)
          for (let x = 0; x < 960; x++)
            for (let channel = 0; channel < 3; channel++)
              error += Math.abs(
                expected[(y * 960 + x) * 4 + channel] -
                  pixels[((479 - y) * 960 + x) * 4 + channel],
              );
        errors.push(error / (960 * 480 * 3));
      }
      return {
        singlePng,
        actualPixels,
        oldPixels,
        errors,
        glError: gl.getError(),
      };
    });
    assert.ok(
      result.singlePng,
      "Forest must reuse decoded PNGs without baking sway atlases",
    );
    assert.ok(
      result.actualPixels < result.oldPixels * 0.65,
      JSON.stringify(result),
    );
    assert.ok(
      result.errors.every((error) => error < 1.5),
      `Shader versus Canvas tree artwork: ${JSON.stringify(result.errors)}`,
    );
    assert.equal(result.glError, 0);
    console.log(
      "PASS: forest uses direct PNGs, smaller GPU cache, matching day/sunset/night and sway: " +
        JSON.stringify(result),
    );
  } finally {
    await page.close();
  }
};
