const assert = require("node:assert/strict");

module.exports = async function checkVisualRegressions(page) {
  const result = await page.evaluate(async () => {
    const { cat } = await import("/src/sprites.ts");
    const { c } = await import("/src/graphics.ts");
    const { game, city, frame } = window.api;
    Object.assign(game, {
      state: "play",
      y: 100,
      vy: 0,
      landingTime: 0,
      invulnerable: 0,
    });
    c.fillStyle = "white";
    c.fillRect(0, 0, 960, 480);
    cat();
    const paws = c.getImageData(113, 272, 40, 10).data;
    let pawOutline = 0;
    for (let i = 0; i < paws.length; i += 4)
      if (paws[i] < 190 && paws[i + 1] < 110 && paws[i + 2] < 65) pawOutline++;

    city.reset();
    Object.assign(game, {
      world: 2,
      elapsed: 120,
      clock: 2.7,
      distance: 0,
      y: 0,
      vy: 0,
      last: null,
      spawn: 1e6,
      fishSpawn: 1e6,
      obstacles: [],
      fishes: [],
    });
    frame(0);
    const overlap = Array.from(c.getImageData(140, 375, 1, 1).data);

    city.reset();
    c.fillStyle = "black";
    c.fillRect(0, 0, 480, 480);
    c.fillStyle = "white";
    c.fillRect(480, 0, 480, 480);
    city.haze(0, 59, true);
    const contrast = [40, 240, 450].map((y) => {
      const left = c.getImageData(200, y, 1, 1).data;
      const right = c.getImageData(700, y, 1, 1).data;
      return (
        Math.max(...[0, 1, 2].map((i) => Math.abs(right[i] - left[i]))) / 255
      );
    });
    c.clearRect(0, 0, 960, 480);
    city.rats(0, 0);
    const ratPixels = c.getImageData(550, 448, 110, 32).data;
    let visibleRat = 0;
    for (let i = 3; i < ratPixels.length; i += 4)
      if (ratPixels[i] > 128) visibleRat++;
    return { pawOutline, overlap, contrast, visibleRat };
  });
  assert.ok(
    result.pawOutline > 30,
    `Tucked paws need visible outlines: ${JSON.stringify(result)}`,
  );
  assert.ok(
    result.overlap[2] > result.overlap[0],
    `Car must cover cat at overlap: ${JSON.stringify(result)}`,
  );
  assert.ok(
    result.contrast.every((value) => value < 0.08),
    `Late smoke must obscure the whole map: ${JSON.stringify(result)}`,
  );
  assert.ok(
    result.visibleRat > 200,
    `A visible rat must appear at the start of the city: ${JSON.stringify(result)}`,
  );
};
