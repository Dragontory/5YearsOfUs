/** Which movement directions are currently held, independent of the input device. */
export interface DirectionalInput {
  readonly up: boolean;
  readonly down: boolean;
  readonly left: boolean;
  readonly right: boolean;
}

export interface Vector2Like {
  readonly x: number;
  readonly y: number;
}

/**
 * Turns held directions into a unit-length movement vector.
 *
 * Opposite directions cancel out, and diagonals are normalized so that moving
 * diagonally is not ~41% faster than moving in a straight line.
 */
export function getMovementVector(input: DirectionalInput): Vector2Like {
  const x = Number(input.right) - Number(input.left);
  const y = Number(input.down) - Number(input.up);
  if (x === 0 && y === 0) {
    return { x: 0, y: 0 };
  }
  const length = Math.hypot(x, y);
  return { x: x / length, y: y / length };
}
