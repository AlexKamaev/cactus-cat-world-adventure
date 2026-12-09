import Phaser from "phaser";
import {
  advanceFrame,
  drawFrame,
  drawScenery,
  drawSky,
  drawTerrain,
  drawCatShadow,
  drawWorldGrade,
  drawForeground,
  obstacleWorld,
  drawFishLayer,
  drawExplosionLayer,
} from "./game";
import { displayCanvas, c } from "./graphics";
import { game } from "./state";
import { W, H } from "./config";
import { beachLightning } from "./beach-lightning";
import { CatSprite } from "./phaser-cat";
import { PhaserObstacles } from "./phaser-obstacles";
import { dayCycle } from "./day-cycle";
import { PhaserRiverForest } from "./phaser-river-forest";
import { wind } from "./wind";
import { webglTrial } from "./render-backend";
import { WebGLLayer } from "./webgl-layer";
import {
  WorldPalette,
  ForestPalette,
  WORLD_PIPELINE,
  FOREST_PIPELINE,
} from "./world-palette";
import { civilization } from "./civilization";
import { PhaserRain } from "./phaser-rain";

/** A bridge layer in the real scene display list; legacy scenery stays cached Canvas. */
class CanvasLayer extends Phaser.GameObjects.Zone {
  constructor(
    scene: Phaser.Scene,
    depth: number,
    private readonly draw: () => void,
  ) {
    super(scene, 0, 0, W, H);
    this.type = "CanvasLayer";
    this.setDepth(depth);
  }
  renderCanvas() {
    c.save();
    c.setTransform(1, 0, 0, 1, 0, 0);
    this.draw();
    c.restore();
  }
}

let resolveReady: () => void;
export const runtimeReady = new Promise<void>((resolve) => {
  resolveReady = resolve;
});
export let phaserGame: Phaser.Game;

class WorldScene extends Phaser.Scene {
  private frameTime = 0;
  private catSprite!: CatSprite;
  private obstacles!: PhaserObstacles;
  private forest!: PhaserRiverForest;
  private rain?: PhaserRain;
  private readonly gpuLayers: WebGLLayer[] = [];
  private riverTrial() {
    return game.world === 3 && game.state !== "epilogue";
  }
  constructor(private readonly onJump: () => void) {
    super({ key: "world" });
  }
  create() {
    this.obstacles = new PhaserObstacles(this);
    if (webglTrial) {
      const renderer = this.game.renderer;
      if (!(renderer instanceof Phaser.Renderer.WebGL.WebGLRenderer))
        throw new Error("WebGL renderer unavailable");
      renderer.pipelines.add(WORLD_PIPELINE, new WorldPalette(this.game));
      renderer.pipelines.add(FOREST_PIPELINE, new ForestPalette(this.game));
    }
    this.forest = new PhaserRiverForest(this);
    if (webglTrial) this.createWebGLLayers();
    else {
      this.add.existing(
        new CanvasLayer(this, 0, () => {
          if (game.world === 3 && game.state !== "epilogue") drawSky();
          else drawScenery();
        }),
      );
      this.add.existing(
        new CanvasLayer(this, 0.05, () => {
          if (game.world === 3 && game.state !== "epilogue") drawTerrain(false);
        }),
      );
      this.add.existing(
        new CanvasLayer(this, 0.1, () =>
          this.obstacles.drawShadows(dayCycle.sample(game.elapsed)),
        ).setName("obstacle-shadows"),
      );
      this.add.existing(new CanvasLayer(this, 0.2, drawCatShadow));
      this.add.existing(new CanvasLayer(this, 0.4, drawWorldGrade));
    }
    this.catSprite = new CatSprite(this);
    this.add.existing(this.catSprite);
    if (!webglTrial)
      this.add.existing(
        new CanvasLayer(this, 2, () => drawForeground(this.frameTime)),
      );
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
      this.input.off(Phaser.Input.Events.POINTER_DOWN, this.onJump);
      this.input.keyboard?.off("keydown", this.onKeyDown, this);
      this.game.events.off(Phaser.Core.Events.VISIBLE, resume);
      this.game.events.off(Phaser.Core.Events.HIDDEN, hidden);
      beachLightning.reset();
      this.obstacles.destroy();
      this.forest.destroy();
      this.rain?.destroy();
    });
    if (!webglTrial) drawFrame(0);
    this.catSprite.setVisible(!webglTrial || this.riverTrial());
    for (const layer of this.gpuLayers) layer.refresh();
    displayCanvas.dataset.renderer = webglTrial ? "webgl" : "canvas";
    resolveReady();
  }
  private createWebGLLayers() {
    this.rain = new PhaserRain(this);
    const river = () => this.riverTrial();
    const add = (
      key: string,
      depth: number,
      draw: () => void,
      visible = river,
      color = true,
      bounds?: { x: number; y: number; width: number; height: number },
    ) => {
      const layer = new WebGLLayer(
        this,
        key,
        depth,
        draw,
        visible,
        color,
        bounds,
      );
      this.add.existing(layer);
      this.gpuLayers.push(layer);
    };
    add(
      "gpu-fallback",
      0,
      () => drawFrame(this.frameTime),
      () => !river(),
      false,
    );
    add("gpu-sky", 0, drawSky);
    add("gpu-terrain", 0.05, () => drawTerrain(false, false));
    add(
      "gpu-shadows",
      0.1,
      () => {
        this.obstacles.drawShadows(dayCycle.sample(game.elapsed));
        drawCatShadow();
      },
      () => river() && game.obstacles.length > 0,
      true,
      { x: 0, y: 376, width: W, height: 36 },
    );
    add(
      "gpu-fish",
      0.4,
      drawFishLayer,
      () => river() && game.fishes.length > 0,
      true,
      { x: 0, y: 160, width: W, height: 240 },
    );
    add(
      "gpu-explosions",
      0.5,
      drawExplosionLayer,
      () => river() && civilization.enabled && !!civilization.current.war,
      false,
      { x: 0, y: 200, width: W, height: 190 },
    );
    add("gpu-foreground", 2, () => drawForeground(this.frameTime, true, false));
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
    wind.sample(game.speed, game.clock, game.distance);
    this.forest.sync(
      game.world === 3 && game.state !== "epilogue",
      dayCycle.sample(game.elapsed).dark,
      game.clock,
      game.distance,
    );
    this.obstacles.sync(
      obstacleWorld(),
      game.obstacles,
      dayCycle.sample(game.elapsed),
      game.state !== "epilogue" && (!webglTrial || this.riverTrial()),
    );
    this.catSprite.sync();
    this.rain?.sync(this.riverTrial(), dayCycle.sample(game.elapsed).dark);
    this.catSprite.setVisible(!webglTrial || this.riverTrial());
    for (const layer of this.gpuLayers) layer.refresh();
  }
}

export function startRuntime(onJump: () => void) {
  phaserGame = new Phaser.Game({
    type: webglTrial ? Phaser.WEBGL : Phaser.CANVAS,
    canvas: displayCanvas,
    context: webglTrial ? undefined : c,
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
