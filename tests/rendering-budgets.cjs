const assert = require("node:assert/strict");

module.exports = async function checkRenderingCaches(page) {
  const results = await page.evaluate(async () => {
    const { game, frame, city } = window.api;
    const { c } = await import("/src/graphics.ts");
    const rows = [];
    const { worldDefinitions } = await import("/src/config.ts");
    for (const world of worldDefinitions.keys()) {
      city.reset();
      Object.assign(game, {
        state: "play",
        world,
        elapsed: world * 20 + 14,
        clock: 100,
        distance: 35000,
        last: null,
        y: 0,
        vy: 0,
        spawn: 1e6,
        fishSpawn: 1e6,
        obstacles: [],
        fishes: [],
        lives: 3,
      });
      frame(0);
      const original = c.createLinearGradient;
      let gradients = 0;
      c.createLinearGradient = function (...args) {
        gradients++;
        return original.apply(this, args);
      };
      try {
        frame(0);
      } finally {
        c.createLinearGradient = original;
      }
      rows.push({ world, gradients });
    }
    return rows;
  });
  for (const row of results)
    assert.equal(
      row.gradients,
      0,
      `World ${row.world}: reuse gradients when lighting is unchanged`,
    );
};
