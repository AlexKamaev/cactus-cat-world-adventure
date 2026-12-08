const assert = require("node:assert/strict");

module.exports = async function checkVisualRegressions(page) {
  const result = await page.evaluate(async () => {
    const { cat } = await import("/src/sprites.ts");
    const { catSkins } = await import("/src/cat-skins.ts");
    const { c } = await import("/src/graphics.ts");
    const { game, city, frame } = window.api;
    Object.assign(game, {
      state: "play",
      y: 100,
      vy: 0,
      landingTime: 0,
      invulnerable: 0,
    });
    const pawSamples = catSkins.map((skin) => {
      game.skin = skin.id;
      c.fillStyle = "white";
      c.fillRect(0, 0, 960, 480);
      cat();
      const pixels = c.getImageData(113, 272, 40, 10).data;
      const rgb = (color) =>
        color
          .slice(1)
          .match(/../g)
          .map((n) => parseInt(n, 16));
      const paw = rgb(skin.paws),
        stripe = rgb(skin.stripes),
        fur = rgb(skin.fur);
      let visible = 0,
        outline = 0;
      for (let i = 0; i < pixels.length; i += 4) {
        if (paw.every((v, j) => pixels[i + j] === v)) visible++;
        if (stripe.every((v, j) => pixels[i + j] === v)) outline++;
      }
      const body = Array.from(c.getImageData(133, 258, 1, 1).data).slice(0, 3);
      return { id: skin.id, visible, outline, body, fur };
    });
    game.skin = "ginger";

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
    const drawnText = [];
    const fillText = c.fillText;
    c.fillText = function (text, ...args) {
      drawnText.push(String(text));
      return fillText.call(this, text, ...args);
    };
    try {
      frame(0);
    } finally {
      c.fillText = fillText;
    }
    const overlap = Array.from(c.getImageData(140, 375, 1, 1).data);

    city.reset();
    c.fillStyle = "black";
    c.fillRect(0, 0, 480, 480);
    c.fillStyle = "white";
    c.fillRect(480, 0, 480, 480);
    city.haze(0, 25, true);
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
    city.reset();
    c.clearRect(0, 0, 960, 480);
    city.foreground(0, 2.7, 0);
    const daySecondCar = c.getImageData(430, 430, 1, 1).data[3];
    c.clearRect(0, 0, 960, 480);
    city.foreground(1, 2.7, 0);
    const nightSecondCar = c.getImageData(430, 430, 1, 1).data[3];
    const nightFirstCar = c.getImageData(140, 400, 1, 1).data[3];
    return {
      daySecondCar,
      nightSecondCar,
      nightFirstCar,
      pawSamples,
      overlap,
      contrast,
      visibleRat,
      smogLabel: drawnText.some((t) => t.includes("СМОГ")),
    };
  });
  assert.ok(
    result.pawSamples.every((p) => p.visible > 30 && p.outline === 0),
    `Tucked paws must be visible without outlines for every skin: ${JSON.stringify(result.pawSamples)}`,
  );
  for (const skin of result.pawSamples)
    assert.deepEqual(
      skin.body,
      skin.fur,
      `${skin.id}: body uses selected coat`,
    );
  assert.equal(result.smogLabel, false, "Smog label is hidden");
  assert.equal(result.daySecondCar, 255);
  assert.equal(result.nightSecondCar, 0, "Fewer cars are drawn at night");
  assert.equal(
    result.nightFirstCar,
    255,
    "Traffic continues in the remaining lane",
  );
  assert.ok(
    result.overlap[2] > result.overlap[0],
    `Car must cover cat at overlap: ${JSON.stringify(result)}`,
  );
  assert.ok(
    result.contrast.every((value) => value > 0.69 && value < 0.73),
    `Late smoke must preserve visibility at the 30% cap: ${JSON.stringify(result)}`,
  );
  assert.ok(
    result.visibleRat > 200,
    `A visible rat must appear at the start of the city: ${JSON.stringify(result)}`,
  );
};
