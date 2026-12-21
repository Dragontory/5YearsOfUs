import type { Point } from './geometry';

/** How far apart (pixels) the remembered footsteps are, and how much trail is kept. */
const STEP = 3;
const KEEP = 400;

/**
 * Following someone by walking where they walked: the leader's footsteps are
 * remembered, and the follower aims for the spot `gap` pixels back along them. Going
 * the way the leader went, the follower rounds corners and obstacles the same way
 * instead of cutting through them.
 */
export class FollowTrail {
  readonly gap: number;
  /** Oldest first; the leader is past the last one. */
  private steps: Point[] = [];

  constructor(gap: number) {
    this.gap = gap;
  }

  /** Starts over: a straight trail from the follower to the leader. */
  reset(follower: Point, leader: Point): void {
    this.steps = [];
    const distance = Math.hypot(leader.x - follower.x, leader.y - follower.y);
    const count = Math.max(1, Math.ceil(distance / STEP));
    for (let i = 0; i <= count; i++) {
      const t = i / count;
      this.steps.push({
        x: follower.x + (leader.x - follower.x) * t,
        y: follower.y + (leader.y - follower.y) * t,
      });
    }
  }

  /** Call every frame with the leader's position. */
  record(leader: Point): void {
    const last = this.steps[this.steps.length - 1];
    if (last && Math.hypot(leader.x - last.x, leader.y - last.y) < STEP) return;
    this.steps.push({ x: leader.x, y: leader.y });
    // Forget footsteps far behind.
    let length = 0;
    for (let i = this.steps.length - 1; i > 0; i--) {
      const a = this.steps[i]!;
      const b = this.steps[i - 1]!;
      length += Math.hypot(a.x - b.x, a.y - b.y);
      if (length > KEEP) {
        this.steps = this.steps.slice(i - 1);
        break;
      }
    }
  }

  /**
   * Where the follower should be: `gap` pixels back along the trail from the leader, or
   * the oldest footstep if the trail is shorter than that.
   */
  target(leader: Point): Point {
    let previous = leader;
    let walked = 0;
    for (let i = this.steps.length - 1; i >= 0; i--) {
      const step = this.steps[i]!;
      const length = Math.hypot(previous.x - step.x, previous.y - step.y);
      if (walked + length >= this.gap && length > 0) {
        const t = (this.gap - walked) / length;
        return {
          x: previous.x + (step.x - previous.x) * t,
          y: previous.y + (step.y - previous.y) * t,
        };
      }
      walked += length;
      previous = step;
    }
    return previous;
  }
}

/**
 * How fast the follower walks toward its target: the leader's speed, plus a bit to make
 * up the distance, never more than `top`. Zero once close enough.
 */
export function followSpeed(distance: number, leaderSpeed: number, top: number): number {
  if (distance < 1.5) return 0;
  return Math.min(top, leaderSpeed + distance * 3);
}

/**
 * Pushing past a follower: walking into him she stops beside him (to talk, say), but
 * pushing on into him for a moment she slips past, so he never stands in her way.
 * Collisions come back once their feet are apart again.
 */
export const SLIP = {
  /** Pushing into him this long (ms) lets her through: longer than a bump to talk. */
  ms: 400,
  /** Feet this close (pixels each way) are touching, or overlapping. */
  touchX: 11,
  touchY: 7,
} as const;

export class SlipPast {
  private pushedMs = 0;
  private slipping = false;

  /** True while she may walk through him. */
  get isSlipping(): boolean {
    return this.slipping;
  }

  reset(): void {
    this.pushedMs = 0;
    this.slipping = false;
  }

  /**
   * Feed where she is, where he is and the way the controls push her; returns whether
   * the two of them collide now.
   */
  update(her: Point, him: Point, pushing: Point, deltaMs: number): boolean {
    const dx = him.x - her.x;
    const dy = him.y - her.y;
    const touching = Math.abs(dx) <= SLIP.touchX && Math.abs(dy) <= SLIP.touchY;
    if (this.slipping) {
      if (!touching) this.reset();
      return !this.slipping;
    }
    const into = touching && pushing.x * dx + pushing.y * dy > 0;
    this.pushedMs = into ? this.pushedMs + deltaMs : 0;
    if (this.pushedMs >= SLIP.ms) {
      this.slipping = true;
      this.pushedMs = 0;
    }
    return !this.slipping;
  }
}
