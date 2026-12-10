const assert = require("node:assert/strict");
module.exports = async (browser, baseURL) => {
  const page = await browser.newPage();
  try {
    await page.goto(baseURL);
    const result = await page.evaluate(async () => {
      const { sampleRiverLife } = await import("/src/river-life-motion.ts");
      let overlaps = 0,
        oldOverlaps = 0,
        encounters = 0,
        maxVerticalStep = 0;
      for (let travel = 0; travel <= 40000; travel += 200) {
        for (let time = 0; time <= 80; time += 0.25) {
          const frame = sampleRiverLife(time, travel);
          const wood = [frame.perch, ...frame.logs];
          frame.crocodiles.forEach((croc, i) => {
            if (!croc.visible) return;
            for (const log of wood) {
              if (!log.visible || Math.abs(croc.x - log.x) > 126) continue;
              encounters++;
              if (croc.y - 10 <= log.y + 8 && croc.y + 1 >= log.y - 19)
                overlaps++;
              const oldY = 380 + 52 + i * 22;
              if (oldY - 10 <= log.y + 8 && oldY + 1 >= log.y - 19)
                oldOverlaps++;
            }
          });
          const before = frame.crocodiles.map((p) => ({ ...p }));
          const after = sampleRiverLife(time + 1 / 60, travel + 6);
          before.forEach((p, i) => {
            const q = after.crocodiles[i];
            if (
              p.x > 0 &&
              p.x < 960 &&
              q.x > 0 &&
              q.x < 960 &&
              Math.abs(p.x - q.x) < 10
            )
              maxVerticalStep = Math.max(maxVerticalStep, Math.abs(p.y - q.y));
          });
        }
      }
      return { overlaps, oldOverlaps, encounters, maxVerticalStep };
    });
    assert.ok(
      result.encounters > 100,
      "Sweep must include encounters with wood",
    );
    assert.ok(
      result.oldOverlaps > 100,
      "Old straight lanes must reproduce the bug",
    );
    assert.equal(
      result.overlaps,
      0,
      "Crocodile silhouette intersects floating wood",
    );
    assert.ok(
      result.maxVerticalStep < 2,
      `Avoidance must remain smooth while scrolling: ${result.maxVerticalStep}px`,
    );
    console.log("PASS: crocodiles avoid logs and perch smoothly", result);
  } finally {
    await page.close();
  }
};
