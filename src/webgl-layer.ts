import Phaser from "phaser";
import { withRenderTarget } from "./graphics";
import { W, H } from "./config";
import { WORLD_PIPELINE } from "./world-palette";

interface Bounds {
  x: number;
  y: number;
  width: number;
  height: number;
}
/** Transitional CPU-painted layer. Texture uploads are explicit and independently measurable. */
export class WebGLLayer extends Phaser.GameObjects.Image {
  private lastRevision: unknown = Symbol();
  private readonly buffer: HTMLCanvasElement;
  private readonly context: CanvasRenderingContext2D;
  private readonly canvasTexture: Phaser.Textures.CanvasTexture;
  constructor(
    scene: Phaser.Scene,
    key: string,
    depth: number,
    private readonly draw: () => void,
    private readonly show: () => boolean,
    worldColor = true,
    private readonly bounds: Bounds = { x: 0, y: 0, width: W, height: H },
    private readonly revision?: () => unknown,
  ) {
    const buffer = document.createElement("canvas");
    buffer.width = bounds.width;
    buffer.height = bounds.height;
    const texture = scene.textures.addCanvas(key, buffer);
    if (!texture) throw new Error("Cannot create WebGL bridge layer");
    super(scene, bounds.x, bounds.y, key);
    this.buffer = buffer;
    this.context = buffer.getContext("2d")!;
    this.canvasTexture = texture;
    this.setOrigin(0, 0).setDepth(depth).setScrollFactor(0);
    if (worldColor) this.setPipeline(WORLD_PIPELINE);
  }
  refresh() {
    const visible = this.show();
    this.setVisible(visible);
    if (!visible) return;
    const revision = this.revision?.();
    if (this.revision && revision === this.lastRevision) return;
    this.context.clearRect(0, 0, this.buffer.width, this.buffer.height);
    this.context.save();
    this.context.translate(-this.bounds.x, -this.bounds.y);
    withRenderTarget(this.context, this.draw);
    this.context.restore();
    this.canvasTexture.refresh();
    this.lastRevision = revision;
  }
}
