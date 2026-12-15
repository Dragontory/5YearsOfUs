/**
 * Tilesets that maps can use, with the names of their tiles in order. The art is
 * painted in code (see art/proceduralTextures.ts); map files refer to tiles by these
 * names through their legend.
 */
export const TILESETS = {
  /** TEMPORARY placeholder meadow used by the development sandbox. */
  sandbox: { tiles: ['grass', 'grass-tuft', 'flowers', 'path'] },
} as const satisfies Record<string, { readonly tiles: readonly string[] }>;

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
