const { chromium } = require("playwright");
const { spawn } = require("node:child_process");
const path = require("node:path");
const root = path.resolve(__dirname, "..");
const url = "http://127.0.0.1:5185";
const server = spawn(
  process.execPath,
  [
    path.join(root, "node_modules/vite/bin/vite.js"),
    "--host",
    "127.0.0.1",
    "--port",
    "5185",
    "--strictPort",
    "--bypass-lock",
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
    if (!ready) throw new Error("Vite startup timeout: " + output);
    browser = await chromium.launch({ channel: "chrome", headless: true });
    if (process.argv.includes("--webgl")) {
      await require("./phaser-rain.cjs")(browser, url);
      await require("./phaser-river-life.cjs")(browser, url);
      await require("./phaser-river-gameplay.cjs")(browser, url);
      await require("./phaser-river-surface.cjs")(browser, url);
      await require("./webgl.cjs")(browser, url);
      await require("./webgl-performance.cjs")(browser, url);
      await require("./webgl-performance.cjs")(browser, url, true);
      await require("./webgl-performance.cjs")(browser, url, "animals");
      return;
    }
    await require("./civilization.cjs")(browser, url);
    await require("./music-decay.cjs")(browser, url);
    await require("./level-menu.cjs")(browser, url);
    console.log("PASS: existing six-world menu and five skins");
  } finally {
    await browser?.close();
    server.kill();
  }
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
