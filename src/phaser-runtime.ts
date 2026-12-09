import Phaser from "phaser";
import { advanceFrame, drawFrame } from "./game";
import { canvas, c } from "./graphics";
import { game } from "./state";
import { W, H } from "./config";
import { beachLightning } from "./beach-lightning";

let resolveReady: () => void;
export const runtimeReady = new Promise<void>((resolve) => {
  resolveReady = resolve;
});
export let phaserGame: Phaser.Game;

class WorldScene extends Phaser.Scene {
  private frameTime = 0;
  constructor(private readonly onJump: () => void) {
    super({ key: "world" });
  }
  create() {
    // Render directly into the existing context after Phaser's camera pass.
    // No full-screen texture upload or second display canvas is introduced.
    this.events.on(Phaser.Scenes.Events.RENDER, this.paint, this);
    this.input.on(Phaser.Input.Events.POINTER_DOWN, this.onJump);
    this.input.keyboard?.on("keydown", this.onKeyDown, this);
    const resume = () => {
      game.last = null;
    };
    const hidden = () => {
      beachLightning.reset();
      game.last = null;
    };
    this.game.events.on(Phaser.Core.Events.VISIBLE, resume);
    this.game.events.on(Phaser.Core.Events.HIDDEN, hidden);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.events.off(Phaser.Scenes.Events.RENDER, this.paint, this);
      this.input.off(Phaser.Input.Events.POINTER_DOWN, this.onJump);
      this.input.keyboard?.off("keydown", this.onKeyDown, this);
      this.game.events.off(Phaser.Core.Events.VISIBLE, resume);
      this.game.events.off(Phaser.Core.Events.HIDDEN, hidden);
      beachLightning.reset();
    });
    drawFrame(0);
    resolveReady();
  }
  private onKeyDown(event: KeyboardEvent) {
    if (event.target instanceof HTMLSelectElement || event.repeat) return;
    if (event.code === "Space" || event.code === "ArrowUp") {
      event.preventDefault();
      this.onJump();
    }
  }
  update(time: number) {
    this.frameTime = time;
    advanceFrame(time);
  }
  private paint() {
    c.save();
    c.setTransform(1, 0, 0, 1, 0, 0);
    drawFrame(this.frameTime);
    c.restore();
  }
}

export function startRuntime(onJump: () => void) {
  phaserGame = new Phaser.Game({
    type: Phaser.CANVAS,
    canvas,
    context: c,
    width: W,
    height: H,
    parent: undefined,
    banner: false,
    autoFocus: false,
    audio: { noAudio: true },
    transparent: true,
    render: { clearBeforeRender: false, antialias: true },
    scale: { mode: Phaser.Scale.NONE, width: W, height: H },
    input: { activePointers: 2, keyboard: { target: window } },
    scene: [new WorldScene(onJump)],
  });
  return phaserGame;
}

if (import.meta.hot) {
  import.meta.hot.dispose(() => {
    if (!phaserGame) return;
    phaserGame.destroy(false);
    // destroy() completes on the next step; flush it before HMR creates a new game.
    phaserGame.step(performance.now(), 0);
  });
}
