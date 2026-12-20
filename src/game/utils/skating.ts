import type { Point } from './geometry';
import type { Vector2Like } from './movement';

/**
 * Movement on ice: speed builds up gently and fades into a glide when the keys are let
 * go. Deliberately mild, so skating feels different from walking without ever feeling
 * slippery or out of control.
 */
export interface SkateTuning {
  /** Top speed on the ice (walking is 80). */
  readonly maxSpeed: number;
  /** How quickly the velocity follows the keys: the gap shrinks by 1/e every 1/response s. */
  readonly response: number;
  /** How quickly she slows down while coasting. */
  readonly friction: number;
  /** How quickly she stops while something else holds her still (a dialogue, a menu). */
  readonly brake: number;
  /** Below this speed, coasting ends in a stop. */
  readonly restSpeed: number;
}

export const SKATING: SkateTuning = {
  maxSpeed: 92,
  response: 3.4,
  friction: 2.1,
  brake: 9,
  restSpeed: 4,
};

/**
 * The next velocity on ice. `direction` is the unit movement vector from the keys (zero
 * when none are held); `seconds` the time since the last step. Exponential smoothing
 * makes the result the same whatever the frame rate.
 */
export function skateVelocity(
  current: Vector2Like,
  direction: Vector2Like,
  seconds: number,
  options: { readonly braking?: boolean } = {},
  tuning: SkateTuning = SKATING,
): Vector2Like {
  const steering = !options.braking && (direction.x !== 0 || direction.y !== 0);
  const target = steering
    ? { x: direction.x * tuning.maxSpeed, y: direction.y * tuning.maxSpeed }
    : { x: 0, y: 0 };
  const rate = options.braking ? tuning.brake : steering ? tuning.response : tuning.friction;
  const keep = Math.exp(-rate * Math.max(0, seconds));
  let x = target.x + (current.x - target.x) * keep;
  let y = target.y + (current.y - target.y) * keep;

  const speed = Math.hypot(x, y);
  if (speed > tuning.maxSpeed) {
    x *= tuning.maxSpeed / speed;
    y *= tuning.maxSpeed / speed;
  } else if (!steering && speed < tuning.restSpeed) {
    return { x: 0, y: 0 };
  }
  return { x, y };
}

/**
 * Background skaters passing people on the ice: they look `lookAhead` pixels ahead for
 * anyone within `clear` of their path, and pass with a `berth`, straying at most
 * `inward` toward the middle of the rink or `outward` toward the boards, at `speed`
 * pixels per second.
 */
export const SWERVE = {
  clear: 22,
  lookAhead: 18,
  berth: 20,
  inward: 44,
  outward: 12,
  speed: 48,
} as const;

/**
 * How far from its lane (toward the middle, or negative toward the boards) a skater
 * should be to pass whoever is just ahead of it: on the side with more room, keeping
 * a berth. Zero when nobody is in the way.
 */
export function swerveAround(
  lane: Point,
  heading: Point,
  inward: Point,
  current: number,
  others: readonly Point[],
): number {
  let goal = 0;
  for (const other of others) {
    const dx = other.x - lane.x;
    const dy = other.y - lane.y;
    const along = dx * heading.x + dy * heading.y;
    if (along < -SWERVE.clear / 2 || along > SWERVE.lookAhead + SWERVE.clear) continue;
    const across = dx * inward.x + dy * inward.y;
    if (Math.abs(across - current) >= SWERVE.clear) continue;
    // Pass on the inside, unless they are inside the lane and there's room on the outside.
    const outside = across - SWERVE.berth;
    const inside = across + SWERVE.berth;
    const passOutside = across > 4 && outside >= -SWERVE.outward;
    const wanted = passOutside ? outside : Math.min(inside, SWERVE.inward);
    if (Math.abs(wanted) > Math.abs(goal)) goal = wanted;
  }
  return goal;
}
