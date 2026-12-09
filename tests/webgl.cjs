const assert = require("node:assert/strict");
module.exports = async function checkWebGL(browser, url) {
  const page = await browser.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.addInitScript(() => (window.requestAnimationFrame = () => 1));
  try {
    await page.goto(url + "/?renderer=webgl");
    const result = await page.evaluate(async () => {
      const { phaserGame, runtimeReady } =
        await import("/src/phaser-runtime.ts");
      const { game } = await import("/src/state.ts");
      const { frame } = await import("/src/game.ts");
      const { civilization } = await import("/src/civilization.ts");
      const { c, displayCanvas } = await import("/src/graphics.ts");
      const { webglTrial } = await import("/src/render-backend.ts");
      await runtimeReady;
      phaserGame.loop.stop();
      if (!webglTrial) return { supported: false };
      const renderer = phaserGame.renderer,
        gl = renderer.gl;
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
        lives: 9,
        spawn: 100,
        fishSpawn: 100,
        obstacles: [{ type: "riverWood", x: 400, h: 75, w: 28, variant: 1 }],
        fishes: [{ x: 700, h: 100 }],
        pawprints: [],
        pawTravel: 0,
      });
      const fixtures = [];
      function pixels() {
        const data = new Uint8Array(960 * 480 * 4);
        gl.readPixels(0, 0, 960, 480, gl.RGBA, gl.UNSIGNED_BYTE, data);
        return data;
      }
      function pixel(data, x, y) {
        const i = ((479 - y) * 960 + x) * 4;
        return [...data.slice(i, i + 4)];
      }
      let grayscale,
        catColor,
        explosions = 0;
      for (const epoch of [-1, 0, 3, 4, 5])
        for (const phase of [5, 9, 14]) {
          civilization.enabled = epoch !== -1;
          civilization.elapsed = Math.max(epoch, 0) * 120 + 60 + phase;
          game.elapsed = civilization.elapsed;
          game.clock = 100;
          game.last = 0;
          phaserGame.step(0, 0);
          frame(0);
          const reference = c.getImageData(0, 0, 960, 480).data;
          phaserGame.step(0, 0);
          const actual = pixels();
          let sum = 0,
            large = 0;
          for (let y = 0; y < 480; y++)
            for (let x = 0; x < 960; x++) {
              if (x >= 65 && x <= 195 && y >= 285 && y <= 390) continue;
              const old = (y * 960 + x) * 4,
                next = ((479 - y) * 960 + x) * 4;
              for (let channel = 0; channel < 3; channel++) {
                const delta = Math.abs(
                  reference[old + channel] - actual[next + channel],
                );
                sum += delta;
                if (delta > 32) large++;
              }
            }
          fixtures.push({
            epoch,
            phase,
            mean: sum / (960 * 480 * 3),
            large: large / (960 * 480 * 3),
          });
          if (epoch === 5 && phase === 5) {
            grayscale = pixel(actual, 500, 100);
            catColor = pixel(actual, 133, 358);
            for (let y = 230; y < 375; y++)
              for (let x = 235; x < 945; x++) {
                const rgb = pixel(actual, x, y);
                if (
                  Math.max(...rgb.slice(0, 3)) - Math.min(...rgb.slice(0, 3)) >
                  30
                )
                  explosions++;
              }
          }
        }
      // GPU forest sources stay immutable while wind and daylight change.
      const texture = phaserGame.textures.get("river-gpu-tree:0:0");
      const texturePrototype = Object.getPrototypeOf(texture),
        refresh = texturePrototype.refresh;
      let forestUploads = 0;
      texturePrototype.refresh = function (...args) {
        if (this.key.startsWith("river-gpu-tree:")) forestUploads++;
        return refresh.apply(this, args);
      };
      try {
        for (let i = 0; i < 12; i++) {
          game.clock = 101 + i * 0.017;
          phaserGame.step(0, 0);
        }
      } finally {
        texturePrototype.refresh = refresh;
      }
      const forestTextures = phaserGame.textures
        .getTextureKeys()
        .filter((key) => key.startsWith("river-gpu-tree:")).length;
      const scene = phaserGame.scene.getScene("world");
      const sprite = scene.children.getByName("cat");
      const nativeCat = sprite.type === "Sprite" && sprite.visible;
      civilization.enabled = false;
      game.elapsed = 79.99;
      game.world = 3;
      game.last = 0;
      phaserGame.step(20, 20);
      const transition = [game.state, game.world, sprite.visible];
      // Non-river levels and the epilogue retain their existing Canvas appearance in a bridge.
      phaserGame.step(5020, 5000);
      const fallbackVisible = scene.children
        .getChildren()
        .find((item) => item.texture?.key === "gpu-fallback").visible;
      const fallbackPixels = pixels();
      game.state = "epilogue";
      game.y = game.vy = 0;
      game.speed = 42;
      game.last = 5020;
      phaserGame.step(5045, 25);
      return {
        supported: true,
        renderer: renderer.type,
        visibleCanvases: document.querySelectorAll("canvas").length,
        fixtures,
        grayscale,
        catColor,
        explosions,
        forestUploads,
        forestTextures,
        nativeCat,
        transition,
        fallbackVisible,
        fallbackOpaque: pixel(fallbackPixels, 500, 100)[3],
        epilogue: game.state,
        error: gl.getError(),
        displayIsGPU: displayCanvas === phaserGame.canvas,
      };
    });
    assert.equal(
      result.supported,
      true,
      "WebGL is required for this targeted test",
    );
    assert.equal(result.renderer, 2);
    assert.equal(result.displayIsGPU, true);
    assert.equal(result.visibleCanvases, 1);
    for (const fixture of result.fixtures)
      assert.ok(
        fixture.mean < 2 && fixture.large < 0.03,
        JSON.stringify(fixture),
      );
    assert.ok(
      Math.max(...result.grayscale.slice(0, 3)) -
        Math.min(...result.grayscale.slice(0, 3)) <=
        1,
    );
    assert.ok(result.catColor[0] - result.catColor[2] > 50);
    assert.ok(result.explosions > 500);
    assert.equal(result.forestUploads, 0);
    assert.ok(result.forestTextures <= 32);
    assert.equal(result.nativeCat, true);
    assert.deepEqual(result.transition, ["transition", 4, false]);
    assert.equal(result.fallbackVisible, true);
    assert.equal(result.fallbackOpaque, 255);
    assert.equal(result.epilogue, "epilogue");
    assert.equal(result.error, 0);
    assert.deepEqual(errors, []);
    console.log(
      "PASS: WebGL river, 15 Canvas comparisons, GPU world saturation, colored cat/explosions, immutable forest textures, fallback worlds, transitions and epilogue.",
    );
    console.log(
      "WebGL visual max mean channel difference: " +
        Math.max(...result.fixtures.map((sample) => sample.mean)).toFixed(3),
    );
  } finally {
    await page.close();
  }
  const mobile = await browser.newPage({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
  });
  try {
    await mobile.goto(url + "/?renderer=webgl");
    await mobile.evaluate(
      async () => await (await import("/src/phaser-runtime.ts")).runtimeReady,
    );
    await mobile.locator("#starting-level").selectOption("3");
    await mobile.locator("#jump").tap();
    await mobile.locator("#game").tap();
    await mobile.waitForFunction(
      async () => (await import("/src/state.ts")).game.y > 0,
      null,
      { polling: 20 },
    );
    assert.ok(
      await mobile.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
  } finally {
    await mobile.close();
  }
  const fallback = await browser.newPage();
  try {
    await fallback.addInitScript(() => {
      const getContext = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (type, ...args) {
        if (
          type === "webgl" ||
          type === "webgl2" ||
          type === "experimental-webgl"
        )
          return null;
        return getContext.call(this, type, ...args);
      };
    });
    await fallback.goto(url + "/?renderer=webgl");
    const renderer = await fallback.evaluate(async () => {
      const { phaserGame, runtimeReady } =
        await import("/src/phaser-runtime.ts");
      await runtimeReady;
      return phaserGame.renderer.type;
    });
    assert.equal(
      renderer,
      1,
      "Canvas fallback works when WebGL is unavailable",
    );
  } finally {
    await fallback.close();
  }
};
