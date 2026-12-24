import type { Point } from '../../utils/geometry';

/**
 * The rules of the tennis rally, kept free of Phaser so they can be tested: when a swing
 * counts, and where the ball is along its flight. He feeds balls one at a time; she
 * returns each one by swinging as it reaches her. Timings are generous on purpose.
 */
export const RALLY_TIMING = {
  /** A swing this many ms before the ball reaches her still returns it… */
  early: 300,
  /** …and this many ms after. */
  late: 220,
  /** Within this many ms of the perfect moment is a great shot. */
  great: 100,
  /** The return flies back this long. */
  returnFlight: 850,
  /** A missed ball rolls on this long before the next is fed. */
  missRoll: 750,
  /** Pause between balls. */
  between: 650,
  /** Her swing animation; she can't swing again until it is over. */
  swing: 260,
} as const;

/** The first balls come slowest, so the rhythm is easy to pick up. */
export function feedFlightMs(ball: number): number {
  return Math.max(1150, 1500 - ball * 120);
}

export type SwingJudgement = 'great' | 'good' | 'early' | 'late';

/** How a swing `offset` ms from the ball's arrival (negative = before) turns out. */
export function judgeSwing(offset: number): SwingJudgement {
  if (offset < -RALLY_TIMING.early) return 'early';
  if (offset > RALLY_TIMING.late) return 'late';
  return Math.abs(offset) <= RALLY_TIMING.great ? 'great' : 'good';
}

/** A point on the court, and how high above it the ball is. */
export interface BallPoint extends Point {
  readonly height: number;
}

/** Where along the feed the ball bounces. */
const BOUNCE_AT = 0.62;
/** Racket heights: where he strikes it and where it meets her racket. */
export const STRIKE_HEIGHT = 16;
export const HIT_HEIGHT = 14;

/**
 * The fed ball at `t` (0 = leaving his racket, 1 = reaching her racket, beyond 1 = past
 * her): one arc over the net, a bounce, and a smaller arc up to her racket.
 */
export function feedArc(from: Point, to: Point, t: number): BallPoint {
  const x = from.x + (to.x - from.x) * t;
  const y = from.y + (to.y - from.y) * t;
  if (t <= BOUNCE_AT) {
    const s = t / BOUNCE_AT;
    return { x, y, height: STRIKE_HEIGHT * (1 - s) + 4 * 30 * s * (1 - s) };
  }
  const s = (t - BOUNCE_AT) / (1 - BOUNCE_AT);
  return { x, y, height: Math.max(0, HIT_HEIGHT * s + 4 * 12 * s * (1 - s)) };
}

/** Her return at `t` (0–1): one high arc back over the net, landing at `to`. */
export function returnArc(from: Point, to: Point, t: number): BallPoint {
  return {
    x: from.x + (to.x - from.x) * t,
    y: from.y + (to.y - from.y) * t,
    height: HIT_HEIGHT * (1 - t) + 4 * 42 * t * (1 - t),
  };
}

/** The ring's last size: around the ball as it meets her racket (pixels). */
export const RING_TARGET = 6;

/**
 * True while a swing returns the ball: from `early` ms before it reaches her racket to
 * `late` ms after. The ring shows it (bigger and white), not just its color.
 */
export function inSwingWindow(elapsed: number, flight: number): boolean {
  const offset = elapsed - flight;
  return offset >= -RALLY_TIMING.early && offset <= RALLY_TIMING.late;
}

/**
 * The timing ring around her racket: it appears partway through the feed and closes
 * onto the ball exactly when it arrives (radius in pixels, or 0 when hidden).
 */
export function ringRadius(t: number): number {
  const appear = 0.3;
  if (t < appear || t > 1) return 0;
  const s = (t - appear) / (1 - appear);
  return Math.round(28 - 22 * s);
}
