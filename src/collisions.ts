import type { Collider, Obstacle, Fish } from "./types";
import { obstacleSystem } from "./obstacles";

export const collisionSystem = (() => {
  function overlaps(a: Collider, b: Collider, touchingY = false) {
    const horizontal = Math.abs(a.x - b.x) < a.halfWidth + b.halfWidth;
    const vertical = touchingY
      ? a.minY <= b.maxY && a.maxY >= b.minY
      : a.minY < b.maxY && a.maxY > b.minY;
    return horizontal && vertical;
  }
  function obstacle(x: number, height: number, object: Obstacle) {
    return overlaps(
      { x, halfWidth: 32, minY: height, maxY: height + 85 },
      obstacleSystem.hitbox(object),
    );
  }
  function fish(x: number, height: number, object: Fish) {
    return overlaps(
      { x, halfWidth: 32, minY: height - 10, maxY: height + 85 },
      { x: object.x, halfWidth: 12, minY: object.h, maxY: object.h },
      true,
    );
  }
  return { obstacle, fish };
})();
