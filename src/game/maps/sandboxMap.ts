import { createRng } from '../utils/random';

/**
 * TEMPORARY development map used to exercise rendering, scaling and movement.
 * Real chapter maps arrive with the map architecture in Iteration 5.
 */

/** Tile indices into the placeholder sandbox tileset (left to right). */
export const SandboxTile = {
  Grass: 0,
  GrassTuft: 1,
  Flowers: 2,
  Path: 3,
} as const;

export type SandboxTileId = (typeof SandboxTile)[keyof typeof SandboxTile];

export const SANDBOX_TILE_COUNT = Object.keys(SandboxTile).length;

export interface TilePosition {
  readonly tileX: number;
  readonly tileY: number;
}

export interface SandboxMap {
  readonly width: number;
  readonly height: number;
  /** Row-major: tiles[y][x]. */
  readonly tiles: SandboxTileId[][];
  readonly spawn: TilePosition;
}

export interface SandboxMapOptions {
  readonly width?: number;
  readonly height?: number;
  readonly seed?: number;
}

/** A little flower bed, because even a test map can be sweet. */
const HEART = [
  '.XX...XX.',
  'XXXX.XXXX',
  'XXXXXXXXX',
  'XXXXXXXXX',
  '.XXXXXXX.',
  '..XXXXX..',
  '...XXX...',
  '....X....',
];

export function generateSandboxMap(options: SandboxMapOptions = {}): SandboxMap {
  const { width = 40, height = 30, seed = 7 } = options;
  const rng = createRng(seed);

  const tiles: SandboxTileId[][] = Array.from({ length: height }, () =>
    Array.from({ length: width }, (): SandboxTileId => {
      const roll = rng();
      if (roll < 0.03) return SandboxTile.Flowers;
      if (roll < 0.18) return SandboxTile.GrassTuft;
      return SandboxTile.Grass;
    }),
  );

  const setTile = (x: number, y: number, tile: SandboxTileId): void => {
    const row = tiles[y];
    if (row !== undefined && x >= 0 && x < width) {
      row[x] = tile;
    }
  };

  // A gently winding east–west path, two tiles thick. Its slope never exceeds one
  // tile per column, so neighbouring columns always share a row and stay connected.
  const pathRow = Math.floor(height / 2) - 1;
  const eastWestRowAt = (x: number): number => pathRow + Math.round(Math.sin(x / 5) * 2);
  for (let x = 0; x < width; x++) {
    setTile(x, eastWestRowAt(x), SandboxTile.Path);
    setTile(x, eastWestRowAt(x) + 1, SandboxTile.Path);
  }

  // A north–south path crossing it.
  const pathColumn = Math.floor(width / 2) - 1;
  const northSouthColumnAt = (y: number): number => pathColumn + Math.round(Math.sin(y / 4) * 1.5);
  for (let y = 0; y < height; y++) {
    setTile(northSouthColumnAt(y), y, SandboxTile.Path);
    setTile(northSouthColumnAt(y) + 1, y, SandboxTile.Path);
  }

  // Heart-shaped flower bed in the north-west, never painted over a path.
  const heartLeft = Math.floor(width / 4) - 4;
  const heartTop = Math.floor(height / 4) - 4;
  HEART.forEach((row, dy) => {
    for (let dx = 0; dx < row.length; dx++) {
      const x = heartLeft + dx;
      const y = heartTop + dy;
      if (row.charAt(dx) === 'X' && tiles[y]?.[x] !== SandboxTile.Path) {
        setTile(x, y, SandboxTile.Flowers);
      }
    }
  });

  // Start on the north–south path, just above the crossing, with the heart in view.
  const spawnRow = pathRow - 4;
  return {
    width,
    height,
    tiles,
    spawn: { tileX: northSouthColumnAt(spawnRow), tileY: spawnRow },
  };
}
