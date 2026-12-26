import { GAME_CONFIG } from '../config/gameConfig';
import type { MapDefinition } from '../maps/mapTypes';
import { TILESETS } from '../maps/tilesets';
import type { SoundId } from './catalog';

/** What a footstep sounds like on each kind of ground. */
export const SURFACES = ['grass', 'dirt', 'sand', 'wood', 'hard', 'carpet', 'star', 'ice'] as const;
export type Surface = (typeof SURFACES)[number];

/** Tile names by the surface they sound like (tiles nobody walks on are left out). */
const SURFACE_TILES: Readonly<Record<Surface, readonly string[]>> = {
  grass: [
    'grass',
    'grass-2',
    'grass-tuft',
    'grass-flowers',
    'clover',
    'lawn',
    'lawn-alt',
    'flowers',
    'mulch',
    'meadow',
    'savanna',
    'dry-grass',
    'moss',
    'bed',
    'bark',
    'outback',
  ],
  dirt: ['path', 'dirt'],
  sand: ['sand'],
  wood: [
    'wood',
    'planks',
    'pale-wood',
    'bridge',
    'pier',
    'pier-sand',
    'stage',
    'stage-front',
    'threshold',
    'threshold-side',
    'gate',
  ],
  hard: [
    'court',
    'runoff',
    'concrete',
    'plaza',
    'sidewalk',
    'driveway',
    'road',
    'road-line-h',
    'road-line-v',
    'crosswalk-h',
    'crosswalk-v',
    'parking-line',
    'brick',
    'stone',
    'cobble',
    'street',
    'street-rail',
    'flagstone',
    'flagstone-2',
    'slate',
    'pavers',
    'terracotta',
    'checker',
    'rockwork',
    'rocks',
  ],
  carpet: ['carpet', 'mat', 'rubber'],
  star: ['star-stair'],
  ice: ['ice', 'ice-scuffed'],
};

const BY_TILE = new Map<string, Surface>(
  Object.entries(SURFACE_TILES).flatMap(([surface, tiles]) =>
    tiles.map((tile) => [tile, surface as Surface] as const),
  ),
);

/** The surface a tile sounds like underfoot (anything unknown sounds like grass). */
export function surfaceOf(tile: string | undefined): Surface {
  return (tile !== undefined ? BY_TILE.get(tile) : undefined) ?? 'grass';
}

/** True if the tile is listed (the tests check every walkable tile is). */
export function hasSurface(tile: string): boolean {
  return BY_TILE.has(tile);
}

export function stepSound(surface: Surface): SoundId {
  return surface === 'ice' ? 'skate' : `step-${surface}`;
}

/** Surfaces that kick up a little dust or sand as she walks. */
export function isDusty(surface: Surface): boolean {
  return surface === 'dirt' || surface === 'sand';
}

/** The ground under feet standing at (x, y) in world pixels (their tile's bottom edge). */
export function surfaceAt(map: MapDefinition, x: number, y: number): Surface {
  const tile = GAME_CONFIG.tileSize;
  const index = map.tiles[Math.floor((y - 1) / tile)]?.[Math.floor(x / tile)];
  const names: readonly string[] = TILESETS[map.tileset].tiles;
  return surfaceOf(index === undefined ? undefined : names[index]);
}
