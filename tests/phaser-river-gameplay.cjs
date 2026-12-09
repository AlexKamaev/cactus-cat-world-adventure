const assert = require("node:assert/strict");
module.exports = async function checkRiverGameplay(browser, url) {
  const page = await browser.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.addInitScript(() => (window.requestAnimationFrame = () => 1));
  try {
    await page.goto(url + "/?renderer=webgl");
    const result = await page.evaluate(async () => {
      const { phaserGame, runtimeReady } =
        await import("/src/phaser-runtime.ts");
      const { game } = await import("/src/state.ts");
      const { civilization } = await import("/src/civilization.ts");
      const { c } = await import("/src/graphics.ts");
      const { fish } = await import("/src/sprites.ts");
      const { obstacleSystem } = await import("/src/obstacles.ts");
      const { landingEffects } = await import("/src/landing-effects.ts");
      const { dayCycle } = await import("/src/day-cycle.ts");
      await runtimeReady;
      phaserGame.loop.stop();
      civilization.enabled = false;
      const scene = phaserGame.scene.getScene("world"),
        gl = phaserGame.renderer.gl;
      phaserGame.renderer.config.clearBeforeRender = true;
      scene.cameras.main.setBackgroundColor("#7394ae");
      scene.events.on("postupdate", () => {
        for (const child of scene.children.list)
          if (
            !/^obstacle-shadow-|^river-collectible-|^river-landing-particles$/.test(
              child.name,
            )
          )
            child.setVisible(false);
      });
      Object.assign(game, {
        state: "menu",
        world: 3,
        elapsed: 65,
        clock: 10,
        distance: 8000,
        y: 0,
        vy: 0,
        last: null,
        landingTime: 0,
        lives: 2,
        spawn: 1e6,
        fishSpawn: 1e6,
        obstacles: [0, 1, 2].map((variant) => ({
          type: "riverWood",
          variant,
          x: 250 + variant * 270,
          w: 28,
          h: 55 + variant * 20,
        })),
        fishes: [
          { x: 340, h: 110 },
          { x: 680, h: 85 },
        ],
      });
      const cases = [];
      let matrixError = 0,
        particleError = 0;
      for (const phase of [0, 5, 8, 9, 10, 14, 18, 19]) {
        game.elapsed = 60 + phase;
        landingEffects.reset();
        landingEffects.burst(3, 900);
        for (const dt of [0, 0.1, 0.15, 0.35]) {
          landingEffects.update(dt, 500);
          phaserGame.step(0, 0);
          const light = dayCycle.sample(game.elapsed);
          c.fillStyle = "#7394ae";
          c.fillRect(0, 0, 960, 480);
          for (const obstacle of game.obstacles)
            obstacleSystem.draw(3, obstacle, light, true);
          game.fishes.forEach(fish);
          landingEffects.draw(light.dark);
          const reference = c.getImageData(0, 0, 960, 480).data;
          const pixels = new Uint8Array(960 * 480 * 4);
          gl.readPixels(0, 0, 960, 480, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
          let total = 0,
            masked = 0,
            count = 0;
          for (let y = 0; y < 480; y++)
            for (let x = 0; x < 960; x++) {
              const a = (y * 960 + x) * 4,
                b = ((479 - y) * 960 + x) * 4;
              const mask =
                reference[a] !== 115 ||
                reference[a + 1] !== 148 ||
                reference[a + 2] !== 174 ||
                pixels[b] !== 115 ||
                pixels[b + 1] !== 148 ||
                pixels[b + 2] !== 174;
              for (let k = 0; k < 3; k++) {
                const delta = Math.abs(reference[a + k] - pixels[b + k]);
                total += delta;
                if (mask) {
                  masked += delta;
                  count++;
                }
              }
            }
          cases.push({
            phase,
            dt,
            mean: total / (960 * 480 * 3),
            mask: masked / count,
          });
          scene.obstacles.shadows.forEach((actor, i) => {
            const obstacle = game.obstacles[i],
              dx = dayCycle.shadowAt(light, obstacle.x, obstacle.h).dx;
            const m = actor.image.getWorldTransformMatrix();
            matrixError = Math.max(
              matrixError,
              Math.abs(m.a * 2 - 1),
              Math.abs(m.b),
              Math.abs(m.c * 2 + dx / obstacle.h),
              Math.abs(m.d * 2 + 0.15),
              Math.abs(m.tx - obstacle.x),
              Math.abs(m.ty - 382),
            );
          });
          landingEffects.particles.forEach((grain, i) => {
            const particle = scene.riverGameplay.grains[i].circle;
            particleError = Math.max(
              particleError,
              Math.abs(grain.x - particle.x),
              Math.abs(grain.y - particle.y),
              Math.abs(grain.size / 12 - particle.scaleX),
              Math.abs((1 - grain.age / grain.life) * 0.65 - particle.alpha),
            );
          });
        }
      }
      game.elapsed = 65;
      landingEffects.reset();
      landingEffects.burst(3, 900);
      phaserGame.step(0, 0);
      const prototype = Object.getPrototypeOf(
        phaserGame.textures.get("river-atmosphere-cloud"),
      );
      const refresh = prototype.refresh;
      let uploads = 0;
      prototype.refresh = function (...args) {
        uploads++;
        return refresh.apply(this, args);
      };
      try {
        for (let i = 0; i < 8; i++) {
          landingEffects.update(0.01, 500);
          phaserGame.step(0, 0);
        }
      } finally {
        prototype.refresh = refresh;
      }
      const emitter = scene.children.getByName("river-landing-particles");
      const pool = [
        scene.riverGameplay.fish.length,
        scene.obstacles.shadows.length,
        scene.riverGameplay.grains.length,
      ];
      Object.assign(game, {
        state: "play",
        last: null,
        obstacles: [],
        fishes: [{ x: 140, h: 45 }],
        lives: 2,
      });
      phaserGame.step(0, 0);
      const pickup = [
        game.lives,
        game.fishes.length,
        scene.riverGameplay.fish[0].visible,
      ];
      Object.assign(game, { world: 0, elapsed: 0, last: null });
      phaserGame.step(0, 0);
      return {
        cases,
        matrixError,
        particleError,
        uploads,
        pool,
        pickup,
        paused: !emitter.active && !emitter.emitting,
        hidden:
          !emitter.visible &&
          scene.riverGameplay.fish.every((image) => !image.visible) &&
          scene.obstacles.shadows.every((actor) => !actor.outer.visible),
        removed: !scene.gpuLayers.some((layer) =>
          ["gpu-fish", "gpu-shadows", "gpu-landing"].includes(
            layer.texture.key,
          ),
        ),
        error: gl.getError(),
      };
    });
    for (const sample of result.cases)
      assert.ok(sample.mean < 0.2 && sample.mask < 12, JSON.stringify(sample));
    assert.ok(
      result.matrixError < 1e-6,
      "shadow affine projection: " + result.matrixError,
    );
    assert.ok(result.particleError < 1e-9);
    assert.equal(
      result.uploads,
      0,
      "active fish/shadows/landing do not upload Canvas textures",
    );
    assert.deepEqual(result.pool, [2, 3, 16]);
    assert.deepEqual(result.pickup, [3, 0, false]);
    assert.ok(result.paused && result.hidden && result.removed);
    assert.equal(result.error, 0);
    assert.deepEqual(errors, []);
    console.log(
      "PASS: river collectibles, native sun/moon shadow matrices, shared landing particles, 32 visual comparisons, pickup life, recycled pools, no Canvas uploads",
    );
  } finally {
    await page.close();
  }
};
