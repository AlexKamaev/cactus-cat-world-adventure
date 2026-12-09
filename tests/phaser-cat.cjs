const assert = require("node:assert/strict");
module.exports = async function checkPhaserCat(browser, url) {
  const page = await browser.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.addInitScript(() => (window.requestAnimationFrame = () => 1));
  try {
    await page.goto(url);
    const result = await page.evaluate(async () => {
      const { phaserGame, runtimeReady } =
        await import("/src/phaser-runtime.ts");
      const { game } = await import("/src/state.ts");
      const { catSkins } = await import("/src/cat-skins.ts");
      const { civilization } = await import("/src/civilization.ts");
      const { city } = await import("/src/city.ts");
      const { c } = await import("/src/graphics.ts");
      await runtimeReady;
      phaserGame.loop.stop();
      const scene = phaserGame.scene.getScene("world"),
        hero = scene.children.getByName("cat");
      const layers = scene.children
        .getChildren()
        .filter((item) => item !== hero);
      const flags = layers.map((item) => item.renderFlags);
      layers.forEach((item) => (item.renderFlags = 0));
      civilization.enabled = false;
      Object.assign(game, {
        state: "play",
        world: 0,
        elapsed: 0,
        clock: 0,
        distance: 0,
        y: 100,
        vy: 0,
        last: 0,
        landingTime: 0,
        invulnerable: 0,
        obstacles: [],
        fishes: [],
        spawn: 100,
        fishSpawn: 100,
      });
      const samples = [];
      for (const skin of catSkins) {
        game.skin = skin.id;
        await hero.ready();
        c.clearRect(0, 0, 960, 480);
        phaserGame.step(0, 0);
        const rgb = (color) =>
          color
            .slice(1)
            .match(/../g)
            .map((n) => parseInt(n, 16));
        const data = c.getImageData(113, 272, 40, 10).data,
          paw = rgb(skin.paws),
          stripe = rgb(skin.stripes);
        let paws = 0,
          outlines = 0;
        for (let i = 0; i < data.length; i += 4) {
          if (paw.every((v, j) => data[i + j] === v)) paws++;
          if (stripe.every((v, j) => data[i + j] === v)) outlines++;
        }
        samples.push({
          skin: skin.id,
          paws,
          outlines,
          body: [...c.getImageData(133, 258, 1, 1).data].slice(0, 3),
          fur: rgb(skin.fur),
          atlases: phaserGame.textures
            .getTextureKeys()
            .filter((key) => key.startsWith("cat-atlas-")).length,
        });
      }
      const pngSource =
        hero.texture.getSourceImage() instanceof HTMLImageElement;
      game.skin = "gray";
      hero.sync();
      const keptVisible =
        hero.visible && hero.texture.key === "cat-atlas-silver";
      game.skin = "black";
      hero.sync();
      game.skin = "white";
      hero.sync();
      await hero.ready();
      const rapidCoat = hero.texture.key;
      const rapidCache = phaserGame.textures
        .getTextureKeys()
        .filter((key) => key.startsWith("cat-atlas-")).length;
      const dimensions = [
        hero.texture.getSourceImage().width,
        hero.texture.getSourceImage().height,
      ];
      game.skin = "ginger";
      await hero.ready();
      game.y = game.vy = 0;
      const run = [];
      for (let i = 0; i < 16; i++) {
        game.clock = ((i / 16) * Math.PI * 2 * 20) / game.speed;
        phaserGame.step(0, 0);
        run.push(hero.frame.name);
      }
      const texture = hero.texture;
      let vectors = 0,
        images = 0;
      const ellipse = c.ellipse,
        drawImage = c.drawImage;
      c.ellipse = function (...args) {
        vectors++;
        return ellipse.apply(c, args);
      };
      c.drawImage = function (...args) {
        images++;
        return drawImage.apply(c, args);
      };
      try {
        phaserGame.step(0, 0);
      } finally {
        c.ellipse = ellipse;
        c.drawImage = drawImage;
      }
      const reused = texture === hero.texture;
      game.y = 100;
      game.vy = 200;
      phaserGame.step(0, 0);
      const rising = hero.frame.name;
      game.vy = -200;
      phaserGame.step(0, 0);
      const falling = hero.frame.name;
      game.y = game.vy = 0;
      game.landingTime = 0.09;
      phaserGame.step(0, 0);
      const landing = hero.frame.name;
      game.landingTime = 0;
      game.invulnerable = 0.2;
      phaserGame.step(0, 0);
      const blink = hero.alpha;
      game.invulnerable = 0;
      game.state = "epilogue";
      game.speed = 42;
      phaserGame.step(0, 0);
      const walking = hero.frame.name;
      layers.forEach((item, i) => (item.renderFlags = flags[i]));
      Object.assign(game, {
        state: "play",
        world: 2,
        elapsed: 40,
        clock: 2.7,
        distance: 0,
        last: 0,
      });
      city.reset();
      phaserGame.step(0, 0);
      const overlap = [...c.getImageData(140, 375, 1, 1).data];
      civilization.enabled = true;
      civilization.elapsed = 705;
      Object.assign(game, { world: 5, elapsed: 705, clock: 10, last: 0 });
      phaserGame.step(0, 0);
      const colorfulBody = [...c.getImageData(133, 358, 1, 1).data];
      const sky = c.getImageData(500, 100, 1, 1).data;
      const children = scene.children
        .getChildren()
        .map((item) => [item.type, item.depth]);
      return {
        type: hero.type,
        pngSource,
        keptVisible,
        rapidCoat,
        rapidCache,
        samples,
        dimensions,
        run,
        reused,
        vectors,
        images,
        rising,
        falling,
        landing,
        blink,
        walking,
        overlap,
        colorfulBody,
        sky: [...sky],
        children,
      };
    });
    assert.equal(result.type, "Sprite");
    assert.ok(result.pngSource && result.keptVisible);
    assert.equal(result.rapidCoat, "cat-atlas-white");
    assert.equal(result.rapidCache, 1);
    for (const sample of result.samples) {
      assert.ok(sample.paws > 30, JSON.stringify(sample));
      assert.equal(sample.outlines, 0);
      assert.deepEqual(sample.body, sample.fur);
      assert.equal(sample.atlases, 1);
    }
    assert.deepEqual(result.dimensions, [2048, 1120]);
    assert.equal(new Set(result.run).size, 16);
    assert.equal(result.reused, true);
    assert.equal(result.vectors, 0);
    assert.equal(result.images, 1);
    assert.equal(result.rising, "rise");
    assert.equal(result.falling, "fall");
    assert.equal(result.landing, "land-3");
    assert.equal(result.blink, 0.3);
    assert.ok(result.walking.startsWith("walk-"));
    assert.ok(
      result.overlap[2] > result.overlap[0],
      "foreground cars cover the native Sprite",
    );
    assert.ok(
      result.colorfulBody[0] - result.colorfulBody[2] > 50,
      "cat stays colorful in the grayscale world",
    );
    assert.equal(result.sky[0], result.sky[1]);
    assert.equal(result.sky[1], result.sky[2]);
    assert.deepEqual(
      result.children.filter(([type]) => type !== "Container"),
      [
        ["CanvasLayer", 0],
        ["CanvasLayer", 0.05],
        ["CanvasLayer", 0.1],
        ["CanvasLayer", 0.2],
        ["CanvasLayer", 0.4],
        ["Sprite", 1],
        ["CanvasLayer", 2],
      ],
    );
    assert.deepEqual(errors, []);
    console.log(
      "PASS: native Phaser cat, 5 coats, visible tucked paws, 16 run poses, rise/fall/landing/walk, bounded atlas cache, one image draw, car occlusion and color in grayscale world.",
    );
  } finally {
    await page.close();
  }
};
