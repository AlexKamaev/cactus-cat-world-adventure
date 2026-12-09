const assert = require("node:assert/strict");
module.exports = async function checkPhaserObstacles(browser, url) {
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
      const { civilization } = await import("/src/civilization.ts");
      const { obstacleSystem } = await import("/src/obstacles.ts");
      const { dayCycle } = await import("/src/day-cycle.ts");
      const { c, withRenderTarget } = await import("/src/graphics.ts");
      await runtimeReady;
      phaserGame.loop.stop();
      const scene = phaserGame.scene.getScene("world");
      const layers = [...scene.children.getChildren()];
      const flags = layers.map((item) => item.renderFlags);
      layers.forEach((item) => (item.renderFlags = 0));
      civilization.enabled = false;
      const reference = document.createElement("canvas");
      reference.width = 960;
      reference.height = 480;
      const r = reference.getContext("2d");
      Object.assign(game, {
        state: "play",
        clock: 0,
        distance: 0,
        y: 0,
        vy: 0,
        last: 0,
        landingTime: 0,
        invulnerable: 0,
        spawn: 100,
        fishSpawn: 100,
        fishes: [],
      });
      const samples = [];
      const random = Math.random;
      function metrics(actual, expected) {
        let solid = 0,
          missing = 0,
          error = 0,
          channels = 0;
        for (let i = 0; i < expected.length; i += 4)
          if (expected[i + 3] > 240) {
            solid++;
            if (actual[i + 3] < 120) missing++;
            if (actual[i + 3] > 240)
              for (let j = 0; j < 3; j++) {
                error += Math.abs(expected[i + j] - actual[i + j]);
                channels++;
              }
          }
        return { solid, missing, error: channels ? error / channels : 0 };
      }
      try {
        for (let world = 0; world < 6; world++)
          for (let variant = 0; variant < 5; variant++)
            for (let size = 0; size < 5; size++) {
              Math.random = () => size / 5;
              const object = obstacleSystem.create(world, 400);
              object.variant = variant;
              Object.assign(game, {
                world,
                elapsed: world * 20,
                obstacles: [object],
                last: 0,
              });
              c.clearRect(0, 0, 960, 480);
              phaserGame.step(0, 0);
              r.clearRect(0, 0, 960, 480);
              withRenderTarget(r, () =>
                obstacleSystem.drawShape(
                  world,
                  object,
                  dayCycle.sample(game.elapsed),
                ),
              );
              const actual = c.getImageData(310, 240, 180, 150).data,
                expected = r.getImageData(310, 240, 180, 150).data;
              const sprite = scene.children.getByName("obstacle-0");
              samples.push({
                world,
                variant,
                size,
                ...metrics(actual, expected),
                type: sprite.type,
                position: [sprite.x, sprite.y],
                hitbox: obstacleSystem.hitbox(object),
              });
            }
      } finally {
        Math.random = random;
      }
      const lightingSamples = [];
      for (let world = 0; world < 6; world++)
        for (const phase of [9, 10]) {
          const object = obstacleSystem.create(world, 400);
          Object.assign(game, {
            world,
            elapsed: world * 20 + phase,
            obstacles: [object],
            last: 0,
          });
          c.clearRect(0, 0, 960, 480);
          phaserGame.step(0, 0);
          r.clearRect(0, 0, 960, 480);
          withRenderTarget(r, () =>
            obstacleSystem.drawShape(
              world,
              object,
              dayCycle.sample(game.elapsed),
            ),
          );
          lightingSamples.push(
            metrics(
              c.getImageData(310, 240, 180, 150).data,
              r.getImageData(310, 240, 180, 150).data,
            ),
          );
        }
      // A warm appearance must not re-run vector geometry, even as light changes.
      const object = { type: "stump", x: 400, h: 100, w: 28, variant: 2 };
      Object.assign(game, {
        world: 1,
        elapsed: 20,
        obstacles: [object],
        last: 0,
      });
      phaserGame.step(0, 0);
      const oldShape = obstacleSystem.drawShape;
      let baked = 0;
      obstacleSystem.drawShape = (...args) => {
        baked++;
        return oldShape(...args);
      };
      const day = [
        ...scene.children
          .getByName("obstacle-0")
          .texture.getContext()
          .getImageData(0, 0, 120, 200).data,
      ];
      try {
        game.elapsed = 29;
        phaserGame.step(0, 0);
        game.elapsed = 30;
        phaserGame.step(0, 0);
      } finally {
        obstacleSystem.drawShape = oldShape;
      }
      const night = [
        ...scene.children
          .getByName("obstacle-0")
          .texture.getContext()
          .getImageData(0, 0, 120, 200).data,
      ];
      const colorChange = day.reduce(
        (sum, v, i) => sum + Math.abs(v - night[i]),
        0,
      );
      const caches = phaserGame.textures
        .getTextureKeys()
        .filter((key) => key.startsWith("obstacle:")).length;
      // Pool size must follow simultaneous actors, rather than total spawns.
      const objects = Array.from({ length: 5 }, (_, i) => ({
        ...object,
        x: 300 + i * 110,
      }));
      game.obstacles = objects;
      phaserGame.step(0, 0);
      const pool1 = scene.children
        .getChildren()
        .filter(
          (item) => item.name.startsWith("obstacle-") && item.type === "Sprite",
        ).length;
      game.obstacles = [];
      phaserGame.step(0, 0);
      game.obstacles = objects.map((o) => ({ ...o }));
      phaserGame.step(0, 0);
      const pool2 = scene.children
        .getChildren()
        .filter(
          (item) => item.name.startsWith("obstacle-") && item.type === "Sprite",
        ).length;
      // Isolate cached shadows and check that the sun changes their direction.
      game.obstacles = [{ type: "cactus", x: 400, h: 100, w: 28, variant: 0 }];
      game.world = 0;
      game.elapsed = 0;
      phaserGame.step(0, 0);
      scene.children.getChildren().forEach((item) => (item.renderFlags = 0));
      scene.children.getByName("obstacle-shadows").renderFlags = 15;
      const shadowCenters = [];
      for (const phase of [0, 8]) {
        game.elapsed = phase;
        c.clearRect(0, 0, 960, 480);
        phaserGame.step(0, 0);
        const pixels = c.getImageData(0, 380, 960, 30).data;
        let sum = 0,
          weight = 0;
        for (let i = 0; i < pixels.length; i += 4) {
          const a = pixels[i + 3];
          sum += (Math.floor(i / 4) % 960) * a;
          weight += a;
        }
        shadowCenters.push(weight ? sum / weight : 0);
      }
      // Restore the real scene and verify that obstacle sprites are graded with the world.
      layers.forEach((item, i) => (item.renderFlags = flags[i]));
      scene.children
        .getChildren()
        .filter(
          (item) => item.type === "Sprite" && item.name.startsWith("obstacle-"),
        )
        .forEach((item) => (item.renderFlags = 15));
      const hero = scene.children.getByName("cat");
      hero.renderFlags = 15;
      civilization.enabled = true;
      civilization.elapsed = 605;
      Object.assign(game, {
        world: 0,
        elapsed: 605,
        clock: 10,
        obstacles: [{ type: "cactus", x: 400, h: 100, w: 28, variant: 0 }],
        last: 0,
      });
      phaserGame.step(0, 0);
      const gray = [...c.getImageData(400, 340, 1, 1).data];
      return {
        samples,
        lightingSamples,
        baked,
        colorChange,
        caches,
        pool1,
        pool2,
        shadowCenters,
        gray,
      };
    });
    assert.equal(result.samples.length, 150);
    for (const sample of result.samples) {
      assert.equal(sample.type, "Sprite");
      assert.deepEqual(sample.position, [400, 380]);
      assert.ok(sample.solid > 30, JSON.stringify(sample));
      assert.ok(sample.missing / sample.solid < 0.03, JSON.stringify(sample));
      assert.ok(sample.error < 4, JSON.stringify(sample));
      assert.equal(sample.hitbox.x, 400);
      assert.equal(sample.hitbox.minY, 0);
    }
    assert.equal(
      result.baked,
      0,
      "lighting changes blend cached endpoints without rebuilding geometry",
    );
    assert.ok(
      result.lightingSamples.every(
        (sample) => sample.error < 4 && sample.missing / sample.solid < 0.03,
      ),
      JSON.stringify(result.lightingSamples),
    );
    assert.ok(
      result.colorChange > 1000,
      "night palette changes the stump texture",
    );
    assert.ok(result.caches <= 24, "appearance cache is bounded");
    assert.equal(result.pool1, 5);
    assert.equal(result.pool2, 5);
    assert.ok(
      result.shadowCenters[0] > result.shadowCenters[1] + 40,
      JSON.stringify(result.shadowCenters),
    );
    assert.equal(result.gray[0], result.gray[1]);
    assert.equal(result.gray[1], result.gray[2]);
    assert.deepEqual(errors, []);
    console.log(
      "PASS: native obstacle sprites in 150 shape/size cases, source artwork and hitboxes preserved, cached lighting, bounded cache, recycled actors, sun-directed shadows and grayscale.",
    );
  } finally {
    await page.close();
  }
};
