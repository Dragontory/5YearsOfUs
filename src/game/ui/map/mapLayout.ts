/**
 * The chapter map's layout, in map pixels. The map is an illustration of the journey
 * (Ohio in the east, the California coast in the west), not an accurate atlas: move the
 * stops freely. Chapters without a known place sit along the route.
 */
export const MAP_SIZE = { width: 440, height: 188 } as const;

export interface MapPoint {
  readonly x: number;
  readonly y: number;
}

/** Where each chapter's marker sits, by location id. Every chapter needs one. */
export const MAP_STOPS: Readonly<Record<string, MapPoint>> = {
  mvrc: { x: 420, y: 40 },
  'ice-skating': { x: 398, y: 56 },
  'beachwood-park': { x: 414, y: 82 },
  cleveland: { x: 378, y: 74 },
  zoo: { x: 356, y: 98 },
  'ohio-state': { x: 372, y: 136 },
  'ucsd-san-diego': { x: 64, y: 164 },
  disneyland: { x: 104, y: 98 },
  'newport-beach': { x: 62, y: 124 },
  food: { x: 116, y: 60 },
  anniversary: { x: 170, y: 92 },
};

/** Region names written on the map. */
export const MAP_LABELS: readonly (MapPoint & { readonly text: string })[] = [
  { text: 'California', x: 112, y: 176 },
  { text: 'Ohio', x: 400, y: 160 },
];

/** Dots along a straight line from a to b, every `spacing` pixels (ends excluded). */
export function dottedLine(a: MapPoint, b: MapPoint, spacing: number): MapPoint[] {
  const length = Math.hypot(b.x - a.x, b.y - a.y);
  const count = Math.floor(length / spacing);
  const dots: MapPoint[] = [];
  for (let i = 1; i < count; i++) {
    const t = (i * spacing) / length;
    dots.push({ x: Math.round(a.x + (b.x - a.x) * t), y: Math.round(a.y + (b.y - a.y) * t) });
  }
  return dots;
}
