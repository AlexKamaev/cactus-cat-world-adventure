const assert = require("node:assert/strict");

module.exports = async function checkCivilization(browser, url) {
  const page = await browser.newPage();
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.addInitScript(() => {
    window.requestAnimationFrame = () => 1;
    const NativeAudio = window.Audio;
    window.Audio = function (src) {
      const track = new NativeAudio(src);
      window.storyTrack = track;
      return track;
    };
  });
  try {
    await page.goto(url);
    await page.locator("#game-mode").selectOption("story");
    assert.equal(await page.locator("#level-picker").isVisible(), true);
    assert.equal(await page.locator("#epoch-picker").isVisible(), true);
    await page.locator("#jump").click();
    const result = await page.evaluate(async () => {
      const { game } = await import("/src/state.ts");
      const engine = await import("/src/game.ts");
      const {
        civilization,
        sampleCivilization,
        EPOCH_SECONDS,
        WORLD_SECONDS,
        STORY_DURATION,
      } = await import("/src/civilization.ts");
      const { canvas, c } = await import("/src/graphics.ts");
      const { city } = await import("/src/city.ts");
      const startingLives = game.lives;
      game.obstacles = [{ x: 140, h: 55, w: 18, variant: 0 }];
      engine.update(0);
      const immortalCollision = [
        game.lives,
        game.state,
        game.invulnerable,
        game.obstacles.length,
      ];
      game.invulnerable = 0;
      game.lives = 8;
      game.fishes = [{ x: 140, h: 30 }];
      engine.update(0);
      const healedLives = game.lives;
      game.fishes = [{ x: 140, h: 30 }];
      engine.update(0);
      const cappedLives = game.lives;
      const samples = Array.from({ length: 6 }, (_, i) =>
        sampleCivilization(i * EPOCH_SECONDS + 30),
      );
      // Render all 36 world/epoch combinations, checking actual traffic calls as well as policy.
      const combinations = [];
      const nativeForeground = city.foreground;
      const nativeText = c.fillText;
      let trafficDraws = 0,
        textDraws = 0;
      city.foreground = (...args) => {
        trafficDraws++;
        return nativeForeground(...args);
      };
      c.fillText = (...args) => {
        textDraws++;
        return nativeText.apply(c, args);
      };
      try {
        for (let epoch = 0; epoch < 6; epoch++)
          for (let world = 0; world < 6; world++) {
            civilization.elapsed =
              epoch * EPOCH_SECONDS + world * WORLD_SECONDS + WORLD_SECONDS / 2;
            game.elapsed = civilization.elapsed;
            game.world = world;
            game.state = "play";
            game.obstacles = [];
            game.fishes = [];
            game.last = 0;
            const before = trafficDraws;
            engine.frame(0);
            combinations.push({ epoch, world, traffic: trafficDraws - before });
          }
      } finally {
        city.foreground = nativeForeground;
        c.fillText = nativeText;
      }
      // In the end epoch, only the cat and the four explosion regions may contain color.
      civilization.elapsed =
        5 * EPOCH_SECONDS + 5 * WORLD_SECONDS + WORLD_SECONDS / 2;
      game.elapsed = civilization.elapsed;
      game.world = 5;
      game.clock = 10;
      game.last = 0;
      engine.frame(0);
      const pixels = c.getImageData(0, 0, canvas.width, canvas.height).data;
      let colorfulWorld = 0,
        colorfulCat = 0,
        colorfulExplosions = 0;
      for (let y = 0; y < 480; y++)
        for (let x = 0; x < 960; x++) {
          const i = (y * 960 + x) * 4;
          const spread =
            Math.max(pixels[i], pixels[i + 1], pixels[i + 2]) -
            Math.min(pixels[i], pixels[i + 1], pixels[i + 2]);
          if (spread > 3) {
            if (x > 60 && x < 190 && y > 280 && y < 390) colorfulCat++;
            else if (x >= 225 && y >= 220 && y < 380) colorfulExplosions++;
            else colorfulWorld++;
          }
        }
      game.state = "transition";
      game.transitionTime = 0;
      engine.frame(25);
      const paused = civilization.elapsed;
      // Cross each world boundary, including all five epoch boundaries.
      const boundaries = [];
      for (let slot = 0; slot < 36; slot++) {
        game.state = "play";
        game.world = slot % 6;
        civilization.elapsed = (slot + 1) * WORLD_SECONDS - 0.01;
        game.elapsed = civilization.elapsed;
        engine.update(0.02);
        boundaries.push([game.state, game.world, civilization.current.chapter]);
      }
      const finalState = [
        game.state,
        game.world,
        civilization.elapsed,
        window.storyTrack.paused,
      ];
      engine.jump();
      const blockedRestart = game.state;
      civilization.endingTime = 5;
      engine.frame(50);
      const finalPixel = [...c.getImageData(10, 10, 1, 1).data];
      civilization.endingTime = 8;
      engine.frame(75);
      const distance = game.distance;
      engine.jump();
      engine.frame(100);
      const epilogue = [
        game.state,
        game.speed,
        game.y,
        game.vy,
        game.obstacles.length,
        game.fishes.length,
        game.distance - distance,
        window.storyTrack.paused,
      ];
      return {
        startingLives,
        immortalCollision,
        healedLives,
        cappedLives,
        samples,
        combinations,
        textDraws,
        colorfulWorld,
        colorfulCat,
        colorfulExplosions,
        paused,
        boundaries,
        finalState,
        blockedRestart,
        finalPixel,
        epilogue,
        duration: STORY_DURATION,
      };
    });
    assert.deepEqual(
      [result.startingLives, result.healedLives, result.cappedLives],
      [9, 9, 9],
    );
    assert.deepEqual(result.immortalCollision, [9, "play", 1.5, 0]);
    assert.equal(result.samples[0].saturation, 1.18);
    assert.equal(result.samples[5].saturation, 0);
    assert.equal(result.duration, 720);
    for (const sample of result.samples.slice(0, 3)) {
      assert.equal(sample.pollution, 0);
      assert.equal(sample.industry, 0);
      assert.equal(sample.traffic, false);
      assert.equal(sample.aircraft, false);
      assert.equal(sample.satellites, false);
    }
    assert.equal(result.samples[0].settlement, 0);
    assert.equal(result.samples[0].cabins, false);
    assert.equal(result.samples[0].ships, false);
    assert.equal(result.samples[0].lighthouse, false);
    assert.equal(result.samples[0].pyramids, "absent");
    assert.deepEqual(
      result.samples.map((s) => s.pyramids),
      ["absent", "construction", "intact", "crumbling", "ruins", "ruins"],
    );
    assert.equal(result.samples[3].cabins, false);
    assert.equal(result.samples[3].modernHomes, true);
    assert.equal(result.samples[3].oil, 0);
    assert.equal(result.samples[4].oil, 1);
    assert.equal(result.samples[4].skyscrapers, true);
    assert.ok(result.samples[4].pollution > 0);
    assert.equal(result.combinations.length, 36);
    for (const item of result.combinations)
      assert.equal(item.traffic, item.world === 2 && item.epoch >= 4 ? 1 : 0);
    assert.equal(result.textDraws, 0);
    assert.equal(
      result.colorfulWorld,
      0,
      "only cat and explosions keep color in the end epoch",
    );
    assert.ok(result.colorfulCat > 500);
    assert.ok(result.colorfulExplosions > 500);
    assert.equal(result.paused, 710);
    for (let slot = 0; slot < 35; slot++)
      assert.deepEqual(result.boundaries[slot], [
        "transition",
        (slot + 1) % 6,
        Math.floor((slot + 1) / 6),
      ]);
    assert.deepEqual(result.finalState, ["ending", 5, 720, true]);
    assert.equal(result.blockedRestart, "ending");
    assert.deepEqual(result.finalPixel, [0, 0, 0, 255]);
    assert.deepEqual(result.epilogue.slice(0, 6), ["epilogue", 42, 0, 0, 0, 0]);
    assert.ok(Math.abs(result.epilogue[6] - 1.05) < 0.0001);
    assert.equal(result.epilogue[7], true);
    await page.locator("#menu").click();
    // Every epoch/world combination can be selected, previewed and started directly.
    for (let epoch = 0; epoch < 6; epoch++)
      for (let world = 0; world < 6; world++) {
        await page.locator("#starting-epoch").selectOption(String(epoch));
        await page.locator("#starting-level").selectOption(String(world));
        const expected = epoch * 120 + world * 20;
        const preview = await page.evaluate(async () => {
          const { game } = await import("/src/state.ts");
          const { civilization } = await import("/src/civilization.ts");
          return [game.world, game.elapsed, civilization.current.chapter];
        });
        assert.deepEqual(preview, [world, expected, epoch]);
        await page.locator("#jump").click();
        assert.equal(await page.locator("#epoch-picker").isVisible(), false);
        const started = await page.evaluate(async () => {
          const { game } = await import("/src/state.ts");
          const { civilization } = await import("/src/civilization.ts");
          return [
            game.state,
            game.world,
            game.elapsed,
            civilization.elapsed,
            game.lives,
          ];
        });
        assert.deepEqual(started, ["play", world, expected, expected, 9]);
        await page.locator("#menu").click();
      }
    await page.locator("#game-mode").selectOption("classic");
    assert.equal(await page.locator("#epoch-picker").isVisible(), false);
    assert.equal(await page.locator("#level-picker").isVisible(), true);
    await page.locator("#starting-level").selectOption("5");
    await page.locator("#jump").click();
    const classic = await page.evaluate(async () => {
      const { game } = await import("/src/state.ts");
      const { update } = await import("/src/game.ts");
      const { civilization } = await import("/src/civilization.ts");
      game.elapsed = 119.99;
      update(0.02);
      return [civilization.enabled, game.state, game.world, game.lives];
    });
    assert.deepEqual(classic, [false, "transition", 0, 3]);
    assert.deepEqual(errors, []);
    console.log(
      "PASS: 36 world/epoch combinations, clean early epochs, gated traffic, staged pyramids, colored cat/explosions, nine lives, nuclear cutscene, peaceful cemetery walk, no text, classic mode unchanged.",
    );
  } finally {
    await page.close();
  }
};
