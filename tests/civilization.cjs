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
    assert.equal(await page.locator("#level-picker").isVisible(), false);
    await page.locator("#jump").click();
    const result = await page.evaluate(async () => {
      const { game } = await import("/src/state.ts");
      const engine = await import("/src/game.ts");
      const { civilization, sampleCivilization } =
        await import("/src/civilization.ts");
      const { canvas, c } = await import("/src/graphics.ts");
      const startingLives = game.lives;
      game.lives = 8;
      game.fishes = [{ x: 140, h: 30 }];
      engine.update(0);
      const healedLives = game.lives;
      game.fishes = [{ x: 140, h: 30 }];
      engine.update(0);
      const cappedLives = game.lives;
      const samples = [0, 60, 120, 180, 240, 300].map(sampleCivilization);
      civilization.elapsed = 310;
      game.elapsed = 310;
      game.world = 5;
      game.obstacles = [];
      game.last = 0;
      engine.frame(0);
      const pixels = c.getImageData(0, 0, canvas.width, canvas.height).data;
      let colorfulWorld = 0,
        colorfulCat = 0;
      for (let y = 0; y < 480; y++)
        for (let x = 0; x < 960; x++) {
          const i = (y * 960 + x) * 4;
          const spread =
            Math.max(pixels[i], pixels[i + 1], pixels[i + 2]) -
            Math.min(pixels[i], pixels[i + 1], pixels[i + 2]);
          if (spread > 3) {
            if (x > 60 && x < 190 && y > 280 && y < 390) colorfulCat++;
            else colorfulWorld++;
          }
        }
      game.state = "transition";
      game.transitionTime = 0;
      engine.frame(25);
      const paused = civilization.elapsed;
      game.state = "play";
      civilization.elapsed = 359.99;
      game.elapsed = 359.99;
      engine.update(0.02);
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
      engine.jump();
      const restarted = [game.state, game.world, civilization.elapsed];
      return {
        startingLives,
        healedLives,
        cappedLives,
        samples,
        colorfulWorld,
        colorfulCat,
        paused,
        finalState,
        blockedRestart,
        finalPixel,
        restarted,
      };
    });
    assert.deepEqual(
      [result.startingLives, result.healedLives, result.cappedLives],
      [9, 9, 9],
    );
    assert.equal(result.samples[0].saturation, 1.18);
    assert.equal(result.samples[5].saturation, 0);
    assert.ok(
      result.samples.every(
        (sample, i, all) => !i || sample.saturation <= all[i - 1].saturation,
      ),
    );
    assert.equal(
      result.colorfulWorld,
      0,
      "war world and HUD must be grayscale",
    );
    assert.ok(
      result.colorfulCat > 500,
      "cat must remain colorful in the grayscale scene",
    );
    assert.equal(result.paused, 310, "story time pauses during transitions");
    assert.deepEqual(result.finalState, ["ending", 5, 360, true]);
    assert.equal(result.blockedRestart, "ending");
    assert.deepEqual(result.finalPixel, [0, 0, 0, 255]);
    assert.deepEqual(result.restarted, ["play", 0, 0]);
    await page.locator("#menu").click();
    await page.locator("#game-mode").selectOption("classic");
    assert.equal(await page.locator("#level-picker").isVisible(), true);
    await page.locator("#starting-level").selectOption("5");
    await page.locator("#jump").click();
    const classic = await page.evaluate(async () => {
      const { game } = await import("/src/state.ts");
      const { update } = await import("/src/game.ts");
      const { civilization } = await import("/src/civilization.ts");
      game.elapsed = 359.99;
      update(0.02);
      return [civilization.enabled, game.state, game.world, game.lives];
    });
    assert.deepEqual(classic, [false, "transition", 0, 3]);
    assert.deepEqual(errors, []);
    console.log(
      "PASS: story progression, grayscale world, colored cat, paused transitions, finite silent ending, restart, classic mode unchanged.",
    );
  } finally {
    await page.close();
  }
};
