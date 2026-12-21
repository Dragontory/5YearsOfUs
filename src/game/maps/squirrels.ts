import { GAME_CONFIG } from '../config/gameConfig';
import type { Point } from '../utils/geometry';
import type { Rng } from '../utils/random';
import type { MapDefinition } from './mapTypes';
import { TILESETS } from './tilesets';
import { distanceToSegment } from './walkways';
import { birdPerches } from './wildlife';

/**
 * Squirrels on the lawns: they forage, sit up, bound a little way and forage again, and
 * when someone comes close they dash off across the grass. The pure part
 * (scenes/location/Squirrels.ts draws them).
 */

export const SQUIRREL = {
  /** Closer than this (pixels), and a squirrel dashes off. */
  wary: 30,
  /** Bounding about, and dashing away (pixels per second). */
  hopSpeed: 30,
  dashSpeed: 105,
  /** How far one bound takes it (pixels). */
  hop: { min: 14, max: 44 },
  /** How far it dashes (pixels). */
  dash: { min: 48, max: 96 },
  /** Foraging between bounds (ms). */
  pauseMs: { min: 900, max: 3600 },
  /** The chance it sits up while foraging. */
  sitChance: 0.4,
} as const;

/** The ground squirrels forage on. */
const GRASSY: ReadonlySet<string> = new Set(['grass', 'grass-2', 'lawn', 'lawn-alt', 'mulch']);

/**
 * Where squirrels forage: open ground (as birds land on) that is grass or lawn, off the
 * walkways and roads. They cross anything when dashing off.
 */
export function squirrelSpots(map: MapDefinition): Point[] {
  const tile = GAME_CONFIG.tileSize;
  const names: readonly string[] = TILESETS[map.tileset].tiles;
  const segments = map.walkways.flatMap((walkway) =>
    walkway.points.slice(1).map((point, index) => {
      const from = walkway.points[index]!;
      return {
        a: { x: from.x * tile, y: from.y * tile },
        b: { x: point.x * tile, y: point.y * tile },
        clear: (walkway.width * tile) / 2 + 4,
      };
    }),
  );
  return birdPerches(map).filter((spot) => {
    const name = names[map.tiles[Math.floor(spot.y / tile)]?.[Math.floor(spot.x / tile)] ?? -1];
    return (
      name !== undefined &&
      GRASSY.has(name) &&
      segments.every(({ a, b, clear }) => distanceToSegment(spot, a, b) >= clear)
    );
  });
}

/** Somewhere to bound to: a spot from `spots` within reach of `from` (undefined if none). */
export function nextBound(from: Point, spots: readonly Point[], rng: Rng): Point | undefined {
  const near = spots.filter((spot) => {
    const distance = Math.hypot(spot.x - from.x, spot.y - from.y);
    return distance >= SQUIRREL.hop.min && distance <= SQUIRREL.hop.max;
  });
  const spot = near[Math.floor(rng() * near.length)];
  if (!spot) return undefined;
  return { x: spot.x + (rng() - 0.5) * 10, y: spot.y + (rng() - 0.5) * 8 };
}

/** The person nearest `from`, if any is closer than SQUIRREL.wary. */
export function startledBy(from: Point, people: readonly Point[]): Point | undefined {
  let nearest: Point | undefined;
  let best: number = SQUIRREL.wary;
  for (const person of people) {
    const distance = Math.hypot(person.x - from.x, person.y - from.y);
    if (distance < best) {
      best = distance;
      nearest = person;
    }
  }
  return nearest;
}

/**
 * Where a startled squirrel runs: the spot in dashing range that leads most directly away
 * from whoever startled it. Undefined if no spot is in range.
 */
export function dashAway(from: Point, startler: Point, spots: readonly Point[]): Point | undefined {
  const away = { x: from.x - startler.x, y: from.y - startler.y };
  const length = Math.hypot(away.x, away.y) || 1;
  let best: Point | undefined;
  let bestScore = -Infinity;
  for (const spot of spots) {
    const dx = spot.x - from.x;
    const dy = spot.y - from.y;
    const distance = Math.hypot(dx, dy);
    if (distance < SQUIRREL.dash.min || distance > SQUIRREL.dash.max) continue;
    const score = (dx * away.x + dy * away.y) / (length * distance);
    if (score > bestScore) {
      bestScore = score;
      best = spot;
    }
  }
  return best;
}
