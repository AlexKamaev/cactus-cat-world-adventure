const assert = require("node:assert/strict");
module.exports = async function checkRiverAnimals(browser, url) {
  const page = await browser.newPage();
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.addInitScript(() => (window.requestAnimationFrame = () => 1));
  try {
    await page.goto(url + "/?renderer=webgl");
    const result = await page.evaluate(async () => {
      const { phaserGame, runtimeReady } =
        await import("/src/phaser-runtime.ts");
      const { game } = await import("/src/state.ts");
      const { civilization } = await import("/src/civilization.ts");
      const { riverLife } = await import("/src/river-life.ts");
      const { riverLife: legacy } =
        await import("/tests/fixtures/river-life-legacy.ts");
      const { sampleRiverLife } = await import("/src/river-life-motion.ts");
      const { dayCycle } = await import("/src/day-cycle.ts");
      const { c } = await import("/src/graphics.ts");
      await runtimeReady;
      phaserGame.loop.stop();
      civilization.enabled = false;
      const scene = phaserGame.scene.getScene("world"),
        gl = phaserGame.renderer.gl;
      phaserGame.renderer.config.clearBeforeRender = true;
      scene.cameras.main.setBackgroundColor("#7394ae");
      scene.events.on("postupdate", () => {
        for (const child of scene.children.list)
          if (!child.name.startsWith("river-animal-")) child.setVisible(false);
      });
      Object.assign(game, {
        state: "play",
        world: 3,
        elapsed: 65,
        clock: 0,
        distance: 0,
        y: 0,
        vy: 0,
        last: null,
        landingTime: 0,
        invulnerable: 0,
        spawn: 1e6,
        fishSpawn: 1e6,
        obstacles: [],
        fishes: [],
        pawprints: [],
      });
      const initial = sampleRiverLife(0, 0),
        buffers = [
          initial.crocodiles,
          initial.fishes,
          initial.splashes,
          initial.mosquitoes,
          initial.frogs,
        ];
      const actors = scene.children.list.filter((child) =>
        child.name.startsWith("river-animal-"),
      );
      const identities = actors.slice(),
        seen = new Set(),
        cases = [];
      let maxLegacyMean = 0,
        maxPositionError = 0;
      function reference(draw) {
        c.fillStyle = "#7394ae";
        c.fillRect(0, 0, 960, 480);
        draw();
        return c.getImageData(0, 0, 960, 480).data;
      }
      for (const distance of [0, 8000])
        for (const phase of [5, 9, 14])
          for (const time of [
            0.02, 0.12, 0.65, 1.3, 1.62, 1.94, 7.12, 7.75, 8.52, 9, 13.62, 50.3,
          ]) {
            Object.assign(game, {
              distance,
              elapsed: 60 + phase,
              clock: time,
              last: null,
            });
            phaserGame.step(0, 0);
            const dark = dayCycle.sample(game.elapsed).dark;
            const old = reference(() => legacy(dark, time, distance));
            const current = reference(() => riverLife(dark, time, distance));
            let legacyDelta = 0;
            for (let i = 0; i < old.length; i++)
              legacyDelta += Math.abs(old[i] - current[i]);
            maxLegacyMean = Math.max(maxLegacyMean, legacyDelta / old.length);
            const pixels = new Uint8Array(960 * 480 * 4);
            gl.readPixels(0, 0, 960, 480, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
            let sum = 0,
              maskDelta = 0,
              maskCount = 0;
            for (let y = 295; y < 480; y++)
              for (let x = 0; x < 960; x++) {
                const a = (y * 960 + x) * 4,
                  b = ((479 - y) * 960 + x) * 4;
                const masked =
                  old[a] !== 115 ||
                  old[a + 1] !== 148 ||
                  old[a + 2] !== 174 ||
                  pixels[b] !== 115 ||
                  pixels[b + 1] !== 148 ||
                  pixels[b + 2] !== 174;
                for (let k = 0; k < 3; k++) {
                  const delta = Math.abs(old[a + k] - pixels[b + k]);
                  sum += delta;
                  if (masked) {
                    maskDelta += delta;
                    maskCount++;
                  }
                }
              }
            cases.push({
              distance,
              phase,
              time,
              mean: sum / (960 * 185 * 3),
              maskedMean: maskCount ? maskDelta / maskCount : 0,
            });
            const motion = sampleRiverLife(time, distance);
            for (const actor of actors) if (actor.visible) seen.add(actor.name);
            motion.fishes.forEach((point, i) => {
              const sprite = scene.children.getByName(
                `river-animal-jumping-fish-${i}`,
              );
              maxPositionError = Math.max(
                maxPositionError,
                Math.abs(point.x - sprite.x),
                Math.abs(point.y - sprite.y),
                Math.abs(point.rotation - sprite.rotation),
              );
            });
          }
      const textures = phaserGame.textures
        .getTextureKeys()
        .filter((key) => key.startsWith("river-life-"));
      const imageSources = textures.every(
        (key) =>
          phaserGame.textures.get(key).source[0].image instanceof
          HTMLImageElement,
      );
      const pixels = textures.reduce((sum, key) => {
        const source = phaserGame.textures.get(key).source[0];
        return sum + source.width * source.height;
      }, 0);
      const size = Math.max(
        ...textures.flatMap((key) => {
          const source = phaserGame.textures.get(key).source[0];
          return [source.width, source.height];
        }),
      );
      const before = JSON.stringify([game.obstacles, game.fishes]);
      scene.riverAnimals.sync(true);
      const unchanged =
        before === JSON.stringify([game.obstacles, game.fishes]);
      const finalFrame = sampleRiverLife(game.clock, game.distance);
      const buffersStable = buffers.every(
        (buffer, i) =>
          buffer ===
          [
            finalFrame.crocodiles,
            finalFrame.fishes,
            finalFrame.splashes,
            finalFrame.mosquitoes,
            finalFrame.frogs,
          ][i],
      );
      const currentActors = scene.children.list.filter((child) =>
        child.name.startsWith("river-animal-"),
      );
      Object.assign(game, { world: 0, elapsed: 0, last: null });
      phaserGame.step(0, 0);
      return {
        cases,
        maxLegacyMean,
        maxPositionError,
        imageSources,
        textures: textures.length,
        pixels,
        size,
        count: actors.length,
        reused: identities.every((actor, i) => actor === currentActors[i]),
        noBodies: actors.every((actor) => !actor.body),
        hidden: actors.every((actor) => !actor.visible),
        unchanged,
        buffersStable,
        seen: [...seen],
        error: gl.getError(),
      };
    });
    assert.ok(
      result.maxLegacyMean < 0.02,
      "Canvas matches frozen legacy: " + result.maxLegacyMean,
    );
    for (const sample of result.cases)
      assert.ok(
        sample.mean < 0.3 && sample.maskedMean < 15,
        JSON.stringify(sample),
      );
    assert.equal(result.count, 29);
    assert.equal(result.textures, 9);
    assert.ok(
      result.imageSources && result.pixels < 1.1e6 && result.size <= 2048,
    );
    assert.ok(
      result.noBodies &&
        result.unchanged &&
        result.reused &&
        result.buffersStable &&
        result.hidden,
    );
    assert.ok(result.maxPositionError < 1e-9);
    for (const name of [
      "jumping-fish-0",
      "jumping-fish-1",
      "fish-takeoff-0",
      "fish-landing-0",
      "crocodile-0",
      "frog-0",
      "frog-1",
    ])
      assert.ok(
        result.seen.includes("river-animal-" + name),
        "Fixture exercises " + name,
      );
    assert.equal(result.error, 0);
    assert.deepEqual(errors, []);
    console.log(
      "PASS: 72 river animal comparisons, frozen legacy motion/art, preloaded PNG atlases under 4.4MB, 29 reused decorative actors, no colliders",
    );
  } finally {
    await page.close();
  }
};
