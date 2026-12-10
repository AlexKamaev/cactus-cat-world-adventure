import Phaser from "phaser";
import { advanceFrame, drawFrame } from "./game";
import { displayCanvas } from "./graphics";
import { game } from "./state";
import { W, H } from "./config";
import { beachLightning } from "./beach-lightning";
import { CatSprite } from "./phaser-cat";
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
import { PhaserRain } from "./phaser-rain";
import { PhaserRiverAtmosphere } from "./phaser-river-atmosphere";
import {
  RiverSkyPipeline,
  RiverWaterPipeline,
  RiverHazePipeline,
  SKY_PIPELINE,
  WATER_PIPELINE,
  HAZE_PIPELINE,
} from "./river-pipelines";
import {
  RiverLightPipeline,
  RIVER_LIGHT_PIPELINE,
  RIVER_BRIGHT_PIPELINE,
} from "./river-light-pipeline";
import { PhaserRiverBank } from "./phaser-river-bank";
import {
  RiverReedPipeline,
  REED_PIPELINE,
  REED_BRIGHT_PIPELINE,
} from "./river-reed-pipeline";
import { PhaserRiverLife } from "./phaser-river-life";
import { preloadRiverScene } from "./phaser-river-assets";
import { PhaserRiverObstacles } from "./phaser-river-obstacles";
import { PhaserRiverOverlay } from "./phaser-river-overlay";
import { PhaserRiverGameplay } from "./phaser-river-gameplay";
import {
  configureDetailedTrees,
  preloadDetailedTrees,
  disposeDetailedTrees,
} from "./detailed-river-tree";

let resolveReady: () => void;
export const runtimeReady = new Promise<void>((resolve) => {
  resolveReady = resolve;
});
export let phaserGame: Phaser.Game;

class WorldScene extends Phaser.Scene {
  private frameTime = 0;
  private catSprite!: CatSprite;
  private forest!: PhaserRiverForest;
  private rain?: PhaserRain;
  private atmosphere?: PhaserRiverAtmosphere;
  private bank?: PhaserRiverBank;
  private riverAnimals?: PhaserRiverLife;
  private riverGameplay?: PhaserRiverGameplay;
  private riverObstacles?: PhaserRiverObstacles;
  private riverOverlay?: PhaserRiverOverlay;
  private readonly gpuLayers: WebGLLayer[] = [];
  private riverActive() {
    return game.world === 3 && game.state !== "epilogue";
  }
  constructor(private readonly onJump: () => void) {
    super({ key: "world" });
  }
  preload() {
    CatSprite.preload(this);
    if (webglTrial) {
      preloadRiverScene(this);
      PhaserRiverLife.preload(this);
      PhaserRiverGameplay.preload(this);
    }
  }
  create() {
    configureDetailedTrees(import.meta.env.BASE_URL);
    preloadDetailedTrees();
    CatSprite.prewarm();
    if (webglTrial) {
      const renderer = this.game.renderer;
      if (!(renderer instanceof Phaser.Renderer.WebGL.WebGLRenderer))
        throw new Error("WebGL renderer unavailable");
      renderer.pipelines.add(WORLD_PIPELINE, new WorldPalette(this.game));
      renderer.pipelines.add(FOREST_PIPELINE, new ForestPalette(this.game));
      renderer.pipelines.add(SKY_PIPELINE, new RiverSkyPipeline(this.game));
      renderer.pipelines.add(WATER_PIPELINE, new RiverWaterPipeline(this.game));
      renderer.pipelines.add(HAZE_PIPELINE, new RiverHazePipeline(this.game));
      renderer.pipelines.add(
        RIVER_LIGHT_PIPELINE,
        new RiverLightPipeline(this.game),
      );
      renderer.pipelines.add(
        RIVER_BRIGHT_PIPELINE,
        new RiverLightPipeline(this.game, true),
      );
      renderer.pipelines.add(REED_PIPELINE, new RiverReedPipeline(this.game));
      renderer.pipelines.add(
        REED_BRIGHT_PIPELINE,
        new RiverReedPipeline(this.game, true),
      );
    }
    this.forest = new PhaserRiverForest(this);
    this.createWebGLLayers();
    this.catSprite = new CatSprite(this);
    this.add.existing(this.catSprite);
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
      this.forest.destroy();
      disposeDetailedTrees();
      this.rain?.destroy();
      this.atmosphere?.destroy();
      this.bank?.destroy();
      this.riverAnimals?.destroy();
      this.riverGameplay?.destroy();
      this.riverObstacles?.destroy();
      this.riverOverlay?.destroy();
    });
    this.catSprite.setVisible(!webglTrial || this.riverActive());
    for (const layer of this.gpuLayers) layer.refresh();
    displayCanvas.dataset.renderer = "webgl";
    resolveReady();
  }
  private createWebGLLayers() {
    this.rain = new PhaserRain(this);
    this.atmosphere = new PhaserRiverAtmosphere(this);
    this.bank = new PhaserRiverBank(this);
    this.riverAnimals = new PhaserRiverLife(this);
    this.riverGameplay = new PhaserRiverGameplay(this);
    this.riverObstacles = new PhaserRiverObstacles(this);
    this.riverOverlay = new PhaserRiverOverlay(this);
    const river = () => this.riverActive();
    const add = (
      key: string,
      depth: number,
      draw: () => void,
      visible = river,
      color = true,
      bounds?: { x: number; y: number; width: number; height: number },
      revision?: () => unknown,
    ) => {
      const layer = new WebGLLayer(
        this,
        key,
        depth,
        draw,
        visible,
        color,
        bounds,
        revision,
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
  }

  private onKeyDown(event: KeyboardEvent) {
    if (
      event.target instanceof HTMLSelectElement ||
      event.target instanceof HTMLInputElement ||
      event.repeat
    )
      return;
    if (event.code === "Space" || event.code === "ArrowUp") {
      event.preventDefault();
      this.onJump();
    }
  }
  update(time: number) {
    this.frameTime = time;
    advanceFrame(time);
    this.cameras.main.setScroll(
      webglTrial && this.riverActive() ? game.distance : 0,
      0,
    );
    wind.sample(game.speed, game.clock, game.distance);
    this.forest.sync(
      game.world === 3 && game.state !== "epilogue",
      dayCycle.sample(game.elapsed).dark,
      game.clock,
      game.distance,
    );
    this.catSprite.sync();
    this.rain?.sync(this.riverActive(), dayCycle.sample(game.elapsed).dark);
    this.atmosphere?.sync(this.riverActive());
    this.bank?.sync(this.riverActive());
    this.riverAnimals?.sync(this.riverActive());
    this.riverGameplay?.sync(this.riverActive());
    this.riverObstacles?.sync(
      this.riverActive(),
      dayCycle.sample(game.elapsed),
    );
    this.riverOverlay?.sync(this.riverActive());
    this.catSprite.setVisible(!webglTrial || this.riverActive());
    for (const layer of this.gpuLayers) layer.refresh();
  }
}

export function startRuntime(onJump: () => void) {
  if (!webglTrial) throw new Error("This game requires WebGL support");
  phaserGame = new Phaser.Game({
    type: Phaser.WEBGL,
    canvas: displayCanvas,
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
