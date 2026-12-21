/**
 * Tilesets that maps can use, with the names of their tiles in order. The art is
 * painted in code (see art/proceduralTextures.ts); map files refer to tiles by these
 * names through their legend. Solid tiles (walls, glass) can't be walked through.
 */
export interface TilesetSpec {
  readonly tiles: readonly string[];
  readonly solid?: readonly string[];
  /** Ice: characters skate here (speed builds up and glides). */
  readonly ice?: readonly string[];
  /**
   * Tiles painted over as one smooth picture with natural edges (see art/terrain.ts),
   * by terrain: earth paths, water and the woods.
   */
  readonly terrains?: Readonly<Partial<Record<Terrain, readonly string[]>>>;
}

/**
 * Terrain painted over the tiles as one picture (see art/terrain.ts): paths, water and
 * woods with natural edges, and curbs along roads (except at driveways).
 */
export const TERRAINS = ['path', 'water', 'woods', 'road', 'driveway'] as const;
export type Terrain = (typeof TERRAINS)[number];

export const TILESETS = {
  /** TEMPORARY placeholder meadow used by the development sandbox. */
  sandbox: { tiles: ['grass', 'grass-tuft', 'flowers', 'path'] },
  /** The indoor tennis club (chapter 1). See art/clubTileset.ts. */
  club: {
    tiles: [
      'wall-top',
      'backdrop',
      'backdrop-base',
      'court',
      'runoff',
      'divider',
      'lobby-wall',
      'lobby-wall-base',
      'glass',
      'glass-base',
      'wood',
      'carpet',
      'mat',
      'threshold',
    ],
    solid: [
      'wall-top',
      'backdrop',
      'backdrop-base',
      'divider',
      'lobby-wall',
      'lobby-wall-base',
      'glass',
      'glass-base',
    ],
  },
  /** The indoor ice rink (chapter 2). See art/rinkTileset.ts. */
  rink: {
    tiles: [
      'wall-top',
      'wall',
      'wall-base',
      'rubber',
      'wood',
      'mat',
      'threshold',
      'threshold-side',
      'ice',
      'ice-scuffed',
      'boards',
      'boards-w',
      'boards-e',
      'boards-nw',
      'boards-ne',
      'boards-sw',
      'boards-se',
      'boards-gate-w',
      'boards-gate-e',
      'gate',
    ],
    solid: [
      'wall-top',
      'wall',
      'wall-base',
      'boards',
      'boards-w',
      'boards-e',
      'boards-nw',
      'boards-ne',
      'boards-sw',
      'boards-se',
      'boards-gate-w',
      'boards-gate-e',
    ],
    ice: ['ice', 'ice-scuffed'],
  },
  /**
   * The park (chapter 3). See art/parkTileset.ts. The footbridge crosses water: its tiles
   * are walkable, and water and path both run beneath its deck.
   */
  park: {
    tiles: [
      'grass',
      'grass-2',
      'grass-flowers',
      'clover',
      'path',
      'water',
      'bridge',
      'woods',
      'stone',
    ],
    solid: ['water', 'woods'],
    terrains: { path: ['path', 'bridge'], water: ['water', 'bridge'], woods: ['woods'] },
  },
  /**
   * The suburbs (chapter 4). See art/suburbTileset.ts. Roads are walkable (there is no
   * traffic); curbs are painted wherever a road meets anything but a driveway.
   */
  suburb: {
    tiles: [
      'grass',
      'grass-2',
      'lawn',
      'lawn-alt',
      'flowers',
      'mulch',
      'sidewalk',
      'driveway',
      'road',
      'road-line-h',
      'road-line-v',
      'crosswalk-h',
      'crosswalk-v',
      'parking-line',
      'brick',
      'path',
      'water',
      'woods',
    ],
    solid: ['water', 'woods'],
    terrains: {
      path: ['path'],
      water: ['water'],
      woods: ['woods'],
      road: ['road', 'road-line-h', 'road-line-v', 'crosswalk-h', 'crosswalk-v', 'parking-line'],
      driveway: ['driveway'],
    },
  },
} as const satisfies Record<string, TilesetSpec>;

export type TilesetId = keyof typeof TILESETS;

export const TILESET_IDS = Object.keys(TILESETS) as TilesetId[];

export function isTilesetId(id: string): id is TilesetId {
  return Object.hasOwn(TILESETS, id);
}

export function tilesetTextureKey(id: TilesetId): string {
  return `tileset-${id}`;
}

/** Index of a named tile in its tileset (−1 if unknown). */
export function tileIndex(tileset: TilesetId, name: string): number {
  return (TILESETS[tileset].tiles as readonly string[]).indexOf(name);
}

/** Indices of the tiles nothing can walk through. */
export function solidTileIndices(tileset: TilesetId): ReadonlySet<number> {
  const spec: TilesetSpec = TILESETS[tileset];
  return new Set((spec.solid ?? []).map((name) => tileIndex(tileset, name)));
}

/** Indices of the ice tiles. */
export function iceTileIndices(tileset: TilesetId): ReadonlySet<number> {
  const spec: TilesetSpec = TILESETS[tileset];
  return new Set((spec.ice ?? []).map((name) => tileIndex(tileset, name)));
}

/** Indices of the tiles of each terrain the tileset has. */
export function terrainTileIndices(tileset: TilesetId): ReadonlyMap<Terrain, ReadonlySet<number>> {
  const spec: TilesetSpec = TILESETS[tileset];
  const terrains = new Map<Terrain, ReadonlySet<number>>();
  for (const terrain of TERRAINS) {
    const names = spec.terrains?.[terrain];
    if (names) terrains.set(terrain, new Set(names.map((name) => tileIndex(tileset, name))));
  }
  return terrains;
}
