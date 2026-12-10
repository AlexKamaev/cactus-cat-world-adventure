const assert = require("node:assert/strict");
module.exports = async (browser, url) => {
  const page = await browser.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  try {
    await page.goto(url);
    await page.waitForFunction(
      () => document.querySelector("#game").dataset.renderer,
      { timeout: 15000 },
    );
    const result = await page.evaluate(async () => {
      const moduleUrl = performance
        .getEntriesByType("resource")
        .find(
          (e) => new URL(e.name).pathname === "/src/phaser-runtime.ts",
        ).name;
      const { phaserGame: runtime } = await import(moduleUrl);
      const { game } = await import("/src/state.ts");
      const { civilization, EPOCH_SECONDS } =
        await import("/src/civilization.ts");
      runtime.loop.stop();
      const calls = {},
        originals = new Map(),
        proto = CanvasRenderingContext2D.prototype;
      for (const key of [
        "drawImage",
        "fill",
        "stroke",
        "fillRect",
        "clearRect",
        "putImageData",
        "createLinearGradient",
        "createRadialGradient",
      ]) {
        originals.set(key, proto[key]);
        proto[key] = function (...args) {
          calls[key] = (calls[key] || 0) + 1;
          return originals.get(key).apply(this, args);
        };
      }
      const scene = runtime.scene.getScene("world"),
        rows = [];
      try {
        for (const chapter of [-1, 0, 1, 2, 3, 4, 5])
          for (const phase of [3, 29.5, 42]) {
            civilization.enabled = chapter >= 0;
            civilization.elapsed =
              Math.max(0, chapter) * EPOCH_SECONDS + 180 + phase;
            Object.assign(game, {
              world: 3,
              state: "play",
              elapsed: 180 + phase,
              clock: phase,
              distance: chapter * 4100 + phase * 400,
              last: null,
              y: 0,
              vy: 0,
              lives: 9,
              invulnerable: 0,
              spawn: 1e6,
              fishSpawn: 1e6,
              fishes: [{ x: 580, h: 95 }],
              obstacles: [36, 55, 75, 100, 120].map((h, i) => ({
                x: 300 + i * 125,
                h,
                w: h < 60 ? 18 : 28,
                variant: i,
                type: "riverWood",
              })),
            });
            runtime.step(0, 0);
            const pixel = new Uint8Array(4),
              gl = runtime.renderer.gl;
            gl.readPixels(26, 479 - 21, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
            rows.push({
              heart: Array.from(pixel),
              chapter,
              phase,
              bodies: scene.riverObstacles.actors.filter((a) => a.body.visible)
                .length,
              hud: scene.riverOverlay.hud.visible,
              bridge: scene.gpuLayers.some((l) => l.visible),
            });
            await new Promise((r) => setTimeout(r, 10));
          }
        for (const state of ["menu", "over", "transition", "ending"]) {
          game.state = state;
          game.transitionTime = 2;
          civilization.endingTime = 1.2;
          game.last = null;
          runtime.step(0, 0);
        }
        return {
          calls,
          rows,
          renderer: document.querySelector("#game").dataset.renderer,
          canvasTextures: Object.keys(scene.textures.list).filter(
            (k) =>
              /^river-/.test(k) &&
              scene.textures.get(k) instanceof Phaser.Textures.CanvasTexture,
          ),
        };
      } finally {
        for (const [key, fn] of originals) proto[key] = fn;
      }
    });
    assert.equal(result.renderer, "webgl");
    assert.deepEqual(
      result.calls,
      {},
      "River frames must never paint Canvas 2D",
    );
    assert.ok(
      result.rows.every((r) => r.bodies === 5 && r.hud && !r.bridge),
      "Native actors and HUD must replace Canvas bridge layers",
    );
    assert.deepEqual(
      result.canvasTextures,
      [],
      "River artwork must load PNG textures",
    );
    assert.ok(
      result.rows
        .filter((r) => r.chapter === -1)
        .every(
          (r) =>
            r.heart[0] > 245 &&
            Math.abs(r.heart[1] - 131) < 5 &&
            Math.abs(r.heart[2] - 154) < 5,
        ),
      "Native HUD heart must render solid pink, independently of bound sprite textures",
    );
    assert.deepEqual(errors, []);
    console.log(
      "PASS: river frames use no Canvas 2D across 6 story eras, light phases, obstacles and state overlays",
    );
  } finally {
    await page.close();
  }
};
