const { chromium } = require("playwright");
const { spawn } = require("node:child_process");
const path = require("node:path");
const assert = require("node:assert/strict");
const root = path.resolve(__dirname, "..");
const url = "http://127.0.0.1:5188";
const server = spawn(
  process.execPath,
  [
    path.join(root, "node_modules/vite/bin/vite.js"),
    "preview",
    "--host",
    "127.0.0.1",
    "--port",
    "5188",
    "--strictPort",
  ],
  { cwd: root, windowsHide: true, stdio: ["ignore", "pipe", "pipe"] },
);
let output = "";
server.stdout.on("data", (c) => (output += c));
server.stderr.on("data", (c) => (output += c));
(async () => {
  let browser;
  try {
    let ready = false;
    for (let i = 0; i < 100; i++) {
      if (server.exitCode !== null) throw new Error(output);
      try {
        if ((await fetch(url)).ok) {
          ready = true;
          break;
        }
      } catch {}
      await new Promise((r) => setTimeout(r, 100));
    }
    if (!ready) throw new Error(output);
    browser = await chromium.launch({ channel: "chrome", headless: true });
    for (const backend of ["canvas", "webgl"])
      for (const viewport of [
        { width: 1100, height: 800 },
        { width: 390, height: 844 },
      ]) {
        const page = await browser.newPage({ viewport, hasTouch: true });
        const errors = [];
        page.on("pageerror", (e) => errors.push(e.message));
        await page.goto(url + "/?renderer=" + backend);
        await page.waitForFunction(
          () => !!document.querySelector("#game").dataset.renderer,
          null,
          { polling: 50 },
        );
        await page.locator("#game-mode").selectOption("story");
        await page.locator("#starting-epoch").selectOption("5");
        await page.locator("#starting-level").selectOption("5");
        await page.locator("#jump").tap();
        assert.equal(await page.locator("#mode-picker").isVisible(), false);
        assert.equal(await page.locator("#menu").isVisible(), true);
        await page.locator("#game").tap();
        await page.locator("#sound").click();
        assert.equal(
          await page.locator("#sound").getAttribute("aria-pressed"),
          "false",
        );
        assert.equal(await page.locator("canvas").count(), 1);
        assert.ok(
          await page.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth,
          ),
        );
        await page.locator("#menu").click();
        assert.equal(await page.locator("#epoch-picker").isVisible(), true);
        await page.locator("#game-mode").selectOption("classic");
        await page.locator("#starting-level").selectOption("3");
        await page.locator("#jump").tap();
        await page.locator("#game").tap();
        assert.deepEqual(errors, []);
        await page.close();
      }
    console.log(
      "PASS: production Phaser chunks load, desktop/mobile canvas renders, story selection/start, touch, mute and menu work without browser errors.",
    );
  } finally {
    await browser?.close();
    server.kill();
  }
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
