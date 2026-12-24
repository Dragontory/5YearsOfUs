import type { Rect } from './geometry';
import type { Vector2Like } from './movement';

/** How far to one side she may be nudged around a corner, in pixels. */
export const CORNER_REACH = 6;
/** How far ahead to look for what is in the way, in pixels. */
const PROBE = 2;
/** Shrinks each test so that only touching something doesn't count as running into it. */
const INSET = 0.25;

const shifted = (rect: Rect, dx: number, dy: number): Rect => ({
  x: rect.x + dx + INSET,
  y: rect.y + dy + INSET,
  width: rect.width - 2 * INSET,
  height: rect.height - 2 * INSET,
});

/**
 * Walking straight into the corner of something (a post, the end of a wall): the way to
 * slip past it, sideways, if moving at most `reach` pixels that way would clear it.
 * Null when nothing is in the way, when it is too wide to slip past, when the way is
 * diagonal (the physics already slides along) or when both sides are equally near
 * (straight at the middle of a post). `blocked` says whether feet there would be inside
 * something.
 */
export function cornerNudge(
  feet: Rect,
  direction: Vector2Like,
  blocked: (rect: Rect) => boolean,
  reach = CORNER_REACH,
): Vector2Like | null {
  const along =
    direction.x !== 0 && direction.y === 0
      ? 'x'
      : direction.y !== 0 && direction.x === 0
        ? 'y'
        : null;
  if (!along) return null;
  const forward = Math.sign(along === 'x' ? direction.x : direction.y);
  const ahead = (side: number): Rect =>
    along === 'x' ? shifted(feet, forward * PROBE, side) : shifted(feet, side, forward * PROBE);
  const aside = (side: number): Rect =>
    along === 'x' ? shifted(feet, 0, side) : shifted(feet, side, 0);
  if (!blocked(ahead(0))) return null;
  for (let offset = 1; offset <= reach; offset++) {
    const open = [-1, 1].filter(
      (sign) => !blocked(aside(sign * offset)) && !blocked(ahead(sign * offset)),
    );
    if (open.length === 2) return null;
    const [sign] = open;
    if (sign !== undefined) return along === 'x' ? { x: 0, y: sign } : { x: sign, y: 0 };
  }
  return null;
}
