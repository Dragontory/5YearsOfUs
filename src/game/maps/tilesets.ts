/**
 * Tilesets that maps can use, with the names of their tiles in order. The art is
 * painted in code (see art/proceduralTextures.ts); map files refer to tiles by these
 * names through their legend. Solid tiles (walls, glass) can't be walked through.
 */
export interface TilesetSpec {
  readonly tiles: readonly string[];
  readonly solid?: readonly string[];
  /**
   * Solid ground that things stand on: an exhibit's floor, a stage. Nobody walks on it,
   * but props may stand there (on any other solid tile, such as a wall, they can't).
   */
  readonly grounds?: readonly string[];
  /** Ice: characters skate here (speed builds up and glides). */
  readonly ice?: readonly string[];
  /**
   * Tiles painted over as one smooth picture with natural edges (see art/terrain.ts),
   * by terrain: earth paths, water and the woods.
   */
  readonly terrains?: Readonly<Partial<Record<Terrain, readonly string[]>>>;
}

/**
 * Terrain painted over the tiles as one picture (see art/terrain.ts): paths, water (a
 * pond), the ocean with its surf, rocks at the water, and woods with natural edges, and
 * curbs along roads (except at driveways), and a pier's deck.
 */
export const TERRAINS = [
  'path',
  'water',
  'ocean',
  'rocks',
  'woods',
  'road',
  'driveway',
  'pier',
] as const;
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
  /**
   * The zoo (chapter 5). See art/zooTileset.ts. The ground of the exhibits (meadow,
   * savanna, dirt, bark, outback, rockwork) and the festival stage are solid: visitors
   * look in from the paths, and the animals stay inside.
   */
  zoo: {
    tiles: [
      'grass',
      'grass-2',
      'flowers',
      'plaza',
      'path',
      'water',
      'woods',
      'meadow',
      'savanna',
      'dirt',
      'bark',
      'outback',
      'rockwork',
      'stage',
      'stage-front',
      'pool',
    ],
    solid: [
      'water',
      'pool',
      'woods',
      'meadow',
      'savanna',
      'dirt',
      'bark',
      'outback',
      'rockwork',
      'stage',
      'stage-front',
    ],
    grounds: ['meadow', 'savanna', 'dirt', 'bark', 'outback', 'rockwork', 'stage', 'stage-front'],
    terrains: {
      path: ['path'],
      water: ['water', 'pool'],
      woods: ['woods'],
    },
  },
  /**
   * The Ohio State campus (chapter 6). See art/campusTileset.ts. The Oval is a striped
   * lawn; brick and stone pave the plazas, and walkways (drawn over the ground, see
   * maps/walkways.ts) cross the lawns at any angle. High Street is a road with curbs.
   */
  campus: {
    tiles: [
      'grass',
      'grass-2',
      'lawn',
      'lawn-alt',
      'flowers',
      'mulch',
      'brick',
      'stone',
      'sidewalk',
      'road',
      'road-line-h',
      'crosswalk-h',
      'water',
      'woods',
    ],
    solid: ['water', 'woods'],
    terrains: {
      water: ['water'],
      woods: ['woods'],
      road: ['road', 'road-line-h', 'crosswalk-h'],
    },
  },
  /**
   * UC San Diego and the coast at La Jolla (chapter 7). See art/californiaTileset.ts.
   * Sunny lawns and concrete plazas on campus; sand, rocks and the ocean below the
   * bluffs; streets with curbs. The rocks (where the sea lions lie) and the trolley's
   * track are solid ground that props stand on. Also Newport Beach (chapter 9): a pier
   * reaches out over the sea (`pier`) from the sand (`pier-sand`), its deck painted over
   * them.
   */
  california: {
    tiles: [
      'grass',
      'grass-2',
      'dry-grass',
      'lawn',
      'lawn-alt',
      'flowers',
      'mulch',
      'concrete',
      'plaza',
      'sidewalk',
      'road',
      'road-line-h',
      'road-line-v',
      'crosswalk-h',
      'crosswalk-v',
      'sand',
      'rocks',
      'track',
      'path',
      'ocean',
      'woods',
      'pier',
      'pier-sand',
    ],
    solid: ['ocean', 'woods', 'rocks', 'track'],
    grounds: ['rocks', 'track'],
    terrains: {
      path: ['path'],
      // A pier over the sea is sea beneath, but walkable: its deck is painted over it.
      ocean: ['ocean', 'pier'],
      pier: ['pier', 'pier-sand'],
      rocks: ['rocks'],
      woods: ['woods'],
      road: ['road', 'road-line-h', 'road-line-v', 'crosswalk-h', 'crosswalk-v'],
    },
  },
  /**
   * The theme park (chapter 8). See art/themeparkTileset.ts. Brick and concrete match
   * the walkways, which run unseen across them (the visitors' routes). The street is a
   * road with curbs. The castle's granite footing, the railroad's embankment and its
   * track are solid ground that props stand on. The bridge over the moat is water
   * beneath, but walkable (its deck is a decal).
   */
  themepark: {
    tiles: [
      'grass',
      'grass-2',
      'lawn',
      'lawn-alt',
      'flowers',
      'mulch',
      'brick',
      'concrete',
      'cobble',
      'street',
      'street-rail',
      'stone',
      'berm',
      'track',
      'water',
      'bridge',
      'path',
      'woods',
    ],
    solid: ['stone', 'berm', 'track', 'water', 'woods'],
    grounds: ['stone', 'berm', 'track'],
    terrains: {
      path: ['path'],
      water: ['water', 'bridge'],
      woods: ['woods'],
      road: ['street', 'street-rail'],
    },
  },
  /**
   * The night market (chapter 10). See art/marketTileset.ts. Restaurants are rooms seen
   * cut away, as in chapter 1: a wall's top (`roof`) over its face, each restaurant's
   * own (`plaster`, `slats`, `brick-wall`) inside and the timber `facade` along the
   * street, with a `threshold` in each doorway. The street is brick, so the visitors'
   * walkways run unseen along it. Planters edge the market; a garden path leads on.
   */
  market: {
    tiles: [
      'roof',
      'plaster',
      'plaster-base',
      'slats',
      'slats-base',
      'brick-wall',
      'brick-wall-base',
      'facade',
      'facade-base',
      'planks',
      'pale-wood',
      'slate',
      'brick',
      'pavers',
      'threshold',
      'planter',
      'grass',
      'grass-2',
      'flowers',
      'path',
      'woods',
      'wallpaper',
      'wallpaper-base',
      'kitchen-tiles',
      'kitchen-tiles-base',
      'terracotta',
      'checker',
    ],
    solid: [
      'roof',
      'plaster',
      'plaster-base',
      'slats',
      'slats-base',
      'brick-wall',
      'brick-wall-base',
      'facade',
      'facade-base',
      'planter',
      'woods',
      'wallpaper',
      'wallpaper-base',
      'kitchen-tiles',
      'kitchen-tiles-base',
    ],
    terrains: { path: ['path'], woods: ['woods'] },
  },
  /**
   * The anniversary garden (chapter 11). See art/gardenTileset.ts. Along the top, a stone
   * balustrade with the night sky beyond it (`sky`, solid: the starry sky is painted over
   * it). Grass, moss, flower beds and flagstones to walk on; clipped hedges and the woods
   * around it are solid, and so is the pond.
   */
  garden: {
    tiles: [
      'sky',
      'balustrade',
      'flagstone',
      'flagstone-2',
      'grass',
      'grass-2',
      'moss',
      'bed',
      'hedge',
      'path',
      'water',
      'woods',
      'star-stair',
      'cloud',
    ],
    solid: ['sky', 'balustrade', 'hedge', 'water', 'woods', 'cloud'],
    terrains: { path: ['path'], water: ['water'], woods: ['woods'] },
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

/** Indices of the solid tiles that things may stand on (an exhibit's floor). */
export function groundTileIndices(tileset: TilesetId): ReadonlySet<number> {
  const spec: TilesetSpec = TILESETS[tileset];
  return new Set((spec.grounds ?? []).map((name) => tileIndex(tileset, name)));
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
