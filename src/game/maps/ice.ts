import { GAME_CONFIG } from '../config/gameConfig';
import type { Point, Rect } from '../utils/geometry';
import { tileRects, type TileRect } from './collision';
import type { MapDefinition } from './mapTypes';
import { iceTileIndices } from './tilesets';

/** True when the tile under a world position (e.g. someone's feet) is ice. */
export function isIceAt(map: MapDefinition, x: number, y: number): boolean {
  const tile = GAME_CONFIG.tileSize;
  // Feet rest on the bottom edge of their tile: look just above it.
  const index = map.tiles[Math.floor((y - 1) / tile)]?.[Math.floor(x / tile)];
  return index !== undefined && iceTileIndices(map.tileset).has(index);
}

/** The map's ice as a few rectangles of tiles (empty when there is none). */
export function iceTileRects(map: MapDefinition): TileRect[] {
  return tileRects(map, iceTileIndices(map.tileset));
}

/** The smallest world-pixel rectangle around all of the map's ice, or null. */
export function iceBounds(map: MapDefinition): Rect | null {
  const rects = iceTileRects(map);
  if (rects.length === 0) return null;
  const tile = GAME_CONFIG.tileSize;
  const left = Math.min(...rects.map((rect) => rect.x));
  const top = Math.min(...rects.map((rect) => rect.y));
  const right = Math.max(...rects.map((rect) => rect.x + rect.width));
  const bottom = Math.max(...rects.map((rect) => rect.y + rect.height));
  return {
    x: left * tile,
    y: top * tile,
    width: (right - left) * tile,
    height: (bottom - top) * tile,
  };
}

/** A rectangle shrunk by `inset` on every side (never below a point). */
export function insetRect(rect: Rect, inset: number): Rect {
  const dx = Math.min(inset, rect.width / 2);
  const dy = Math.min(inset, rect.height / 2);
  return {
    x: rect.x + dx,
    y: rect.y + dy,
    width: rect.width - 2 * dx,
    height: rect.height - 2 * dy,
  };
}

export function rectCenter(rect: Rect): Point {
  return { x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 };
}

/** The point of `rect` closest to `point` (the point itself when inside). */
export function clampToRect(point: Point, rect: Rect): Point {
  return {
    x: Math.max(rect.x, Math.min(rect.x + rect.width, point.x)),
    y: Math.max(rect.y, Math.min(rect.y + rect.height, point.y)),
  };
}

/**
 * A loop around a rectangle with rounded corners, like the path skaters follow around
 * a rink. Distances are measured along the loop, counterclockwise on screen (left along
 * the top, down the left side, right along the bottom, up the right side).
 */
export class Loop {
  readonly rect: Rect;
  readonly radius: number;
  readonly length: number;
  private readonly straightX: number;
  private readonly straightY: number;
  private readonly arc: number;

  constructor(rect: Rect, radius: number) {
    this.rect = rect;
    this.radius = Math.max(0, Math.min(radius, rect.width / 2, rect.height / 2));
    this.straightX = rect.width - 2 * this.radius;
    this.straightY = rect.height - 2 * this.radius;
    this.arc = (Math.PI / 2) * this.radius;
    this.length = 2 * this.straightX + 2 * this.straightY + 4 * this.arc;
  }

  /** The point `distance` along the loop, and the direction of travel there (radians). */
  at(distance: number): { readonly x: number; readonly y: number; readonly heading: number } {
    const { x, y, width, height } = this.rect;
    const r = this.radius;
    let d = ((distance % this.length) + this.length) % this.length;
    // Corner centers, in travel order: top-left, bottom-left, bottom-right, top-right.
    const corners = [
      { cx: x + r, cy: y + r },
      { cx: x + r, cy: y + height - r },
      { cx: x + width - r, cy: y + height - r },
      { cx: x + width - r, cy: y + r },
    ];
    // Straights start where the previous corner ends: top (leftward), left (down),
    // bottom (rightward), right (up). Each is followed by a quarter turn to the left.
    const straights = [
      { from: { x: x + width - r, y }, dir: { x: -1, y: 0 }, length: this.straightX },
      { from: { x, y: y + r }, dir: { x: 0, y: 1 }, length: this.straightY },
      { from: { x: x + r, y: y + height }, dir: { x: 1, y: 0 }, length: this.straightX },
      { from: { x: x + width, y: y + height - r }, dir: { x: 0, y: -1 }, length: this.straightY },
    ];
    // Start angle of each corner arc (screen angles, y down), sweeping by +90°.
    const arcStart = [-Math.PI / 2, Math.PI, Math.PI / 2, 0];
    for (let side = 0; side < 4; side++) {
      const straight = straights[side]!;
      if (d <= straight.length) {
        return {
          x: straight.from.x + straight.dir.x * d,
          y: straight.from.y + straight.dir.y * d,
          heading: Math.atan2(straight.dir.y, straight.dir.x),
        };
      }
      d -= straight.length;
      if (d <= this.arc || side === 3) {
        const corner = corners[side]!;
        const angle = arcStart[side]! - (r > 0 ? Math.min(d, this.arc) / r : 0);
        return {
          x: corner.cx + Math.cos(angle) * r,
          y: corner.cy + Math.sin(angle) * r,
          heading: angle - Math.PI / 2,
        };
      }
      d -= this.arc;
    }
    return { x: x + width - r, y, heading: Math.PI };
  }
}
