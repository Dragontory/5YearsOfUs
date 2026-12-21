import { GAME_CONFIG } from '../config/gameConfig';
import type { Point } from '../utils/geometry';
import type { MapWalkway } from './mapTypes';

/**
 * Walkways: straight paved paths between points, drawn over the ground at any angle (the
 * Oval's diagonals), unlike tiles. They are only a picture, so anyone can walk anywhere;
 * students walk along them. This is the pure part, tested without a game running.
 */

/** Widest a walkway can be, in tiles. */
export const MAX_WALKWAY_WIDTH = 4;

/** A point where walkways meet or end, in world pixels, and the points it leads to. */
export interface WalkNode {
  readonly x: number;
  readonly y: number;
  /** Indices of the nodes joined to this one by a walkway. */
  readonly links: number[];
}

/**
 * The walkways as a network: every point of every walkway is a node, joined to the points
 * before and after it. Points at the same place (two walkways meeting) are one node.
 */
export function walkwayGraph(walkways: readonly MapWalkway[]): WalkNode[] {
  const tile = GAME_CONFIG.tileSize;
  const nodes: WalkNode[] = [];
  const byPlace = new Map<string, number>();
  const nodeAt = (x: number, y: number): number => {
    const key = `${x},${y}`;
    const found = byPlace.get(key);
    if (found !== undefined) return found;
    nodes.push({ x: x * tile, y: y * tile, links: [] });
    byPlace.set(key, nodes.length - 1);
    return nodes.length - 1;
  };
  for (const walkway of walkways) {
    let previous: number | undefined;
    for (const point of walkway.points) {
      const index = nodeAt(point.x, point.y);
      if (previous !== undefined && previous !== index) {
        const a = nodes[previous]!;
        const b = nodes[index]!;
        if (!a.links.includes(index)) a.links.push(index);
        if (!b.links.includes(previous)) b.links.push(previous);
      }
      previous = index;
    }
  }
  return nodes;
}

/**
 * Ends of the network (a node with one walkway): a building's door or the edge of the
 * map, where students go in and come out.
 */
export function walkwayDoors(graph: readonly WalkNode[]): number[] {
  return graph.flatMap((node, index) => (node.links.length === 1 ? [index] : []));
}

/** Distance from a point to the segment a–b. */
export function distanceToSegment(point: Point, a: Point, b: Point): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const length = dx * dx + dy * dy;
  const t =
    length === 0
      ? 0
      : Math.max(0, Math.min(1, ((point.x - a.x) * dx + (point.y - a.y) * dy) / length));
  return Math.hypot(point.x - (a.x + dx * t), point.y - (a.y + dy * t));
}

/**
 * For every pixel of a map, how far inside the nearest walkway it is (pixels; positive
 * inside, negative outside). Ends and corners are rounded, so walkways join smoothly.
 * Pixels more than `margin` outside every walkway are left at -Infinity.
 */
export function walkwayField(
  walkways: readonly MapWalkway[],
  width: number,
  height: number,
  margin: number,
): Float32Array {
  const tile = GAME_CONFIG.tileSize;
  const field = new Float32Array(width * height).fill(-Infinity);
  for (const walkway of walkways) {
    const half = (walkway.width * tile) / 2;
    for (let i = 0; i + 1 < walkway.points.length; i++) {
      const a = { x: walkway.points[i]!.x * tile, y: walkway.points[i]!.y * tile };
      const b = { x: walkway.points[i + 1]!.x * tile, y: walkway.points[i + 1]!.y * tile };
      const reach = half + margin;
      const left = Math.max(0, Math.floor(Math.min(a.x, b.x) - reach));
      const right = Math.min(width - 1, Math.ceil(Math.max(a.x, b.x) + reach));
      const top = Math.max(0, Math.floor(Math.min(a.y, b.y) - reach));
      const bottom = Math.min(height - 1, Math.ceil(Math.max(a.y, b.y) + reach));
      for (let y = top; y <= bottom; y++) {
        for (let x = left; x <= right; x++) {
          const inside = half - distanceToSegment({ x: x + 0.5, y: y + 0.5 }, a, b);
          const index = y * width + x;
          if (inside > field[index]!) field[index] = inside;
        }
      }
    }
  }
  return field;
}
