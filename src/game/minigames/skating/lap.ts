import type { Point, Rect } from '../../utils/geometry';
import { clampToRect, insetRect } from '../../maps/ice';

/**
 * Counts how far someone has gone around a point (the middle of the rink), in either
 * direction. Going back undoes progress; spinning on the spot near the middle doesn't
 * count.
 */
export class LapTracker {
  private readonly center: Point;
  private readonly minRadius: number;
  private lastAngle: number | null = null;
  private total = 0;

  constructor(center: Point, minRadius = 24) {
    this.center = center;
    this.minRadius = minRadius;
  }

  update(position: Point): void {
    const dx = position.x - this.center.x;
    const dy = position.y - this.center.y;
    if (Math.hypot(dx, dy) < this.minRadius) {
      this.lastAngle = null;
      return;
    }
    const angle = Math.atan2(dy, dx);
    if (this.lastAngle !== null) {
      let delta = angle - this.lastAngle;
      if (delta > Math.PI) delta -= 2 * Math.PI;
      if (delta < -Math.PI) delta += 2 * Math.PI;
      this.total += delta;
    }
    this.lastAngle = angle;
  }

  /** Laps completed, counting whichever direction she has gone furthest (0, 0.25, … 1, …). */
  get laps(): number {
    return Math.abs(this.total) / (2 * Math.PI);
  }
}

/**
 * Where he skates while skating together: beside her, on the side toward the middle of
 * the rink (there is always room there), a little behind, and never closer than
 * `margin` to the boards. Skating across the screen, "beside her" is straight above or
 * below her, so he drops back a further `stagger` to stay in view instead of hiding
 * behind her.
 */
export function companionTarget(
  her: Point,
  heading: Point,
  center: Point,
  ice: Rect,
  options: {
    readonly side?: number;
    readonly behind?: number;
    readonly stagger?: number;
    readonly margin?: number;
  } = {},
): Point {
  const side = options.side ?? 16;
  const length = Math.hypot(heading.x, heading.y) || 1;
  const hx = heading.x / length;
  const hy = heading.y / length;
  const behind = (options.behind ?? 3) + (options.stagger ?? 9) * Math.abs(hx);
  // The two sideways directions; pick the one facing the middle.
  let px = -hy;
  let py = hx;
  if (px * (center.x - her.x) + py * (center.y - her.y) < 0) {
    px = -px;
    py = -py;
  }
  const target = { x: her.x + px * side - hx * behind, y: her.y + py * side - hy * behind };
  return clampToRect(target, insetRect(ice, options.margin ?? 12));
}
