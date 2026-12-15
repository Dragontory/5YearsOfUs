export interface Box {
  readonly left: number;
  readonly right: number;
  readonly top: number;
  readonly bottom: number;
}

/**
 * True when a tall prop (tree, lamppost, building) visually covers a character standing
 * behind it: their sprites overlap and the character's feet are above the prop's base.
 */
export function isHiddenBehind(
  character: Box,
  characterBaseY: number,
  prop: Box,
  propBaseY: number,
): boolean {
  const overlaps =
    character.left < prop.right &&
    character.right > prop.left &&
    character.top < prop.bottom &&
    character.bottom > prop.top;
  return overlaps && characterBaseY < propBaseY;
}

/** Moves an alpha value toward its target at `perSecond` units per second. */
export function stepAlpha(
  current: number,
  target: number,
  deltaMs: number,
  perSecond: number,
): number {
  const step = (perSecond * deltaMs) / 1000;
  return current < target ? Math.min(target, current + step) : Math.max(target, current - step);
}
