import { GAME_CONFIG } from '../config/gameConfig';
import type { Point } from '../utils/geometry';
import { isSolidTile } from './collision';
import { isSolidProp, propTiles } from './props';
import type { MapDefinition, MapExit } from './mapTypes';

/**
 * The way to an exit, for the trail that shows her the way on once a chapter's memories
 * are found. A distance field is worked out once (how far every tile is from the exit,
 * walking round what's solid); from wherever she stands, going downhill on it is the
 * shortest way there. Without Phaser, so it's tested directly.
 */

/**
 * How far each tile is from the exit (Infinity: no way): pixels of walking, plus a little
 * for each step taken right beside a wall or the map's edge, so the way keeps to the
 * middle of paths rather than scraping along walls.
 */
export interface RouteField {
  readonly width: number;
  readonly height: number;
  readonly distance: Float64Array;
  /** The tiles that can't be walked on (see routeBlocked). */
  readonly blocked: readonly (readonly boolean[])[];
  /** Open tiles a prop's art may hide (see routeHidden): the way keeps out of them. */
  readonly hidden: readonly (readonly boolean[])[];
}

/** A way drawn as straight runs (world pixels), each point with the length left to its end. */
export type TrailPath = readonly { readonly x: number; readonly y: number; readonly d: number }[];

/** A mark on the trail: where it is (world pixels), which way it points, how far to go. */
export interface TrailMark {
  readonly x: number;
  readonly y: number;
  /** 0 east, then clockwise in eighths: 1 south-east, 2 south … 7 north-east. */
  readonly direction: number;
  /** How far from here to the end of the way (world pixels of walking). */
  readonly distance: number;
}

const TILE = GAME_CONFIG.tileSize;
const DIAGONAL = TILE * Math.SQRT2;
/** Extra cost of a step onto a tile, for each solid tile (or map edge) around it. */
const CLEARANCE = 3;
/** A straight run is kept only with this much room either side of it (world pixels). */
const ROOM = 5;
/** Extra cost of a step onto a tile a prop's art may hide. */
const HIDDEN = 8;
/** How many rows above a solid prop its art may hide the ground. */
const HIDDEN_ROWS = 2;
/** The eight neighbours, as [dx, dy]. */
const STEPS: readonly (readonly [number, number])[] = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
  [1, 1],
  [1, -1],
  [-1, 1],
  [-1, -1],
];

/**
 * Tiles that can't be walked on: solid tiles and solid props' footprints. (Unlike the
 * reachability check, people don't count: they move, and he walks with her.)
 */
export function routeBlocked(map: MapDefinition): boolean[][] {
  const blocked = map.tiles.map((row, y) => row.map((_, x) => isSolidTile(map, x, y)));
  for (const prop of map.props) {
    if (!isSolidProp(prop.kind)) continue;
    for (const tile of propTiles(prop)) {
      const row = blocked[tile.y];
      if (row && tile.x >= 0 && tile.x < row.length) row[tile.x] = true;
    }
  }
  return blocked;
}

/**
 * How far every tile is from the exit, walking in eight directions (a diagonal step only
 * where both sides are open, so the way never cuts a corner).
 */
/**
 * Open tiles just behind (above) a solid prop, where its art may stand over the ground:
 * a mark there could be hidden, so the way keeps out of them when it easily can.
 */
export function routeHidden(
  map: MapDefinition,
  blocked: readonly (readonly boolean[])[],
): boolean[][] {
  const hidden = map.tiles.map((row) => row.map(() => false));
  for (const prop of map.props) {
    if (!isSolidProp(prop.kind)) continue;
    const tiles = propTiles(prop);
    const top = Math.min(...tiles.map((tile) => tile.y));
    for (const tile of tiles) {
      if (tile.y !== top) continue;
      for (let up = 1; up <= HIDDEN_ROWS; up++) {
        const row = hidden[tile.y - up];
        if (row && tile.x >= 0 && tile.x < row.length && blocked[tile.y - up]?.[tile.x] === false)
          row[tile.x] = true;
      }
    }
  }
  return hidden;
}

