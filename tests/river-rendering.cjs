const assert = require("node:assert/strict");

module.exports = async function checkRiverRendering(page) {
  const counts = await page.evaluate(async () => {
    const { game, frame } = window.api;
    const { c } = await import("/src/graphics.ts");
    Object.assign(game, {
      state: "play",
      world: 3,
      elapsed: 224,
      clock: 100,
      distance: 35000,
      last: null,
      speed: 1288,
      y: 0,
      vy: 0,
      spawn: 1e6,
      fishSpawn: 1e6,
      invulnerable: 0,
      fishes: [],
      obstacles: [0, 1, 2].map((variant) => ({
        type: "riverWood",
        x: 500 + variant * 220,
        h: 55,
        w: 18,
        variant,
      })),
    });
    const originalStroke = c.stroke,
      originalEllipse = c.ellipse;
    let strokes = 0,
      ellipses = 0;
    c.stroke = function (...args) {
      strokes++;
      return originalStroke.apply(this, args);
    };
    c.ellipse = function (...args) {
      ellipses++;
      return originalEllipse.apply(this, args);
    };
    try {
      frame(0);
    } finally {
      c.stroke = originalStroke;
      c.ellipse = originalEllipse;
    }
    return { strokes, ellipses };
  });
  // Fixed night scene: the original renderer used 919 strokes and 139 ellipses.
  // Operation budgets are deterministic and do not depend on the runner's FPS.
  assert.ok(
    counts.strokes < 850,
    `Batch grass strokes: ${JSON.stringify(counts)}`,
  );
  assert.ok(
    counts.ellipses < 110,
    `Reuse cached tree geometry: ${JSON.stringify(counts)}`,
  );
};
