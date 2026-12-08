const assert = require("node:assert/strict");

module.exports = async function checkRiver(page) {
  const result = await page.evaluate(async () => {
    const { weather, game, frame } = window.api;
    const { c } = await import("/src/graphics.ts");
    const start = weather.sample(320, 2, 100);
    const initial = { count: start.count, length: start.points[0].length };
    const fast = weather.sample(1600, 2, 100);
    const strongest = { count: fast.count, length: fast.points[0].length };
    const segments = [];
    const moveTo = c.moveTo,
      lineTo = c.lineTo;
    let from = null;
    c.moveTo = function (x, y) {
      from = [x, y];
      return moveTo.call(this, x, y);
    };
    c.lineTo = function (x, y) {
      if (from) segments.push([x - from[0], y - from[1]]);
      return lineTo.call(this, x, y);
    };
    try {
      weather.draw(c, 3, true, fast, 0);
    } finally {
      c.moveTo = moveTo;
      c.lineTo = lineTo;
    }
    const calls = [],
      draw = weather.draw;
    weather.draw = function (ctx, kind, foreground, state, dark) {
      calls.push({ kind, foreground, count: state?.count });
      return draw(ctx, kind, foreground, state, dark);
    };
    const backgroundsOnly = [];
    try {
      for (const clock of [0.6, 1.5, 6, 14, 41]) {
        Object.assign(game, {
          state: "play",
          world: 3,
          elapsed: 185,
          clock,
          distance: 0,
          y: 0,
          vy: 0,
          last: null,
          spawn: 1e6,
          fishSpawn: 1e6,
          obstacles: [],
          fishes: [],
          lives: 3,
        });
        frame(0);
        backgroundsOnly.push(
          game.obstacles.length === 0 &&
            game.fishes.length === 0 &&
            game.lives === 3,
        );
      }
    } finally {
      weather.draw = draw;
    }
    return {
      initial,
      strongest,
      segments,
      calls,
      backgroundsOnly,
      supports: [0, 1, 2, 3].map((world) => weather.supports(world)),
    };
  });
  assert.deepEqual(result.supports, [true, true, false, true]);
  assert.equal(result.initial.count, 150);
  assert.equal(result.strongest.count, 560);
  assert.ok(result.strongest.length > result.initial.length);
  assert.ok(
    result.segments.length > 0 &&
      result.segments.every(
        ([dx, dy]) => dy < 0 && Math.abs(dy) > Math.abs(dx) * 3,
      ),
    "Rain trails point upward from descending drops",
  );
  assert.ok(
    result.calls.length === 10 &&
      result.calls.every((call) => call.kind === 3 && call.count >= 150),
    "River engine supplies shared weather to both layers",
  );
  assert.ok(
    result.backgroundsOnly.every(Boolean),
    "Fish, crocodiles, splashes and insects are decorative",
  );
};