export function routeField(
  map: MapDefinition,
  exit: Pick<MapExit, 'x' | 'y' | 'width' | 'height'>,
  blocked = routeBlocked(map),
): RouteField {
  const hidden = routeHidden(map, blocked);
  const width = map.width;
  const height = map.height;
  const distance = new Float64Array(width * height).fill(Infinity);
  const open = (x: number, y: number): boolean =>
    x >= 0 && y >= 0 && x < width && y < height && blocked[y]?.[x] === false;
  // How crowded each tile is: solid tiles (or the map's edge) among its eight neighbours.
  const crowding = new Uint8Array(width * height);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      let count = 0;
      for (const [dx, dy] of STEPS) if (!open(x + dx, y + dy)) count++;
      crowding[y * width + x] = count;
    }
  }
  const heap = new MinHeap();
  // The exit's own tiles are where the way ends (even any that are drawn solid).
  for (let y = exit.y; y < exit.y + exit.height; y++) {
    for (let x = exit.x; x < exit.x + exit.width; x++) {
      if (x < 0 || y < 0 || x >= width || y >= height) continue;
      distance[y * width + x] = 0;
      heap.push(y * width + x, 0);
    }
  }
  while (heap.size > 0) {
    const [index, cost] = heap.pop();
    if (cost > distance[index]!) continue;
    const x = index % width;
    const y = (index - x) / width;
    for (const [dx, dy] of STEPS) {
      const nx = x + dx;
      const ny = y + dy;
      if (!open(nx, ny)) continue;
      const diagonal = dx !== 0 && dy !== 0;
      if (diagonal && (!open(x + dx, y) || !open(x, y + dy))) continue;
      const at = ny * width + nx;
      const next =
        cost +
        (diagonal ? DIAGONAL : TILE) +
        CLEARANCE * crowding[at]! +
        (hidden[ny]?.[nx] ? HIDDEN : 0);
      if (next < distance[at]!) {
        distance[at] = next;
        heap.push(at, next);
      }
    }
  }
  return { width, height, distance, blocked, hidden };
}

/** The distance from a tile (Infinity outside the map or with no way). */
export function distanceAt(field: RouteField, x: number, y: number): number {
  if (x < 0 || y < 0 || x >= field.width || y >= field.height) return Infinity;
  return field.distance[y * field.width + x]!;
}

/**
 * The tiles from `from` to the exit, going downhill (a tile with no way, such as one
 * half under a bench she's standing beside, starts from the nearest open tile instead).
 * Stops at the exit, after `limit` steps, or once nearer than `until`.
 */
export function routeFrom(
  field: RouteField,
  from: { readonly x: number; readonly y: number },
  options: { readonly limit?: number; readonly until?: number } = {},
): { x: number; y: number }[] {
  const limit = options.limit ?? field.width * field.height;
  const until = options.until ?? 0;
  let here = { x: from.x, y: from.y };
  if (!Number.isFinite(distanceAt(field, here.x, here.y))) {
    const near = nearestWithWay(field, here, 2);
    if (!near) return [];
    here = near;
  }
  const route = [here];
  for (let i = 0; i < limit; i++) {
    const d = distanceAt(field, here.x, here.y);
    if (d <= until || d === 0) break;
    let best = here;
    let bestDistance = d;
    for (const [dx, dy] of STEPS) {
      const nd = distanceAt(field, here.x + dx, here.y + dy);
      // Diagonals only where the field went diagonally (both sides open).
      if (dx !== 0 && dy !== 0) {
        if (!Number.isFinite(distanceAt(field, here.x + dx, here.y))) continue;
        if (!Number.isFinite(distanceAt(field, here.x, here.y + dy))) continue;
      }
      if (nd < bestDistance - 1e-6) {
        bestDistance = nd;
        best = { x: here.x + dx, y: here.y + dy };
      }
    }
    if (best === here) break;
    here = best;
    route.push(here);
  }
  return route;
}

/** How the trail's marks are laid out (world pixels). */
export interface TrailOptions {
  /** One mark every this much walking. */
  readonly spacing: number;
  /** The first at least this far in front of her, and none this close to the exit. */
  readonly ahead: number;
  /** At most this many. */
  readonly count: number;
}

/** The way from a tile, ready for marks: its tiles, its straight runs, where each tile is on them. */
export interface Trail {
  readonly route: readonly { readonly x: number; readonly y: number }[];
  readonly path: TrailPath;
  /** For each tile of the route, the length of the way left from it. */
  readonly left: readonly number[];
}

