import { GAME_CONFIG } from '../config/gameConfig';
import type { Point } from '../utils/geometry';
import type { Rng } from '../utils/random';
import { blockedTiles } from './collision';
import type { MapDefinition, MapPoint } from './mapTypes';
import { TILESETS, solidTileIndices, terrainTileIndices } from './tilesets';

/**
 * Where the park's birds and ducks can be, and how they react: the pure part, so it can
 * be tested without a game running (scenes/location/Wildlife.ts draws them).
 */

export const BIRD = {
  /** Closer than this (pixels), and a bird takes off. */
  wary: 34,
  /** How fast it flies off, and how long before it comes back somewhere else (ms). */
  flightSpeed: 95,
  awayMs: { min: 4000, max: 9000 },
  /** It lands no closer than this to anyone. */
  landFar: 90,
} as const;

export const DUCK = {
  speed: 7,
  /** How far a duck paddles before it pauses (pixels, at most). */
  reach: 56,
  pauseMs: { min: 1500, max: 5000 },
} as const;

const tile = (): number => GAME_CONFIG.tileSize;

/** The middle of a tile, in world pixels. */
function middle({ x, y }: MapPoint): Point {
  return { x: (x + 0.5) * tile(), y: (y + 0.5) * tile() };
}

/**
 * Open ground birds can land on: walkable tiles away from walls, water and objects (one
 * tile clear all round), and not in an exit.
 */
export function birdPerches(map: MapDefinition): Point[] {
  const blocked = blockedTiles(map);
  const inExit = (x: number, y: number): boolean =>
    map.exits.some(
      (exit) => x >= exit.x && x < exit.x + exit.width && y >= exit.y && y < exit.y + exit.height,
    );
  const perches: Point[] = [];
  for (let y = 1; y < map.height - 1; y++) {
    for (let x = 1; x < map.width - 1; x++) {
      let clear = !inExit(x, y);
      for (let dy = -1; dy <= 1 && clear; dy++) {
        for (let dx = -1; dx <= 1 && clear; dx++) clear = blocked[y + dy]?.[x + dx] === false;
      }
      if (clear) perches.push(middle({ x, y }));
    }
  }
  return perches;
}

/** Where gulls stand about: open ground on the sand (none without sand). */
export function gullPerches(map: MapDefinition): Point[] {
  const sand = (TILESETS[map.tileset].tiles as readonly string[]).indexOf('sand');
  if (sand < 0) return [];
  const tile = GAME_CONFIG.tileSize;
  return birdPerches(map).filter(
    (point) => map.tiles[Math.floor(point.y / tile)]?.[Math.floor(point.x / tile)] === sand,
  );
}

/** A spot from `spots` at least `far` pixels from everyone (any spot if none is). */
export function pickSpot(
  spots: readonly Point[],
  rng: Rng,
  avoid: readonly Point[],
  far: number,
): Point | undefined {
  const away = spots.filter((spot) =>
    avoid.every((other) => Math.hypot(spot.x - other.x, spot.y - other.y) >= far),
  );
  const from = away.length > 0 ? away : spots;
  return from[Math.floor(rng() * from.length)];
}

/** True when someone has come close enough to startle a bird at `bird`. */
export function isStartled(bird: Point, people: readonly Point[]): boolean {
  return people.some((person) => Math.hypot(bird.x - person.x, bird.y - person.y) < BIRD.wary);
}

/**
 * Which way a startled bird flies: away from whoever is nearest, and upward (birds climb
 * as they go). A unit vector.
 */
export function fleeDirection(bird: Point, people: readonly Point[]): Point {
  let nearest: Point | undefined;
  for (const person of people) {
    if (
      !nearest ||
      Math.hypot(bird.x - person.x, bird.y - person.y) <
        Math.hypot(bird.x - nearest.x, bird.y - nearest.y)
    ) {
      nearest = person;
    }
  }
  const away = nearest ? { x: bird.x - nearest.x, y: bird.y - nearest.y } : { x: 1, y: 0 };
  const length = Math.hypot(away.x, away.y) || 1;
  const direction = { x: away.x / length, y: away.y / length - 0.9 };
  const size = Math.hypot(direction.x, direction.y) || 1;
  return { x: direction.x / size, y: direction.y / size };
}

/**
 * Open water ducks can paddle on: water tiles (not a bridge) with water all round, and
 * a little way from any bridge so they never swim under its deck.
 */
export function duckWaters(map: MapDefinition): Point[] {
  const water = terrainTileIndices(map.tileset).get('water');
  if (!water) return [];
  const solid = solidTileIndices(map.tileset);
  const kind = (x: number, y: number): 'open' | 'bridge' | 'land' => {
    const index = map.tiles[y]?.[x];
    if (index === undefined || !water.has(index)) return 'land';
    return solid.has(index) ? 'open' : 'bridge';
  };
  const spots: Point[] = [];
  for (let y = 0; y < map.height; y++) {
    for (let x = 0; x < map.width; x++) {
      let ok = kind(x, y) === 'open';
      for (let dy = -1; dy <= 1 && ok; dy++) {
        for (let dx = -1; dx <= 1 && ok; dx++) ok = kind(x + dx, y + dy) === 'open';
      }
      for (let dy = -2; dy <= 2 && ok; dy++) {
        for (let dx = -2; dx <= 2 && ok; dx++) ok = kind(x + dx, y + dy) !== 'bridge';
      }
      if (ok) spots.push(middle({ x, y }));
    }
  }
  return spots;
}

/**
 * Somewhere to paddle to next: an open-water spot within reach whose straight way there
 * stays on open water. Undefined if there is none (the duck stays put).
 */
export function nextPaddle(from: Point, waters: readonly Point[], rng: Rng): Point | undefined {
  const size = tile();
  const open = new Set(
    waters.map((spot) => `${Math.floor(spot.x / size)},${Math.floor(spot.y / size)}`),
  );
  const onWater = (point: Point): boolean =>
    open.has(`${Math.floor(point.x / size)},${Math.floor(point.y / size)}`);
  const near = waters.filter((spot) => {
    const distance = Math.hypot(spot.x - from.x, spot.y - from.y);
    if (distance < 12 || distance > DUCK.reach) return false;
    for (let t = 0; t <= 1; t += 4 / distance) {
      if (!onWater({ x: from.x + (spot.x - from.x) * t, y: from.y + (spot.y - from.y) * t })) {
        return false;
      }
    }
    return true;
  });
  const spot = near[Math.floor(rng() * near.length)];
  if (!spot) return undefined;
  // Not exactly in the middle of a tile, so ducks don't line up.
  return { x: spot.x + (rng() - 0.5) * 8, y: spot.y + (rng() - 0.5) * 8 };
}
