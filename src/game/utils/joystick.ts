import type { DirectionalInput } from './movement';

export const NO_DIRECTION: DirectionalInput = { up: false, down: false, left: false, right: false };

/**
 * Converts a joystick drag (screen pixels, y pointing down) into one of eight directions.
 * Drags shorter than `deadZone × radius` count as no input, so a resting thumb doesn't
 * cause drifting.
 */
export function joystickToDirections(
  dx: number,
  dy: number,
  radius: number,
  deadZone = 0.3,
): DirectionalInput {
  if (Math.hypot(dx, dy) < radius * deadZone) {
    return NO_DIRECTION;
  }
  // 0 = right, 2 = down, ±4 = left, -2 = up (45° sectors).
  const sector = Math.round(Math.atan2(dy, dx) / (Math.PI / 4));
  return {
    right: sector >= -1 && sector <= 1,
    down: sector >= 1 && sector <= 3,
    left: sector >= 3 || sector <= -3,
    up: sector >= -3 && sector <= -1,
  };
}

/** True when any of several input sources is pressing each direction. */
export function combineDirections(inputs: readonly DirectionalInput[]): DirectionalInput {
  return {
    up: inputs.some((input) => input.up),
    down: inputs.some((input) => input.down),
    left: inputs.some((input) => input.left),
    right: inputs.some((input) => input.right),
  };
}