/** Works out the way from a tile to the exit, straightened. */
export function trailFrom(
  field: RouteField,
  from: { readonly x: number; readonly y: number },
): Trail {
  const route = routeFrom(field, from);
  const { points, indices } = straighten(route, field.blocked, field.hidden);
  const path = withLengths(points);
  return { route, path, left: lengthsLeft(route, path, indices) };
}

/**
 * Marks along the way from `her` (world pixels) to the exit: one every `spacing` pixels
 * of walking, fixed in the world (at whole multiples of `spacing` from the end, so they
 * stay put as she walks), starting at least `ahead` in front of her, `count` of them at
 * most, and none within `ahead` of the exit (its own arrow shows the last bit).
 */
export function trailMarks(field: RouteField, her: Point, options: TrailOptions): TrailMark[] {
  const trail = trailFrom(field, { x: Math.floor(her.x / TILE), y: Math.floor(her.y / TILE) });
  return marksOn(trail.path, trail.left[0] ?? 0, options);
}

/**
 * Where she is on a way worked out before: the step of `route` nearest her tile, if
 * she's on it or right beside it (within `reach` tiles); otherwise -1, a new way is
 * needed. Keeping to one way while she's near it keeps the marks still: in the open
 * there are many ways just as short, side by side.
 */
export function placeOnRoute(
  route: readonly { readonly x: number; readonly y: number }[],
  tile: { readonly x: number; readonly y: number },
  reach = 1,
): number {
  let best = -1;
  let bestGap = Infinity;
  route.forEach((step, index) => {
    const dx = Math.abs(step.x - tile.x);
    const dy = Math.abs(step.y - tile.y);
    if (Math.max(dx, dy) > reach) return;
    // Nearest first; of those, the one further along.
    const gap = Math.hypot(dx, dy);
    if (gap < bestGap || (gap === bestGap && index > best)) {
      best = index;
      bestGap = gap;
    }
  });
  return best;
}

/** The marks on a way for someone with `left` of it still to walk. */
export function marksOn(path: TrailPath, left: number, options: TrailOptions): TrailMark[] {
  const { spacing, ahead, count } = options;
  const nearest = left - ahead;
  const farthest = nearest - spacing * count;
  const marks: TrailMark[] = [];
  // From the first whole step of `spacing` in front of her, toward the exit.
  for (let k = Math.floor(nearest / spacing); k * spacing > farthest; k--) {
    const d = k * spacing;
    if (d < ahead) break;
    const at = pointAt(path, d);
    if (!at) continue;
    marks.push({
      x: Math.round(at.x),
      y: Math.round(at.y),
      direction: eighth(Math.atan2(at.dy, at.dx)),
      distance: d,
    });
  }
  return marks;
}

/**
 * The way as straight runs: from each point, on to the furthest point of the way that
 * can be reached in a straight line with room either side, so a way that steps around
 * the grid becomes a few clean lines. Also says which tile of the route each point is.
 */
export function straighten(
  route: readonly { readonly x: number; readonly y: number }[],
  blocked: readonly (readonly boolean[])[],
  hidden: readonly (readonly boolean[])[] = [],
): { points: Point[]; indices: number[] } {
  const middle = (i: number): Point => ({
    x: (route[i]!.x + 0.5) * TILE,
    y: (route[i]!.y + 0.5) * TILE,
  });
  if (route.length === 0) return { points: [], indices: [] };
  const points = [middle(0)];
  const indices = [0];
  let from = 0;
  while (from < route.length - 1) {
    let to = from + 1;
    for (let j = from + 2; j < route.length; j++) {
      if (!clearLine(middle(from), middle(j), blocked, hidden)) break;
      to = j;
    }
    points.push(middle(to));
    indices.push(to);
    from = to;
  }
  return { points, indices };
}

/**
 * Whether a straight walk from `a` to `b` stays on open tiles, with room either side, and
 * never strays behind a prop (onto a `hidden` tile) unless it starts or ends there.
 */
