const assert = require("node:assert/strict");
module.exports = async function checkVolcano(page) {
  const result = await page.evaluate(async () => {
    const { game, frame, weather, update } = window.api;
    const { obstacleSystem } = await import("/src/obstacles.ts");
    const { worldDefinitions } = await import("/src/config.ts");
    const world = worldDefinitions.findIndex((w) => w.id === "volcano");
    obstacleSystem.reset();
    const obstacles = Array.from({ length: 10 }, () =>
      obstacleSystem.create(world, 140),
    );
    const valid = obstacles.every(
      (o) =>
        o.type === "volcanic" &&
        o.w === (o.h < 60 ? 18 : 28) &&
        obstacleSystem.hitbox(o).maxY === o.h,
    );
    const counts = [320, 1600].map(
      (speed) => weather.sample(speed, 3, 100).count,
    );
    const decorative = [];
    for (const phase of [0, 26, 38, 44, 59]) {
      Object.assign(game, {
        state: "play",
        world,
        elapsed: world * 60 + phase,
        clock: 5 + phase,
        distance: 35000,
        y: 0,
        vy: 0,
        last: null,
        spawn: 1e6,
        fishSpawn: 1e6,
        obstacles: [],
        fishes: [],
        lives: 3,
        invulnerable: 0,
      });
      frame(0);
      decorative.push(
        game.obstacles.length === 0 &&
          game.fishes.length === 0 &&
          game.lives === 3,
      );
    }
    Object.assign(game, {
      elapsed: world * 60 + 1,
      obstacles: [obstacles[0]],
      y: 0,
      vy: 0,
      lives: 3,
      invulnerable: 0,
    });
    update(0.01);
    return {
      world,
      valid,
      counts,
      decorative,
      supports: weather.supports(world),
      lives: game.lives,
      variants: [...new Set(obstacles.map((o) => o.variant))],
    };
  });
  assert.equal(result.world, 4);
  assert.equal(result.valid, true);
  assert.equal(result.supports, true);
  assert.deepEqual(result.counts, [150, 560]);
  assert.equal(result.variants.length, 5);
  assert.ok(
    result.decorative.every(Boolean),
    "Volcano wildlife and scenery are decorative",
  );
  assert.equal(
    result.lives,
    2,
    "Volcanic obstacle uses shared collision rules",
  );
};
