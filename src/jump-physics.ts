export const JUMP_SPEED = 760;
const RISE_GRAVITY = 1500;
const FALL_GRAVITY = 2250;
export function stepJump(height: number, velocity: number, dt: number) {
  const wasAirborne = height > 0 || velocity > 0;
  if (!wasAirborne) return { height: 0, velocity: 0, landed: false, impact: 0 };
  if (velocity > 0 && velocity < RISE_GRAVITY * dt) {
    const ascent = velocity / RISE_GRAVITY;
    height += velocity * ascent - (RISE_GRAVITY * ascent * ascent) / 2;
    dt -= ascent;
    velocity = 0;
  }
  const gravity = velocity > 0 ? RISE_GRAVITY : FALL_GRAVITY;
  height += velocity * dt - (gravity * dt * dt) / 2;
  velocity -= gravity * dt;
  const landed = height <= 0;
  return {
    height: Math.max(0, height),
    velocity: landed ? 0 : velocity,
    landed,
    impact: landed ? -velocity : 0,
  };
}
