/** Real RAF measurements, with separate pages and no pixel readback. */
module.exports = async function measureWebGL(
  browser,
  url,
  riverComparison = false,
) {
  const results = [];
  for (const phase of [5, 9, 14])
    for (const backend of riverComparison === "animals"
      ? phase === 9
        ? ["sprite-life", "canvas-life"]
        : ["canvas-life", "sprite-life"]
      : riverComparison
        ? phase === 9
          ? ["native-river", "bridge-river"]
          : ["bridge-river", "native-river"]
        : phase === 9
          ? ["webgl", "canvas"]
          : ["canvas", "webgl"]) {
      const page = await browser.newPage();
      try {
        await page.goto(
          url + "/?renderer=" + (riverComparison ? "webgl" : backend),
        );
        const result = await page.evaluate(
          async ({ phase, backend }) => {
            const { phaserGame, runtimeReady } =
              await import("/src/phaser-runtime.ts");
            const { game } = await import("/src/state.ts");
            const { civilization } = await import("/src/civilization.ts");
            await runtimeReady;
            civilization.enabled = false;
            if (backend === "canvas-life") {
              const scene = phaserGame.scene.getScene("world");
              const { backgroundLife } = await import("/src/wildlife.ts");
              const { dayCycle } = await import("/src/day-cycle.ts");
              const { WebGLLayer } = await import("/src/webgl-layer.ts");
              const lifeSync = scene.riverAnimals.sync.bind(scene.riverAnimals);
              scene.riverAnimals.sync = () => lifeSync(false);
              const layer = new WebGLLayer(
                scene,
                "benchmark-animals",
                0.048,
                () =>
                  backgroundLife.draw({
                    world: 3,
                    dark: dayCycle.sample(game.elapsed).dark,
                    time: game.clock,
                    distance: game.distance,
                  }),
                () => true,
                true,
                { x: 0, y: 290, width: 960, height: 190 },
              );
              scene.add.existing(layer);
              scene.gpuLayers.push(layer);
            }
            if (backend === "bridge-river") {
              const scene = phaserGame.scene.getScene("world");
              const { drawSky, drawTerrain, drawForeground } =
                await import("/src/game.ts");
              const { WebGLLayer } = await import("/src/webgl-layer.ts");
              // Previous published WebGL: same forest/cat/rain, three full Canvas bridges.
              const atmosphereSync = scene.atmosphere.sync.bind(
                scene.atmosphere,
              );
              scene.atmosphere.sync = () => atmosphereSync(false);
              const bankSync = scene.bank.sync.bind(scene.bank);
              scene.bank.sync = () => bankSync(false);
              const lifeSync = scene.riverAnimals.sync.bind(scene.riverAnimals);
              scene.riverAnimals.sync = () => lifeSync(false);
              for (const layer of scene.gpuLayers)
                if (
                  [
                    "gpu-details",
                    "gpu-story-details",
                    "gpu-landing",
                    "gpu-foreground",
                  ].includes(layer.texture.key)
                )
                  layer.show = () => false;
              for (const [key, depth, draw] of [
                ["benchmark-sky", 0, drawSky],
                ["benchmark-terrain", 0.05, () => drawTerrain(false, false)],
                [
                  "benchmark-foreground",
                  2,
                  () => drawForeground(scene.frameTime, true, false),
                ],
              ]) {
                const layer = new WebGLLayer(
                  scene,
                  key,
                  depth,
                  draw,
                  () => true,
                );
                scene.add.existing(layer);
                scene.gpuLayers.push(layer);
              }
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
                  distance:
                    (["canvas-life", "sprite-life"].includes(backend)
                      ? 8000
                      : 35000) +
                    index * 12,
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
    (riverComparison === "animals"
      ? "River animals Canvas/sprites"
      : riverComparison
        ? "River bridge/native"
        : "WebGL/Canvas") +
      " real RAF diagnostic (no readback): " +
      JSON.stringify(results),
  );
  return results;
};