export function clearLine(
  a: Point,
  b: Point,
  blocked: readonly (readonly boolean[])[],
  hidden: readonly (readonly boolean[])[] = [],
): boolean {
  const tileOf = (point: Point) => ({
    x: Math.floor(point.x / TILE),
    y: Math.floor(point.y / TILE),
  });
  const ends = [tileOf(a), tileOf(b)];
  const length = Math.hypot(b.x - a.x, b.y - a.y);
  if (length === 0) return true;
  const across = { x: -(b.y - a.y) / length, y: (b.x - a.x) / length };
  const steps = Math.ceil(length / 4);
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    for (const side of [0, ROOM, -ROOM]) {
      const x = Math.floor((a.x + (b.x - a.x) * t + across.x * side) / TILE);
      const y = Math.floor((a.y + (b.y - a.y) * t + across.y * side) / TILE);
      if (blocked[y]?.[x] !== false) return false;
      const end = ends.some((tile) => tile.x === x && tile.y === y);
      if (side === 0 && hidden[y]?.[x] && !end) return false;
    }
  }
  return true;
}

/** Points along a way, each with the length of the way left from it to the end. */
export function withLengths(points: readonly Point[]): TrailPath {
  const out = points.map((point) => ({ x: point.x, y: point.y, d: 0 }));
  for (let i = out.length - 2; i >= 0; i--) {
    const a = out[i]!;
    const b = out[i + 1]!;
    a.d = b.d + Math.hypot(b.x - a.x, b.y - a.y);
  }
  return out;
}

/** For each tile of a route, how much of the straightened way is left from it. */
function lengthsLeft(
  route: readonly { readonly x: number; readonly y: number }[],
  path: TrailPath,
  indices: readonly number[],
): number[] {
  const left = new Array<number>(route.length).fill(0);
  for (let j = 0; j < indices.length - 1; j++) {
    const [from, to] = [indices[j]!, indices[j + 1]!];
    const [a, b] = [path[j]!, path[j + 1]!];
    for (let i = from; i <= to; i++) left[i] = a.d - ((a.d - b.d) * (i - from)) / (to - from);
  }
  return left;
}

/** The point on the way with `d` of it left, and the way it's heading there. */
function pointAt(
  path: TrailPath,
  d: number,
): { x: number; y: number; dx: number; dy: number } | null {
  for (let i = 0; i < path.length - 1; i++) {
    const a = path[i]!;
    const b = path[i + 1]!;
    if (d <= a.d && d >= b.d && a.d > b.d) {
      const t = (a.d - d) / (a.d - b.d);
      return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, dx: b.x - a.x, dy: b.y - a.y };
    }
  }
  return null;
}

/** An angle as one of eight directions: 0 east, then clockwise (y grows downward). */
export function eighth(angle: number): number {
  return (Math.round(angle / (Math.PI / 4)) + 8) % 8;
}

function nearestWithWay(
  field: RouteField,
  from: { readonly x: number; readonly y: number },
  radius: number,
): { x: number; y: number } | null {
  let best: { x: number; y: number } | null = null;
  let bestScore = Infinity;
  for (let dy = -radius; dy <= radius; dy++) {
    for (let dx = -radius; dx <= radius; dx++) {
      const d = distanceAt(field, from.x + dx, from.y + dy);
      if (!Number.isFinite(d)) continue;
      // Closest to her first; of those, closest to the exit.
      const score = Math.hypot(dx, dy) * 1000 + d;
      if (score < bestScore) {
        bestScore = score;
        best = { x: from.x + dx, y: from.y + dy };
      }
    }
  }
  return best;
}

/** A small binary heap of [index, cost], cheapest first. */
class MinHeap {
  private readonly items: [number, number][] = [];

  get size(): number {
    return this.items.length;
  }

  push(index: number, cost: number): void {
    const items = this.items;
    items.push([index, cost]);
    let i = items.length - 1;
    while (i > 0) {
      const parent = (i - 1) >> 1;
      if (items[parent]![1] <= cost) break;
      items[i] = items[parent]!;
      i = parent;
    }
    items[i] = [index, cost];
  }

  pop(): [number, number] {
    const items = this.items;
    const top = items[0]!;
    const last = items.pop()!;
    if (items.length > 0) {
      let i = 0;
      for (;;) {
        const left = i * 2 + 1;
        const right = left + 1;
        let smallest = i;
        const smallestCost = (j: number): number => (j === i ? last[1] : items[j]![1]);
        if (left < items.length && items[left]![1] < smallestCost(smallest)) smallest = left;
        if (right < items.length && items[right]![1] < smallestCost(smallest)) smallest = right;
        if (smallest === i) break;
        items[i] = items[smallest]!;
        i = smallest;
      }
      items[i] = last;
    }
    return top;
  }
}
