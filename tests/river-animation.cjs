const assert = require("node:assert/strict");

module.exports = async function checkRiverAnimation(browser, url) {
  const page = await browser.newPage();
  try {
    await page.goto(url + "/scripts/river-sprites.html");
    const result = await page.evaluate(async () => {
      const { sampleRiverLife } = await import("/src/river-life-motion.ts");
      const { createRiverVisitorSheet, riverVisitorSpecs } =
        await import("/src/river-visitors-art.ts");
      const before = sampleRiverLife(2.4 - 0.0001, 0).frogs[0].x;
      const after = sampleRiverLife(2.4 + 0.0001, 0).frogs[0].x;
      const rest = sampleRiverLife(1.5, 0).frogs[0].x;
      const restLater = sampleRiverLife(1.8, 0).frogs[0].x;
      const spec = riverVisitorSpecs.heron,
        sheet = createRiverVisitorSheet("heron");
      const ctx = sheet.getContext("2d");
      let clipped = 0;
      for (let pose = 0; pose < spec.count; pose++) {
        const edge = ctx.getImageData(
          pose * spec.width * 2,
          (spec.height - 2) * 2,
          spec.width * 2,
          4,
        ).data;
        for (let p = 3; p < edge.length; p += 4) if (edge[p] > 10) clipped++;
      }
      let disappearances = 0;
      for (const time of [19, 20, 26, 27, 30, 31]) {
        const a = { ...sampleRiverLife(time - 0.0001, 4000).heron };
        const b = sampleRiverLife(time + 0.0001, 4000).heron;
        if (a.visible && !b.visible && a.x > 0 && a.x < 960) disappearances++;
      }
      return {
        resetJump: Math.abs(after - before),
        sliding: Math.abs(restLater - rest),
        clipped,
        disappearances,
      };
    });
    assert.ok(
      result.resetJump < 0.1,
      `Frog jumps backward: ${result.resetJump}px`,
    );
    assert.ok(result.sliding < 0.1, `Resting frog slides: ${result.sliding}px`);
    assert.equal(result.clipped, 0, "Heron wings touch the atlas edge");
    assert.equal(
      result.disappearances,
      0,
      "Heron disappears while still on screen",
    );
    console.log(
      "PASS: continuous frog hops, resting feet, heron wing bounds and flight exit",
    );
  } finally {
    await page.close();
  }
};
