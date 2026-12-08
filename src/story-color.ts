import { W, H } from "./config";
import { c, canvas, withRenderTarget } from "./graphics";

function layer() {
  const result = document.createElement("canvas");
  result.width = W;
  result.height = H;
  return result;
}
// Reused buffers: no pixel readback, image allocations, or geometry changes per frame.
const copy = layer();
const copyContext = copy.getContext("2d")!;
const foreground = layer();
const foregroundContext = foreground.getContext("2d")!;
export function gradeWorld(saturation: number) {
  if (saturation === 1) return;
  copyContext.clearRect(0, 0, W, H);
  copyContext.drawImage(canvas, 0, 0);
  c.save();
  c.filter = `saturate(${saturation})`;
  c.globalCompositeOperation = "copy";
  c.drawImage(copy, 0, 0);
  c.restore();
}
export function gradedForeground(saturation: number, draw: () => void) {
  foregroundContext.clearRect(0, 0, W, H);
  withRenderTarget(foregroundContext, draw);
  c.save();
  c.filter = `saturate(${saturation})`;
  c.drawImage(foreground, 0, 0);
  c.restore();
}
