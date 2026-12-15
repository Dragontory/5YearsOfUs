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
