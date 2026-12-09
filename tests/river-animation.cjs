const assert = require("node:assert/strict");

module.exports = async function checkRiverAnimation(browser, url) {
  const page = await browser.newPage();
  try {
    await page.goto(url + "/scripts/river-sprites.html");
    const result = await page.evaluate(async () => {
      const { sampleRiverLife } = await import("/src/river-life-motion.ts");
      const { sampleRiverDetails } =
        await import("/src/river-water-details.ts");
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
      const birdBefore = { ...sampleRiverLife(18 - 0.0001, 0).kingfisher };
      const birdAfter = { ...sampleRiverLife(18 + 0.0001, 0).kingfisher };
      const turtleBefore = { ...sampleRiverLife(40 - 0.0001, 0).turtles[0] };
      const turtleAfter = { ...sampleRiverLife(40 + 0.0001, 0).turtles[0] };
      const skaterBefore = sampleRiverDetails(4.5 - 0.0001, 0, 3, 0).skaters[0]
        .x;
      const skaterAfter = sampleRiverDetails(4.5 + 0.0001, 0, 3, 0).skaters[0]
        .x;
      let maxSkaterJump = Math.abs(skaterAfter - skaterBefore);
      for (const time of [22.5, 40.5, 45, 67.5]) {
        const a = sampleRiverDetails(time - 0.0001, 0, 3, 0).skaters[0].x;
        const b = sampleRiverDetails(time + 0.0001, 0, 3, 0).skaters[0].x;
        maxSkaterJump = Math.max(maxSkaterJump, Math.abs(b - a));
      }
      const startEdge = (820 - 10) / 0.14;
      const heronBefore = { ...sampleRiverLife(23, startEdge - 0.001).heron };
      const heronAfter = { ...sampleRiverLife(23, startEdge + 0.001).heron };
      return {
        resetJump: Math.abs(after - before),
        sliding: Math.abs(restLater - rest),
        clipped,
        disappearances,
        birdVanishes:
          birdBefore.visible &&
          !birdAfter.visible &&
          birdBefore.x > 0 &&
          birdBefore.x < 960,
        turtleReset:
          turtleBefore.visible !== turtleAfter.visible ||
          Math.hypot(
            turtleBefore.x - turtleAfter.x,
            turtleBefore.y - turtleAfter.y,
          ) > 0.1,
        skaterJump: maxSkaterJump,
        heronAnchorCull:
          heronBefore.visible &&
          !heronAfter.visible &&
          heronBefore.x > 0 &&
          heronBefore.x < 960,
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
    assert.equal(result.birdVanishes, false, "Kingfisher disappears on screen");
    assert.equal(
      result.heronAnchorCull,
      false,
      "Heron vanishes when its takeoff point leaves the screen",
    );
    assert.equal(result.turtleReset, false, "Turtle resets onto its log");
    assert.ok(
      result.skaterJump < 0.1,
      `Water strider jumps backward: ${result.skaterJump}px`,
    );
    console.log(
      "PASS: frog hops, bird visibility, turtle return, strider cycles and wing bounds",
    );
  } finally {
    await page.close();
  }
};
