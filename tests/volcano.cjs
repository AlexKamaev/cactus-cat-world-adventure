const assert = require("node:assert/strict");
module.exports = async function checkVolcano(page) {
  const result = await page.evaluate(async () => {
    const { game, frame, weather, update } = window.api;
    const { obstacleSystem } = await import("/src/obstacles.ts");
    const { worldDefinitions } = await import("/src/config.ts");
    const { volcanoLife } = await import("/src/volcano-life.ts");
    const { c } = await import("/src/graphics.ts");
    const batFrames = [];
    const translate = c.translate;
    try {
      for (const time of [3, 4]) {
        const positions = [];
        c.translate = function (x, y) {
          if (y === 141 || y === 183) positions.push({ x, y });
          return translate.call(this, x, y);
        };
        volcanoLife(1, time, 0);
        batFrames.push(positions);
      }
    } finally {
      c.translate = translate;
    }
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
        elapsed: world * 20 + phase / 3,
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
      elapsed: world * 20 + 1,
      obstacles: [obstacles[0]],
      y: 0,
      vy: 0,
      lives: 3,
      invulnerable: 0,
    });
    update(0.01);
    const ashCalls = { strokes: 0, fills: 0 };
    const stroke = c.stroke,
      fill = c.fill;
    c.stroke = function (...args) {
      ashCalls.strokes++;
      return stroke.apply(this, args);
    };
    c.fill = function (...args) {
      ashCalls.fills++;
      return fill.apply(this, args);
    };
    try {
      const particles = weather.sample(1600, 100, 35000);
      weather.draw(c, world, false, particles, 1);
      weather.draw(c, world, true, particles, 1);
    } finally {
      c.stroke = stroke;
      c.fill = fill;
    }
    return {
      batFrames,
      ashCalls,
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
  assert.ok(
    result.ashCalls.strokes <= 6 && result.ashCalls.fills <= 6,
    `Batch ash at full density: ${JSON.stringify(result.ashCalls)}`,
  );
  assert.equal(result.batFrames[0].length, 2);
  assert.equal(result.batFrames[1].length, 2);
  for (let i = 0; i < 2; i++)
    assert.equal(
      result.batFrames[0][i].y,
      result.batFrames[1][i].y,
      "Bats fly at a fixed altitude",
    );
  assert.ok(
    result.batFrames[1][0].x > result.batFrames[0][0].x &&
      result.batFrames[1][1].x < result.batFrames[0][1].x,
    "Bats travel sideways in opposite directions",
  );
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
