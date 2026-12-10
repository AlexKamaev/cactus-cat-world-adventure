const assert = require("node:assert/strict");
module.exports = async (browser, url) => {
  const page = await browser.newPage();
  try {
    await page.addInitScript(() =>
      performance.setResourceTimingBufferSize(2000),
    );
    await page.goto(url);
    await page.waitForFunction(
      () => document.querySelector("#game").dataset.renderer,
    );
    await page.waitForFunction(
      async () => {
        const { detailedTreeSource } =
          await import("/src/detailed-river-tree.ts");
        return Array.from(
          { length: 72 },
          (_, n) => !!detailedTreeSource(n % 24, Math.floor(n / 24)),
        ).every(Boolean);
      },
      null,
      { timeout: 15000 },
    );
    await page.waitForFunction(
      () =>
        performance
          .getEntriesByType("resource")
          .filter((e) => /generated\/cat\/.*\.png$/.test(e.name)).length === 5,
      null,
      { timeout: 15000 },
    );
    const result = await page.evaluate(async () => {
      const { game } = await import("/src/state.ts");
      const url = performance
        .getEntriesByType("resource")
        .find(
          (e) => new URL(e.name).pathname === "/src/phaser-runtime.ts",
        ).name;
      const { phaserGame } = await import(url);
      const textures = Object.keys(phaserGame.textures.list);
      const resources = performance
        .getEntriesByType("resource")
        .map((e) => e.name);
      return {
        state: game.state,
        treeTextures: textures.filter((k) => k.startsWith("river-gpu-tree:"))
          .length,
        coats: resources.filter((n) => /generated\/cat\/.*\.png$/.test(n))
          .length,
      };
    });
    assert.equal(result.state, "menu");
    assert.equal(
      result.treeTextures,
      0,
      "Menu prefetch must not upload the entire forest to GPU",
    );
    assert.equal(result.coats, 5, "All coat PNGs should be cached in the menu");
    console.log(
      "PASS: all 72 trees decoded and 5 coat PNGs cached in menu, no forest GPU uploads",
    );
  } finally {
    await page.close();
  }
};
