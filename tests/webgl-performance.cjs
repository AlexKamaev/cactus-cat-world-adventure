/** Real RAF measurements, with separate pages and no pixel readback. */
module.exports = async function measureWebGL(
  browser,
  url,
  rainComparison = false,
) {
  const results = [];
  for (const phase of [5, 9, 14])
    for (const backend of rainComparison
      ? phase === 9
        ? ["particles", "legacy-rain"]
        : ["legacy-rain", "particles"]
      : phase === 9
        ? ["webgl", "canvas"]
        : ["canvas", "webgl"]) {
      const page = await browser.newPage();
      try {
        await page.goto(
          url + "/?renderer=" + (rainComparison ? "webgl" : backend),
        );
        const result = await page.evaluate(
          async ({ phase, backend }) => {
            const { phaserGame, runtimeReady } =
              await import("/src/phaser-runtime.ts");
            const { game } = await import("/src/state.ts");
            const { civilization } = await import("/src/civilization.ts");
            await runtimeReady;
            civilization.enabled = false;
            if (backend === "legacy-rain") {
              const scene = phaserGame.scene.getScene("world");
              const { drawTerrain, drawForeground } =
                await import("/src/game.ts");
              // Restore the previous bridge callbacks in a fresh comparison page.
              const terrain = scene.children.list.find(
                (o) => o.texture?.key === "gpu-terrain",
              );
              const foreground = scene.children.list.find(
                (o) => o.texture?.key === "gpu-foreground",
              );
              terrain.draw = () => drawTerrain(false);
              foreground.draw = () => drawForeground(scene.frameTime, true);
              scene.rain.sync = () => {
                for (const emitter of scene.rain.emitters)
                  emitter.setVisible(false);
              };
            }
            const gl = phaserGame.renderer.gl;
            const debug = gl?.getExtension("WEBGL_debug_renderer_info");
            const gpu = debug
              ? gl.getParameter(debug.UNMASKED_RENDERER_WEBGL)
              : null;
            return await new Promise((resolve) => {
              let index = 0,
                start = 0,
                last = 0;
              const cpu = [],
                intervals = [];
              const before = () => {
                Object.assign(game, {
                  state: "play",
                  world: 3,
                  elapsed: 60 + phase,
                  clock: 100 + index / 60,
                  distance: 35000 + index * 12,
                  y: 0,
                  vy: 0,
                  last: null,
                  landingTime: 0,
                  invulnerable: 0,
                  lives: 3,
                  spawn: 1e6,
                  fishSpawn: 1e6,
                  obstacles: [],
                  fishes: [],
                  pawprints: [],
                  pawTravel: 0,
                });
                start = performance.now();
              };
              const after = () => {
                const now = performance.now();
                if (index >= 30) {
                  cpu.push(now - start);
                  if (last) intervals.push(now - last);
                  last = now;
                }
                if (++index >= 120) {
                  phaserGame.events.off("prestep", before);
                  phaserGame.events.off("postrender", after);
                  const mean = (values) =>
                    values.reduce((a, b) => a + b, 0) / values.length;
                  const sorted = [...cpu].sort((a, b) => a - b);
                  resolve({
                    backend,
                    phase,
                    renderer: phaserGame.renderer.type,
                    gpu,
                    cpuMs: mean(cpu),
                    p95Ms: sorted[Math.floor(sorted.length * 0.95)],
                    frameMs: mean(intervals),
                    fps: 1000 / mean(intervals),
                  });
                }
              };
              phaserGame.events.on("prestep", before);
              phaserGame.events.on("postrender", after);
            });
          },
          { phase, backend },
        );
        results.push(result);
      } finally {
        await page.close();
      }
    }
  console.log(
    (rainComparison ? "Rain bridge/particles" : "WebGL/Canvas") +
      " real RAF diagnostic (no readback): " +
      JSON.stringify(results),
  );
  return results;
};
