import { GAME_CONFIG } from '../config/gameConfig';
import type { Point } from '../utils/geometry';
import type { Rng } from '../utils/random';
import type { MapAnimalGroup, MapDefinition } from './mapTypes';
import { isSolidProp, propTiles } from './props';
import { terrainTileIndices } from './tilesets';

/**
 * Zoo animals (and the lion dancers on the festival stage, and the sea lions on the rocks
 * at La Jolla): which kinds there are, how
 * each moves, and where they may wander. The pure part, tested without a game running;
 * scenes/location/Animals.ts draws them.
 */
export const ANIMAL_KINDS = [
  'giraffe',
  'zebra',
  'elephant',
  'kangaroo',
  'lemur',
  'gorilla',
  'red-panda',
  'tiger',
  'flamingo',
  'penguin',
  'lion-dancers',
  'sea-lion',
] as const;

export type AnimalKind = (typeof ANIMAL_KINDS)[number];

/** How an animal gets about: walking, hopping (bouncing as it goes) or dancing. */
export type AnimalGait = 'walk' | 'hop' | 'waddle' | 'dance';

export interface AnimalSpec {
  /** Name for people, singular and plural (spotting, validation messages). */
  readonly name: string;
  readonly plural: string;
  /** Walking speed (pixels per second). */
  readonly speed: number;
  readonly gait: AnimalGait;
  /** How long it stays put between walks (ms). */
  readonly pauseMs: { readonly min: number; readonly max: number };
  /** Chance that a pause is spent doing its thing (grazing, sitting, a trunk raised). */
  readonly action: number;
  /** How far it walks at most in one go (pixels). */
  readonly reach: number;
  /** Water: kept out of it, or happy to wade in. */
  readonly water: 'avoid' | 'wade';
}

export const ANIMAL_SPECS: Readonly<Record<AnimalKind, AnimalSpec>> = {
  giraffe: {
    name: 'Giraffe',
    plural: 'Giraffes',
    speed: 11,
    gait: 'walk',
    pauseMs: { min: 2500, max: 7000 },
    action: 0.55,
    reach: 70,
    water: 'avoid',
  },
  zebra: {
    name: 'Zebra',
    plural: 'Zebras',
    speed: 13,
    gait: 'walk',
    pauseMs: { min: 2000, max: 6000 },
    action: 0.6,
    reach: 64,
    water: 'avoid',
  },
  elephant: {
    name: 'Elephant',
    plural: 'Elephants',
    speed: 8,
    gait: 'walk',
    pauseMs: { min: 3000, max: 8000 },
    action: 0.5,
    reach: 60,
    water: 'wade',
  },
  kangaroo: {
    name: 'Kangaroo',
    plural: 'Kangaroos',
    speed: 26,
    gait: 'hop',
    pauseMs: { min: 2000, max: 6500 },
    action: 0.45,
    reach: 64,
    water: 'avoid',
  },
  lemur: {
    name: 'Lemur',
    plural: 'Lemurs',
    speed: 20,
    gait: 'walk',
    pauseMs: { min: 1200, max: 4500 },
    action: 0.5,
    reach: 40,
    water: 'avoid',
  },
  gorilla: {
    name: 'Gorilla',
    plural: 'Gorillas',
    speed: 9,
    gait: 'walk',
    pauseMs: { min: 3500, max: 9000 },
    action: 0.65,
    reach: 48,
    water: 'avoid',
  },
  'red-panda': {
    name: 'Red panda',
    plural: 'Red pandas',
    speed: 14,
    gait: 'walk',
    pauseMs: { min: 1800, max: 5500 },
    action: 0.5,
    reach: 44,
    water: 'avoid',
  },
  tiger: {
    name: 'Tiger',
    plural: 'Tigers',
    speed: 15,
    gait: 'walk',
    pauseMs: { min: 3000, max: 9000 },
    action: 0.55,
    reach: 80,
    water: 'avoid',
  },
  flamingo: {
    name: 'Flamingo',
    plural: 'Flamingos',
    speed: 9,
    gait: 'walk',
    pauseMs: { min: 2500, max: 7000 },
    action: 0.6,
    reach: 36,
    water: 'wade',
  },
  penguin: {
    name: 'Penguin',
    plural: 'Penguins',
    speed: 12,
    gait: 'waddle',
    pauseMs: { min: 1500, max: 5000 },
    action: 0.4,
    reach: 40,
    water: 'avoid',
  },
  'sea-lion': {
    name: 'Sea lion',
    plural: 'Sea lions',
    speed: 9,
    gait: 'waddle',
    pauseMs: { min: 3500, max: 10000 },
    action: 0.5,
    reach: 36,
    water: 'avoid',
  },
  'lion-dancers': {
    name: 'Lion dance',
    plural: 'Lion dancers',
    speed: 24,
    gait: 'dance',
    pauseMs: { min: 900, max: 2200 },
    action: 0.7,
    reach: 56,
    water: 'avoid',
  },
};

