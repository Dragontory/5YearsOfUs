import type { Point } from './geometry';

/** A point along a route, with the direction of travel there (radians, 0 = right). */
export interface RoutePoint extends Point {
  readonly heading: number;
}

/** How far before and after a waypoint the turn starts and ends (at most), in pixels. */
const TURN = 24;
/** Samples per turn: plenty for a smooth walk. */
const SAMPLES = 12;

/**
 * A walk through a few waypoints: straight between them, with each turn rounded off on
 * its inside (the way people really walk round a bend), never swinging out past it. It
 * starts and ends exactly on the first and last waypoints. Measured by distance:
 * `at(d)` is where someone is after walking `d` pixels.
 */
export class Route {
  readonly length: number;
  private readonly points: Point[];
  private readonly distances: number[];

  constructor(waypoints: readonly Point[]) {
    if (waypoints.length < 2) throw new Error('A route needs at least two waypoints.');
    this.points = smooth(waypoints);
    this.distances = [0];
    for (let i = 1; i < this.points.length; i++) {
      const a = this.points[i - 1]!;
      const b = this.points[i]!;
      this.distances.push(this.distances[i - 1]! + Math.hypot(b.x - a.x, b.y - a.y));
    }
    this.length = this.distances[this.distances.length - 1]!;
  }

  get start(): RoutePoint {
    return this.at(0);
  }

  get end(): RoutePoint {
    return this.at(this.length);
  }

  /** Where someone is after walking `distance` pixels (clamped to the route). */
  at(distance: number): RoutePoint {
    const d = Math.max(0, Math.min(this.length, distance));
    // Binary search for the stretch containing d.
    let low = 0;
    let high = this.distances.length - 1;
    while (high - low > 1) {
      const middle = (low + high) >> 1;
      if (this.distances[middle]! <= d) low = middle;
      else high = middle;
    }
    const a = this.points[low]!;
    const b = this.points[high]!;
    const span = this.distances[high]! - this.distances[low]!;
    const t = span > 0 ? (d - this.distances[low]!) / span : 0;
    return {
      x: a.x + (b.x - a.x) * t,
      y: a.y + (b.y - a.y) * t,
      heading: Math.atan2(b.y - a.y, b.x - a.x),
    };
  }

  /** Points every `step` pixels from start to end (end included), e.g. to check the way. */
  sample(step: number): RoutePoint[] {
    const points: RoutePoint[] = [];
    for (let d = 0; d < this.length; d += step) points.push(this.at(d));
    points.push(this.end);
    return points;
  }
}

/** Straight lines, with a gentle curve (a quadratic Bézier) round each inner waypoint. */
function smooth(waypoints: readonly Point[]): Point[] {
  const points: Point[] = [waypoints[0]!];
  for (let i = 1; i < waypoints.length - 1; i++) {
    const before = waypoints[i - 1]!;
    const corner = waypoints[i]!;
    const after = waypoints[i + 1]!;
    const inLength = Math.hypot(corner.x - before.x, corner.y - before.y);
    const outLength = Math.hypot(after.x - corner.x, after.y - corner.y);
    // Never more than half a leg, so neighbouring turns don't overlap.
    const reach = Math.min(TURN, inLength / 2, outLength / 2);
    if (reach <= 0) continue;
    const a = {
      x: corner.x - ((corner.x - before.x) / inLength) * reach,
      y: corner.y - ((corner.y - before.y) / inLength) * reach,
    };
    const b = {
      x: corner.x + ((after.x - corner.x) / outLength) * reach,
      y: corner.y + ((after.y - corner.y) / outLength) * reach,
    };
    for (let s = 0; s <= SAMPLES; s++) {
      const t = s / SAMPLES;
      const u = 1 - t;
      points.push({
        x: u * u * a.x + 2 * u * t * corner.x + t * t * b.x,
        y: u * u * a.y + 2 * u * t * corner.y + t * t * b.y,
      });
    }
  }
  points.push(waypoints[waypoints.length - 1]!);
  return points;
}
