import type { Point } from '../utils/geometry';
import type { Rng } from '../utils/random';
import type { WalkNode } from './walkways';

/**
 * How students walk about campus: along the walkways from junction to junction, keeping
 * to the right, stepping aside for whoever is in the way, and going in and out of the
 * buildings at the walkways' ends. The pure part (scenes/location/Students.ts draws them).
 */

export const STUDENT = {
  /** Walking speed range (pixels per second); she walks at 80. */
  speed: { min: 34, max: 46 },
  /** How far right of the middle of a walkway they keep (pixels). */
  lane: 5,
  /** Furthest they step aside for someone (pixels from their lane). */
  sidestep: 14,
  /** How fast they step aside (pixels per second). */
  sidestepSpeed: 30,
  /** Somebody this close ahead (pixels) makes them look for a way past. */
  lookAhead: 26,
  /** Somebody this close in front, and they wait. */
  tooClose: 11,
  /** How long they spend inside a building before coming out of one (ms). */
  insideMs: { min: 2500, max: 9000 },
  /** Fading in or out at a door (ms). */
  fadeMs: 450,
  /** At a junction, the chance they stop for a moment (to check a phone, say). */
  pauseChance: 0.18,
  pauseMs: { min: 1200, max: 3200 },
} as const;

/**
 * Where to walk next from node `at`, having come from `from`: any other walkway at a
 * junction, or back the way they came at a dead end. Undefined if `at` leads nowhere.
 */
export function nextNode(
  graph: readonly WalkNode[],
  from: number,
  at: number,
  rng: Rng,
): number | undefined {
  const links = graph[at]?.links ?? [];
  const onward = links.filter((link) => link !== from);
  const choices = onward.length > 0 ? onward : links;
  return choices[Math.floor(rng() * choices.length)];
}

/** A unit vector along a → b (zero for the same point). */
export function headingBetween(a: Point, b: Point): Point {
  const length = Math.hypot(b.x - a.x, b.y - a.y);
  return length === 0 ? { x: 0, y: 0 } : { x: (b.x - a.x) / length, y: (b.y - a.y) / length };
}

/** To the right of a heading (screen coordinates: y grows downward). */
export function rightOf(heading: Point): Point {
  return { x: -heading.y, y: heading.x };
}

/**
 * How far right of their lane (negative: left) a student should be to pass the people
 * ahead: away from whoever is nearest the lane, up to STUDENT.sidestep. Zero when nobody
 * is in the way.
 */
export function sidestep(
  lane: Point,
  heading: Point,
  current: number,
  others: readonly Point[],
): number {
  const right = rightOf(heading);
  let goal = 0;
  let nearest = Infinity;
  for (const other of others) {
    const dx = other.x - lane.x;
    const dy = other.y - lane.y;
    const along = dx * heading.x + dy * heading.y;
    if (along < -4 || along > STUDENT.lookAhead) continue;
    const across = dx * right.x + dy * right.y;
    if (Math.abs(across - current) >= 12) continue;
    if (along >= nearest) continue;
    nearest = along;
    // Pass on the side with more room: right of them if they are left of the lane.
    goal =
      across <= 0
        ? Math.min(across + 12, STUDENT.sidestep)
        : Math.max(across - 12, -STUDENT.sidestep);
  }
  return goal;
}

/** True when someone stands right in front of a student at `position` walking `heading`. */
export function isBlocked(position: Point, heading: Point, others: readonly Point[]): boolean {
  const right = rightOf(heading);
  return others.some((other) => {
    const dx = other.x - position.x;
    const dy = other.y - position.y;
    const along = dx * heading.x + dy * heading.y;
    const across = Math.abs(dx * right.x + dy * right.y);
    return along > 0 && along < STUDENT.tooClose && across < 8;
  });
}

/** A whole number of milliseconds in a range. */
export function between(range: { readonly min: number; readonly max: number }, rng: Rng): number {
  return range.min + Math.floor(rng() * (range.max - range.min + 1));
}
