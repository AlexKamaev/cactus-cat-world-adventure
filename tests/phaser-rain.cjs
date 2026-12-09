const assert = require("node:assert/strict");
module.exports = async function checkRain(browser, url) {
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
      const { weather, rainPosition } = await import("/src/weather.ts");
      const { civilization } = await import("/src/civilization.ts");
      const { dayCycle } = await import("/src/day-cycle.ts");
      await runtimeReady;
      phaserGame.loop.stop();
      civilization.enabled = false;
      const scene = phaserGame.scene.getScene("world");
      const emitters = scene.children.list.filter((o) =>
        o.name.startsWith("rain-"),
      );
      const pool = scene.rain.particles.slice();
      let uploads = 0;
      const texture = scene.textures.get("weather-rain-streak");
      const original = texture.refresh;
      texture.refresh = function () {
        uploads++;
        return original.call(this);
      };
      const cases = [];
      let positionError = 0;
      for (const speed of [320, 960, 1600, 320])
        for (const phase of [5, 9, 14]) {
          Object.assign(game, {
            state: "play",
            world: 3,
            elapsed: 60 + phase,
            clock: 100 + phase,
            distance: 35000,
            speed,
            last: null,
            obstacles: [],
            fishes: [],
            spawn: 1e6,
            fishSpawn: 1e6,
          });
          phaserGame.step(0, 0);
          game.speed = speed;
          scene.rain.sync(true, dayCycle.sample(game.elapsed).dark);
          const frame = weather.sample(speed, game.clock, game.distance);
          cases.push({
            count: pool.filter((p) => p.alpha > 0).length,
            expected: frame.count,
          });
          for (let i = 0; i < frame.count; i++) {
            const point = frame.points[i],
              particle = pool[i];
            const pos = rainPosition(point, { x: 0, y: 0 });
            positionError = Math.max(
              positionError,
              Math.abs(particle.x - point.length * 0.11 - pos.x),
              Math.abs(particle.y + point.length * 0.5 - pos.y),
            );
            if (particle.tint === 0 || !Number.isFinite(particle.scaleY))
              throw new Error("Invalid rain appearance");
          }
        }
      game.world = 0;
      game.elapsed = 0;
      phaserGame.step(0, 0);
      const hidden = emitters.every((e) => !e.visible);
      game.world = 3;
      game.state = "epilogue";
      phaserGame.step(0, 0);
      return {
        cases,
        positionError,
        uploads,
        hidden,
        epilogueHidden: emitters.every((e) => !e.visible),
        stable: pool.every((p, i) => p === scene.rain.particles[i]),
        total: emitters.reduce((n, e) => n + e.alive.length, 0),
        depths: emitters.map((e) => e.depth),
        paused: emitters.every((e) => !e.active && !e.emitting),
        textureSize: [texture.source[0].width, texture.source[0].height],
      };
    });
    for (const item of result.cases) assert.equal(item.count, item.expected);
    assert.ok(result.positionError < 1e-9);
    assert.equal(result.uploads, 0);
    assert.equal(result.total, 560);
    assert.deepEqual(result.depths, [0.06, 1.9]);
    assert.deepEqual(result.textureSize, [8, 128]);
    assert.ok(result.stable, "particle pool is reused");
    assert.ok(result.hidden, "rain hidden outside river");
    assert.ok(result.epilogueHidden, "rain hidden in epilogue");
    assert.ok(result.paused, "shared math owns updates");
    assert.deepEqual(errors, []);
    console.log(
      "PASS: native Phaser rain, 150–560 shared drops, day/night, stable pool, no texture uploads, hidden outside river",
    );
  } finally {
    await page.close();
  }
};