/** At most this many animals in one group. */
export const MAX_GROUP = 6;

const tile = (): number => GAME_CONFIG.tileSize;

/**
 * Where a group's animals may stand: every tile of its rectangle that isn't covered by
 * a solid prop (a rock, a tree) and, unless they wade, isn't water. Tile middles, in
 * world pixels; animals add a little jitter of their own.
 */
export function animalSpots(map: MapDefinition, group: MapAnimalGroup): Point[] {
  const water = terrainTileIndices(map.tileset).get('water') ?? new Set<number>();
  const covered = new Set<string>();
  for (const prop of map.props) {
    if (!isSolidProp(prop.kind)) continue;
    for (const { x, y } of propTiles(prop)) covered.add(`${x},${y}`);
  }
  const wades = ANIMAL_SPECS[group.kind].water === 'wade';
  const spots: Point[] = [];
  for (let y = group.y; y < group.y + group.height; y++) {
    for (let x = group.x; x < group.x + group.width; x++) {
      if (covered.has(`${x},${y}`)) continue;
      const index = map.tiles[y]?.[x];
      if (index === undefined || (!wades && water.has(index))) continue;
      spots.push({ x: (x + 0.5) * tile(), y: (y + 0.5) * tile() });
    }
  }
  return spots;
}

/**
 * Where to walk next: a spot within the animal's reach (but not right where it is),
 * nudged off the tile's middle so a herd never lines up. Undefined if none is in reach.
 */
export function nextWander(
  from: Point,
  spots: readonly Point[],
  reach: number,
  rng: Rng,
): Point | undefined {
  const near = spots.filter((spot) => {
    const distance = Math.hypot(spot.x - from.x, spot.y - from.y);
    return distance >= 10 && distance <= reach;
  });
  const spot = near[Math.floor(rng() * near.length)];
  if (!spot) return undefined;
  return { x: spot.x + (rng() - 0.5) * 10, y: spot.y + (rng() - 0.5) * 8 };
}

/** How long to pause, and whether to spend it doing its thing. */
export function nextPause(kind: AnimalKind, rng: Rng): { ms: number; acting: boolean } {
  const { pauseMs, action } = ANIMAL_SPECS[kind];
  return { ms: pauseMs.min + rng() * (pauseMs.max - pauseMs.min), acting: rng() < action };
}

/**
 * Starting places for a group: spread over its spots, as far apart as the spots allow
 * (each picks the spot farthest from those already taken).
 */
export function spreadOut(spots: readonly Point[], count: number, rng: Rng): Point[] {
  if (spots.length === 0) return [];
  const first = spots[Math.floor(rng() * spots.length)]!;
  const chosen: Point[] = [first];
  while (chosen.length < count) {
    let best = spots[0]!;
    let bestDistance = -1;
    for (const spot of spots) {
      const distance = Math.min(
        ...chosen.map((other) => Math.hypot(spot.x - other.x, spot.y - other.y)),
      );
      if (distance > bestDistance) {
        best = spot;
        bestDistance = distance;
      }
    }
    chosen.push(best);
  }
  return chosen;
}

/**
 * The bounce of a hopping or dancing animal at `clock` ms into its stride (pixels up),
 * and the frame of its walk cycle (0 or 1).
 */
export function stride(gait: AnimalGait, clock: number): { lift: number; step: number } {
  switch (gait) {
    case 'hop': {
      // One hop every 520 ms: a quick arc, then a moment on the ground.
      const t = (clock % 520) / 520;
      const lift = t < 0.7 ? Math.sin((t / 0.7) * Math.PI) * 7 : 0;
      return { lift, step: t < 0.7 ? 1 : 0 };
    }
    case 'dance': {
      const t = (clock % 600) / 600;
      return { lift: Math.abs(Math.sin(t * Math.PI * 2)) * 3, step: Math.floor(t * 4) % 2 };
    }
    case 'waddle':
      return { lift: 0, step: Math.floor(clock / 180) % 2 };
    case 'walk':
      return { lift: 0, step: Math.floor(clock / 260) % 2 };
  }
}
