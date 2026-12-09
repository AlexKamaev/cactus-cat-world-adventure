const assert = require("node:assert/strict");
module.exports = async function checkPhaserRiverForest(browser, url) {
  const page = await browser.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.addInitScript(() => (window.requestAnimationFrame = () => 1));
  try {
    await page.goto(url);
    const result = await page.evaluate(async () => {
      const { phaserGame, runtimeReady } =
        await import("/src/phaser-runtime.ts");
      const { game } = await import("/src/state.ts");
      const { frame } = await import("/src/game.ts");
      const { civilization } = await import("/src/civilization.ts");
      const { c } = await import("/src/graphics.ts");
      const { parallax } = await import("/src/parallax.ts");
      await runtimeReady;
      phaserGame.loop.stop();
      civilization.enabled = false;
      const scene = phaserGame.scene.getScene("world"),
        groups = [0, 1, 2].map((i) =>
          scene.children.getByName(`river-forest-${i}`),
        );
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
      const fixtures = [],
        seen = new Set();
      let maxAnchorError = 0,
        maxShearError = 0;
      for (const phase of [0, 5, 9, 10, 14, 19])
        for (const distance of [0, 8000, 35000, 60000]) {
          game.elapsed = 60 + phase;
          game.distance = distance;
          game.clock = 100 + phase * 0.17;
          phaserGame.step(0, 0);
          frame(0);
          const old = c.getImageData(0, 0, 960, 480).data;
          phaserGame.step(0, 0);
          const current = c.getImageData(0, 0, 960, 480).data;
          let delta = 0,
            large = 0;
          for (let i = 0; i < old.length; i++) {
            const pixel = Math.floor(i / 4),
              x = pixel % 960,
              y = Math.floor(pixel / 960);
            if (x >= 65 && x <= 195 && y >= 285 && y <= 390) continue;
            const difference = Math.abs(old[i] - current[i]);
            delta += difference;
            if (difference > 32) large++;
          }
          fixtures.push({
            phase,
            distance,
            mean: delta / old.length,
            large: large / old.length,
          });
          const view = parallax.sample(180, distance);
          groups.forEach((group, layer) =>
            group.list[0].list
              .filter((image) => image.visible)
              .forEach((image) => {
                seen.add(image.name);
                const index = Number(image.name.split("-").at(-1));
                const expectedX = view.x(
                    `riverForest${layer}`,
                    index * 135 + (index % 3) * 21,
                  ),
                  expectedY = 380 - 25 - (2 - layer) * 8;
                const matrix = image.getWorldTransformMatrix();
                const point = matrix.transformPoint(0, 0);
                maxAnchorError = Math.max(
                  maxAnchorError,
                  Math.abs(point.x - expectedX),
                  Math.abs(point.y - expectedY),
                );
                maxShearError = Math.max(
                  maxShearError,
                  Math.abs(matrix.a - 1),
                  Math.abs(matrix.b),
                  Math.abs(matrix.d - 1),
                );
              }),
          );
        }
      const cacheSize = phaserGame.textures
        .get("river-forest-atlas")
        .getFrameNames().length;
      const stroke = c.stroke,
        fill = c.fill;
      function count(draw) {
        let strokes = 0,
          fills = 0;
        c.stroke = function (...args) {
          strokes++;
          return stroke.apply(c, args);
        };
        c.fill = function (...args) {
          fills++;
          return fill.apply(c, args);
        };
        try {
          draw();
        } finally {
          c.stroke = stroke;
          c.fill = fill;
        }
        return { strokes, fills };
      }
      const referenceCalls = count(() => frame(0)),
        nativeCalls = count(() => phaserGame.step(0, 0));
      game.world = 0;
      game.elapsed = 0;
      phaserGame.step(0, 0);
      return {
        fixtures,
        seen: seen.size,
        maxAnchorError,
        maxShearError,
        cacheSize,
        referenceCalls,
        nativeCalls,
        hidden: groups.every((group) => !group.visible),
      };
    });
    assert.equal(result.fixtures.length, 24);
    for (const fixture of result.fixtures)
      assert.ok(
        fixture.mean < 1.5 && fixture.large < 0.02,
        JSON.stringify(fixture),
      );
    assert.ok(result.seen >= 65, `Tree variety: ${result.seen}`);
    assert.ok(result.maxAnchorError < 0.01, JSON.stringify(result));
    assert.ok(result.maxShearError < 0.0001, JSON.stringify(result));
    assert.ok(result.cacheSize <= 32);
    assert.ok(
      result.nativeCalls.strokes < result.referenceCalls.strokes - 50,
      JSON.stringify(result),
    );
    assert.ok(
      result.nativeCalls.fills < result.referenceCalls.fills - 30,
      JSON.stringify(result),
    );
    assert.equal(result.hidden, true);
    assert.deepEqual(errors, []);
    console.log(
      "PASS: textured river forest, 24 visual fixtures, parallax roots and wind transforms, bounded cache, fewer vector operations, hidden outside river.",
    );
  } finally {
    await page.close();
  }
};
