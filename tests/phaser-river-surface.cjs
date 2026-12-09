const assert = require("node:assert/strict");
module.exports = async function checkRiverSurface(browser, url) {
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
      const { civilization } = await import("/src/civilization.ts");
      const { frame } = await import("/src/game.ts");
      const { c } = await import("/src/graphics.ts");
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
        last: null,
        landingTime: 0,
        invulnerable: 0,
        lives: 3,
        spawn: 1e6,
        fishSpawn: 1e6,
        obstacles: [],
        fishes: [],
        pawprints: [],
      });
      const gl = phaserGame.renderer.gl,
        scene = phaserGame.scene.getScene("world");
      const cases = [];
      for (const distance of [0, 8000, 60000])
        for (const phase of [7, 8, 10, 18, 19]) {
          game.distance = distance;
          game.elapsed = 60 + phase;
          game.clock = 100 + phase * 0.13;
          game.last = null;
          phaserGame.step(0, 0);
          frame(0);
          const reference = c.getImageData(0, 0, 960, 480).data;
          phaserGame.step(0, 0);
          const actual = new Uint8Array(960 * 480 * 4);
          gl.readPixels(0, 0, 960, 480, gl.RGBA, gl.UNSIGNED_BYTE, actual);
          let sum = 0,
            large = 0;
          for (let y = 0; y < 480; y++)
            for (let x = 0; x < 960; x++) {
              if (x >= 65 && x <= 195 && y >= 285 && y <= 390) continue;
              for (let k = 0; k < 3; k++) {
                const delta = Math.abs(
                  reference[(y * 960 + x) * 4 + k] -
                    actual[((479 - y) * 960 + x) * 4 + k],
                );
                sum += delta;
                if (delta > 32) large++;
              }
            }
          cases.push({
            distance,
            phase,
            mean: sum / (960 * 480 * 3),
            large: large / (960 * 480 * 3),
          });
        }
      game.distance = 35000;
      game.elapsed = 65;
      game.clock = 100;
      phaserGame.step(0, 0);
      const textures = phaserGame.textures
        .getTextureKeys()
        .filter((key) => key.startsWith("river-bank-"));
      const pixels = textures.reduce((sum, key) => {
        const source = phaserGame.textures.get(key).source[0];
        return sum + source.width * source.height;
      }, 0);
      const maxSize = Math.max(
        ...textures.flatMap((key) => {
          const source = phaserGame.textures.get(key).source[0];
          return [source.width, source.height];
        }),
      );
      const prototype = Object.getPrototypeOf(
        phaserGame.textures.get("river-atmosphere-cloud"),
      );
      const refresh = prototype.refresh,
        uploads = [];
      prototype.refresh = function (...args) {
        uploads.push({
          key: this.key,
          pixels: this.source[0].width * this.source[0].height,
        });
        return refresh.apply(this, args);
      };
      try {
        for (let i = 0; i < 10; i++) {
          game.clock = 100 + i * 0.017;
          phaserGame.step(0, 0);
        }
        game.lives = 2;
        phaserGame.step(0, 0);
      } finally {
        prototype.refresh = refresh;
      }
      const bankActors = scene.bank.images.length;
      game.world = 0;
      game.elapsed = 0;
      phaserGame.step(0, 0);
      const hidden = [...scene.bank.images, ...scene.atmosphere.images].every(
        (image) => !image.visible,
      );
      return {
        cases,
        textures: textures.length,
        pixels,
        maxSize,
        uploads,
        bankActors,
        hidden,
        error: gl.getError(),
      };
    });
    for (const sample of result.cases)
      assert.ok(sample.mean < 2 && sample.large < 0.03, JSON.stringify(sample));
    assert.equal(result.textures, 7);
    assert.ok(result.pixels < 3e6 && result.maxSize <= 2048);
    assert.equal(result.bankActors, 84);
    assert.ok(result.hidden);
    assert.equal(result.error, 0);
    assert.equal(
      result.uploads.filter((item) => item.key === "gpu-foreground").length,
      1,
      "HUD only refreshes on a change",
    );
    assert.equal(
      result.uploads.filter((item) => item.key === "gpu-details").length,
      11,
    );
    assert.ok(
      result.uploads.every((item) =>
        ["gpu-details", "gpu-foreground"].includes(item.key),
      ),
      JSON.stringify(result.uploads),
    );
    assert.deepEqual(errors, []);
    console.log(
      "PASS: native river sky/water/bank, 15 extra twilight/dawn/parallax comparisons, immutable atlases under 12MB, no full-frame uploads in steady natural river, cached HUD",
    );
    console.log(
      "River surface max mean channel difference: " +
        Math.max(...result.cases.map((item) => item.mean)).toFixed(3),
    );
  } finally {
    await page.close();
  }
};
