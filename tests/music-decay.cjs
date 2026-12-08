const assert = require("node:assert/strict");
module.exports = async function checkMusicDecay(browser, url) {
  const page = await browser.newPage();
  try {
    await page.addInitScript(() => {
      window.requestAnimationFrame = () => 1;
      const NativeAudioContext = window.AudioContext;
      window.musicNodes = {
        gains: [],
        filters: [],
        depths: [],
        shapers: [],
        mediaSources: 0,
      };
      window.AudioContext = class extends NativeAudioContext {
        createGain() {
          const n = super.createGain();
          window.musicNodes.gains.push(n);
          return n;
        }
        createBiquadFilter() {
          const n = super.createBiquadFilter();
          window.musicNodes.filters.push(n);
          return n;
        }
        createDelay(max) {
          const n = super.createDelay(max);
          window.musicNodes.depths.push(n);
          return n;
        }
        createWaveShaper() {
          const n = super.createWaveShaper();
          window.musicNodes.shapers.push(n);
          return n;
        }
        createMediaElementSource(track) {
          window.testTrack = track;
          window.musicNodes.mediaSources++;
          return super.createMediaElementSource(track);
        }
      };
    });
    await page.goto(url);
    await page.locator("#game-mode").selectOption("story");
    await page.locator("#jump").click();
    await page.evaluate(async () =>
      (await import("/src/audio.ts")).audio.storyMix(1),
    );
    await page.waitForFunction(
      () =>
        window.musicNodes.filters[0].frequency.value < 1400 &&
        window.musicNodes.gains[2].gain.value > 0.006 &&
        window.musicNodes.gains[3].gain.value > 23 &&
        window.musicNodes.gains[4].gain.value > 0.025,
      null,
      { polling: 50 },
    );
    const degraded = await page.evaluate(() => [
      window.musicNodes.depths[0].delayTime.value,
      window.musicNodes.shapers[0].curve.length,
      window.testTrack.volume,
    ]);
    assert.ok(degraded[0] > 0.025);
    assert.equal(degraded[1], 2048);
    assert.ok(degraded[2] < 0.03);
    await page.evaluate(async () => {
      const { audio } = await import("/src/audio.ts");
      audio.toggle();
    });
    // Web Audio applies scheduled parameter changes on its next render quantum.
    await page.waitForFunction(
      () => window.musicNodes.gains[4].gain.value === 0,
      null,
      { polling: 20 },
    );
    const muted = await page.evaluate(() => [
      window.musicNodes.gains[4].gain.value,
      window.testTrack.paused,
    ]);
    assert.deepEqual(muted, [0, true]);
    await page.evaluate(async () => {
      const { audio } = await import("/src/audio.ts");
      audio.toggle();
      audio.storyMix(1, true);
      audio.unlock();
    });
    await page.waitForFunction(
      () => window.musicNodes.gains[4].gain.value === 0,
      null,
      { polling: 20 },
    );
    const ending = await page.evaluate(() => [
      window.musicNodes.gains[4].gain.value,
      window.testTrack.paused,
      window.musicNodes.mediaSources,
    ]);
    assert.deepEqual(ending, [0, true, 1]);
    console.log(
      "PASS: music flutter, distortion and crackle rise with pollution; mute and ending silence the crackle; graph is reused.",
    );
  } finally {
    await page.close();
  }
};
