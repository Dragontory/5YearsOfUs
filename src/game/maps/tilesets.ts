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
}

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
