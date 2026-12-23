import type { MapPoint } from './mapLayout';

/**
 * The way a journey crosses the chapter map (Ohio to California): a plane flies a high
 * arc, a car keeps lower, nearer the ground, and a paper lantern drifts slowly between
 * the two (on to the last place, from chapter 10). Pure, so it can be tested; the overlay
 * that plays it is ui/progress/Journey.ts.
 */

export const JOURNEY_VEHICLES = ['plane', 'car', 'lantern'] as const;
export type JourneyVehicle = (typeof JOURNEY_VEHICLES)[number];

/** How long the trip takes on screen (ms), before the next chapter's title card. */
export const JOURNEY_MS: Readonly<Record<JourneyVehicle, number>> = {
  plane: 3400,
  car: 3800,
  lantern: 4600,
};

/** A gentle curve from one stop to the next: a quadratic Bézier through `control`. */
export interface JourneyPath {
  readonly from: MapPoint;
  readonly control: MapPoint;
  readonly to: MapPoint;
}

/** How high the curve rises, as a share of the distance (upward on the map). */
const ARC: Readonly<Record<JourneyVehicle, number>> = { plane: 0.28, car: 0.08, lantern: 0.22 };

export function journeyPath(from: MapPoint, to: MapPoint, vehicle: JourneyVehicle): JourneyPath {
  const distance = Math.hypot(to.x - from.x, to.y - from.y);
  return {
    from,
    to,
    control: { x: (from.x + to.x) / 2, y: (from.y + to.y) / 2 - distance * ARC[vehicle] },
  };
}

/** The point `t` (0–1) of the way along a path. */
export function pointOnPath(path: JourneyPath, t: number): MapPoint {
  const u = 1 - t;
  return {
    x: u * u * path.from.x + 2 * u * t * path.control.x + t * t * path.to.x,
    y: u * u * path.from.y + 2 * u * t * path.control.y + t * t * path.to.y,
  };
}

/** Which way the path is heading at `t`, as an angle (radians, 0 = east, clockwise). */
export function headingOnPath(path: JourneyPath, t: number): number {
  const u = 1 - t;
  const dx = 2 * u * (path.control.x - path.from.x) + 2 * t * (path.to.x - path.control.x);
  const dy = 2 * u * (path.control.y - path.from.y) + 2 * t * (path.to.y - path.control.y);
  return Math.atan2(dy, dx);
}

/** Slow to start, slow to arrive. */
export function easeInOut(t: number): number {
  const clamped = Math.max(0, Math.min(1, t));
  return clamped < 0.5 ? 2 * clamped * clamped : 1 - (-2 * clamped + 2) ** 2 / 2;
}

/**
 * Dots along the path every `spacing` pixels (measured along the curve), each with the
 * `t` where it lies, so a trail can be drawn up to wherever the vehicle has got to.
 */
export function trailDots(
  path: JourneyPath,
  spacing: number,
): readonly (MapPoint & { readonly t: number })[] {
  const dots: (MapPoint & { t: number })[] = [];
  const steps = 400;
  let previous = pointOnPath(path, 0);
  let travelled = 0;
  let next = spacing;
  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    const point = pointOnPath(path, t);
    travelled += Math.hypot(point.x - previous.x, point.y - previous.y);
    previous = point;
    if (travelled >= next) {
      dots.push({ x: Math.round(point.x), y: Math.round(point.y), t });
      next += spacing;
    }
  }
  return dots;
}

/**
 * Whether walking out of one chapter into its neighbour is a journey, and by what.
 * `via` is the exit she arrives through: "previous" when walking on to the next chapter
 * (the journey of the chapter she leaves), "next" when walking back (the journey of the
 * chapter she returns to, in reverse). Undefined: no journey, just the title card.
 */
export function journeyBetween(
  via: 'next' | 'previous' | 'secret' | undefined,
  leaving: JourneyVehicle | undefined,
  returningTo: JourneyVehicle | undefined,
): JourneyVehicle | undefined {
  if (via === 'previous') return leaving;
  if (via === 'next') return returningTo;
  return undefined;
}
