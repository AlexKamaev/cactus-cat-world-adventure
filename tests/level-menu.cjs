const assert = require("node:assert/strict");

module.exports = async function checkLevelMenu(browser, url) {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
  });
  try {
    await page.addInitScript(() => {
      window.requestAnimationFrame = () => 1;
    });
    await page.goto(url);
    const levelSeconds = await page.evaluate(
      async () => (await import("/src/config.ts")).LEVEL_SECONDS,
    );
    const worldCount = await page.locator("#starting-level option").count();
    assert.equal(worldCount, 6);
    for (let world = 0; world < worldCount; world++) {
      await page.goto(url);
      await page.locator("#starting-level").selectOption(String(world));
      const readState = () =>
        page.evaluate(async () => {
          const { game } = await import("/src/state.ts");
          return [game.state, game.world, game.elapsed, game.lives, game.score];
        });
      assert.deepEqual(await readState(), [
        "menu",
        world,
        world * levelSeconds,
        3,
        0,
      ]);
      assert.ok(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      );
      if (world === 1) {
        await page.locator("#starting-level").blur();
        await page.keyboard.press("Space");
      } else if (world === 2) await page.locator("canvas").tap();
      else await page.locator("#jump").tap();
      assert.deepEqual(await readState(), [
        "play",
        world,
        world * levelSeconds,
        3,
        0,
      ]);
      assert.equal(await page.locator("#level-picker").isVisible(), false);
      await page.evaluate(async () => {
        const { game } = await import("/src/state.ts");
        const { update } = await import("/src/game.ts");
        game.elapsed += (await import("/src/config.ts")).LEVEL_SECONDS - 0.01;
        update(0.02);
      });
      assert.deepEqual((await readState()).slice(0, 3), [
        "transition",
        (world + 1) % worldCount,
        (world + 1) * levelSeconds,
      ]);
    }
    for (const skin of ["ginger", "gray", "black", "white", "silver"]) {
      await page.goto(url);
      assert.equal(await page.locator("#cat-skin option").count(), 5);
      await page.locator("#cat-skin").selectOption(skin);
      await page.locator("#starting-level").selectOption("2");
      assert.equal(
        await page.evaluate(
          async () => (await import("/src/state.ts")).game.skin,
        ),
        skin,
      );
      await page.locator("#jump").tap();
      assert.equal(await page.locator("#skin-picker").isVisible(), false);
      await page.evaluate(async () => {
        const { game } = await import("/src/state.ts");
        const { update } = await import("/src/game.ts");
        game.elapsed =
          3 * (await import("/src/config.ts")).LEVEL_SECONDS - 0.01;
        update(0.02);
      });
      assert.equal(
        await page.evaluate(
          async () => (await import("/src/state.ts")).game.skin,
        ),
        skin,
      );
    }
  } finally {
    await page.close();
  }
};
