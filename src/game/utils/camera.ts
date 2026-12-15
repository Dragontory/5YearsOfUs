/**
 * Pure camera math. The camera tracks a floating-point center that eases toward its
 * target, but the scroll actually applied is rounded to whole pixels: that keeps
 * characters and the ground moving in lockstep, so nothing shimmers by a pixel.
 */

/**
 * Frame-rate independent easing: after `halfLifeMs` the remaining distance halves.
 * A half-life of 0 snaps immediately.
 */
export function easeToward(
  current: number,
  target: number,
  deltaMs: number,
  halfLifeMs: number,
): number {
  if (halfLifeMs <= 0 || deltaMs <= 0) {
    return halfLifeMs <= 0 ? target : current;
  }
  const t = 1 - Math.pow(0.5, deltaMs / halfLifeMs);
  const next = current + (target - current) * t;
  // Settle exactly once within a hundredth of a pixel to avoid endless micro-drift.
  return Math.abs(target - next) < 0.01 ? target : next;
}

/**
 * Keeps the view inside the world along one axis. A world smaller than the view is
 * centered instead (useful for small indoor rooms).
 */
export function clampCameraCenter(center: number, viewSize: number, worldSize: number): number {
  if (worldSize <= viewSize) {
    return worldSize / 2;
  }
  const half = viewSize / 2;
  return Math.min(worldSize - half, Math.max(half, center));
}

/** Converts a camera center to the whole-pixel scroll offset Phaser expects. */
export function centerToScroll(center: number, viewSize: number): number {
  return Math.round(center - viewSize / 2);
}
