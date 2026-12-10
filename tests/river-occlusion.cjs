const assert = require("node:assert/strict");

module.exports = async function checkRiverOcclusion(browser, url) {
  const page = await browser.newPage();
  try {
    await page.goto(url);
    await page.waitForFunction(
      () => document.querySelector("#game").dataset.renderer,
    );
    const result = await page.evaluate(async () => {
      const runtimeUrl = performance
        .getEntriesByType("resource")
        .find(
          (entry) => new URL(entry.name).pathname === "/src/phaser-runtime.ts",
        ).name;
      const { phaserGame: runtime } = await import(runtimeUrl);
      const { game } = await import("/src/state.ts");
      const { civilization } = await import("/src/civilization.ts");
      const { sampleRiverLife } = await import("/src/river-life-motion.ts");
      const { drawRiverSurface } = await import("/src/river-surface.ts");
      const { withRenderTarget } = await import("/src/graphics.ts");
      const { riverSurfaceDepth } = await import("/src/river-layers.ts");
      runtime.loop.stop();
      civilization.enabled = false;
      Object.assign(game, {
        world: 3,
        state: "play",
        elapsed: 183,
        clock: 12,
        distance: 0,
        last: null,
        obstacles: [],
        fishes: [],
        spawn: 1e6,
        fishSpawn: 1e6,
      });
      runtime.step(0, 0);
      const canvas = document.createElement("canvas");
      canvas.width = 960;
      canvas.height = 480;
      const ctx = canvas.getContext("2d");
      let platformCalls = 0;
      function canvasPixel(rootY, path, x, y) {
        const life = sampleRiverLife(12, 0);
        life.perch.x = 540;
        life.perch.y = rootY;
        life.perch.visible = true;
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, 960, 480);
        withRenderTarget(ctx, () =>
          drawRiverSurface(
            0,
            12,
            0,
            183,
            () => {},
            () => {
              platformCalls++;
              if (path) {
                ctx.fillStyle = "#577943";
                ctx.fillRect(0, 380, 960, 16);
              }
            },
          ),
        );
        return Array.from(ctx.getImageData(x, y, 1, 1).data);
      }
      const canvasFront = [
        canvasPixel(432, true, 546, 387),
        canvasPixel(432, false, 546, 387),
      ];
      const canvasBack = [
        canvasPixel(375, true, 546, 381),
        canvasPixel(375, false, 546, 381),
      ];
      // Freeze scene updates so visibility changes survive between the two real renders.
      const scene = runtime.scene.getScene("world");
      scene.sys.sceneUpdate = () => {};
      for (const child of scene.children.list) child.setVisible(false);
      scene.add
        .rectangle(0, 0, 960, 480, 0xffffff)
        .setOrigin(0)
        .setDepth(-1)
        .setScrollFactor(0);
      const perch = scene.riverAnimals.perch,
        path = scene.children.getByName("river-bank-strip");
      perch.setVisible(true);
      runtime.renderer.config.clearBeforeRender = true;
      function nativePixel(rootY, showPath, x, y) {
        perch.setPosition(540, rootY).setDepth(riverSurfaceDepth(rootY));
        path.setVisible(showPath);
        runtime.step(0, 0);
        const pixel = new Uint8Array(4),
          gl = runtime.renderer.gl;
        gl.readPixels(x, 479 - y, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
        return Array.from(pixel);
      }
      return {
        canvasFront,
        canvasBack,
        platformCalls,
        nativeFront: [
          nativePixel(432, true, 546, 387),
          nativePixel(432, false, 546, 387),
        ],
        nativeBack: [
          nativePixel(375, true, 546, 381),
          nativePixel(375, false, 546, 381),
        ],
      };
    });
    const delta = (pair) =>
      pair[0].reduce(
        (sum, value, index) => sum + Math.abs(value - pair[1][index]),
        0,
      );
    assert.equal(
      result.platformCalls,
      4,
      "Canvas must paint the platform exactly once per render",
    );
    for (const renderer of ["canvas", "native"]) {
      assert.ok(
        delta(result[renderer + "Front"]) <= 5,
        `${renderer}: foreground branch cut by platform: ${JSON.stringify(result[renderer + "Front"])}`,
      );
      assert.ok(
        delta(result[renderer + "Back"]) > 5,
        `${renderer}: rear water detail paints over platform`,
      );
    }
    console.log(
      "PASS: foreground branch crosses platform intact; rear water stays behind it (Canvas and WebGL pixels)",
    );
  } finally {
    await page.close();
  }
};
