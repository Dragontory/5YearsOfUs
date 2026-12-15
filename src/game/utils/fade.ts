/** Moves an alpha value toward its target at `perSecond` units per second, without overshooting. */
export function stepAlpha(
  current: number,
  target: number,
  deltaMs: number,
  perSecond: number,
): number {
  const step = (perSecond * deltaMs) / 1000;
  return current < target ? Math.min(target, current + step) : Math.max(target, current - step);
}
