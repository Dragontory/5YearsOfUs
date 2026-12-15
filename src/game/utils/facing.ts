import type { Vector2Like } from './movement';

export type Facing = 'down' | 'up' | 'left' | 'right';

export const FACINGS: readonly Facing[] = ['down', 'left', 'right', 'up'];

/**
 * Picks which way a character should face while moving.
 *
 * Moving diagonally keeps the current facing if it is one of the two directions being
 * pressed (so the sprite doesn't flicker between poses), otherwise it prefers the side
 * view, which shows the walking stride best.
 */
export function resolveFacing(direction: Vector2Like, previous: Facing): Facing {
  const horizontal: Facing | null = direction.x > 0 ? 'right' : direction.x < 0 ? 'left' : null;
  const vertical: Facing | null = direction.y > 0 ? 'down' : direction.y < 0 ? 'up' : null;

  if (horizontal && vertical) {
    return previous === horizontal || previous === vertical ? previous : horizontal;
  }
  return horizontal ?? vertical ?? previous;
}

/** Unit vector for each facing (screen coordinates: y grows downward). */
export const FACING_VECTORS: Readonly<Record<Facing, Vector2Like>> = {
  down: { x: 0, y: 1 },
  up: { x: 0, y: -1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
};

/**
 * The facing that points along (dx, dy), e.g. for an NPC turning toward the player.
 * The longer axis wins; exact diagonals prefer the front/back view, which reads best
 * face to face. Returns `fallback` for a zero vector.
 */
export function facingToward(dx: number, dy: number, fallback: Facing): Facing {
  if (dx === 0 && dy === 0) return fallback;
  if (Math.abs(dx) > Math.abs(dy)) return dx > 0 ? 'right' : 'left';
  return dy > 0 ? 'down' : 'up';
}
