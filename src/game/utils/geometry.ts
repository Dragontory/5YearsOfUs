export interface Point {
  readonly x: number;
  readonly y: number;
}

/** Axis-aligned rectangle; (x, y) is the top-left corner. */
export interface Rect {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

/** The point inside (or on the edge of) a rectangle that is closest to `point`. */
export function closestPointOnRect(point: Point, rect: Rect): Point {
  return {
    x: Math.max(rect.x, Math.min(rect.x + rect.width, point.x)),
    y: Math.max(rect.y, Math.min(rect.y + rect.height, point.y)),
  };
}

/** Rectangle of the given size whose bottom edge is centered on a base point. */
export function rectAboveBase(base: Point, width: number, height: number): Rect {
  return { x: base.x - width / 2, y: base.y - height, width, height };
}

/** True when two rectangles overlap (touching edges don't count). */
export function rectsOverlap(a: Rect, b: Rect): boolean {
  return a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;
}
