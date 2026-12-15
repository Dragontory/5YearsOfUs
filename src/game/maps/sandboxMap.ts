import { createRng, randomInt } from '../utils/random';

/**
 * TEMPORARY development map used to exercise rendering, movement, collision and depth
 * sorting. Real chapter maps arrive with the map architecture in Iteration 5.
 */

/** Tile indices into the sandbox tileset (left to right). */
export const SandboxTile = {
  Grass: 0,
  GrassTuft: 1,
  Flowers: 2,
  Path: 3,
} as const;

export type SandboxTileId = (typeof SandboxTile)[keyof typeof SandboxTile];

export const SANDBOX_TILE_COUNT = Object.keys(SandboxTile).length;

export type SandboxObjectKind = 'tree' | 'bush' | 'rock' | 'fence' | 'sign' | 'board';

export interface TilePosition {
  readonly tileX: number;
  readonly tileY: number;
}

/** An object standing on a tile; its base sits on the bottom edge of that tile. */
export interface SandboxObject extends TilePosition {
  readonly kind: SandboxObjectKind;
  /** Id of the interaction this object offers, if any. */
  readonly interaction?: string;
}

/** A rectangular region of tiles with an interaction (e.g. a flower bed). */
export interface SandboxArea extends TilePosition {
  readonly interaction: string;
  readonly width: number;
  readonly height: number;
}

export interface SandboxMap {
  readonly width: number;
  readonly height: number;
  /** Row-major: tiles[y][x]. */
  readonly tiles: SandboxTileId[][];
  readonly objects: readonly SandboxObject[];
  readonly areas: readonly SandboxArea[];
  readonly playerSpawn: TilePosition;
  readonly companionSpawn: TilePosition;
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
const HEART_WIDTH = 9;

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

  const tileAt = (x: number, y: number): SandboxTileId | undefined => tiles[y]?.[x];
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
      if (row.charAt(dx) === 'X' && tileAt(heartLeft + dx, heartTop + dy) !== SandboxTile.Path) {
        setTile(heartLeft + dx, heartTop + dy, SandboxTile.Flowers);
      }
    }
  });

  // Start on the north–south path, just above the crossing, with the heart in view.
  const spawnRow = pathRow - 4;
  const playerSpawn = { tileX: northSouthColumnAt(spawnRow), tileY: spawnRow };
  const companionSpawn = { tileX: northSouthColumnAt(spawnRow - 1) + 1, tileY: spawnRow - 1 };

  const objects: SandboxObject[] = [];
  const occupied = new Set<string>();
  const key = (x: number, y: number): string => `${x},${y}`;
  const isFree = (x: number, y: number, clearance: number): boolean => {
    if (x < 1 || x >= width - 1 || y < 2 || y >= height) return false;
    if (tileAt(x, y) === SandboxTile.Path || tileAt(x, y) === SandboxTile.Flowers) return false;
    for (const spawn of [playerSpawn, companionSpawn]) {
      if (Math.abs(spawn.tileX - x) <= 2 && Math.abs(spawn.tileY - y) <= 2) return false;
    }
    for (let dy = -clearance; dy <= clearance; dy++) {
      for (let dx = -clearance; dx <= clearance; dx++) {
        if (occupied.has(key(x + dx, y + dy))) return false;
      }
    }
    return true;
  };
  const place = (
    kind: SandboxObjectKind,
    tileX: number,
    tileY: number,
    interaction?: string,
  ): void => {
    objects.push(interaction ? { kind, tileX, tileY, interaction } : { kind, tileX, tileY });
    occupied.add(key(tileX, tileY));
  };

  // A fence below the flower bed with a one-tile gate under the heart's tip.
  const fenceRow = heartTop + HEART.length;
  for (let dx = -1; dx <= HEART_WIDTH; dx++) {
    const x = heartLeft + dx;
    if (dx !== 4 && tileAt(x, fenceRow) !== SandboxTile.Path) {
      place('fence', x, fenceRow);
    }
  }

  // A signpost right beside the start, on the grass at the path's west edge.
  const signRow = spawnRow + 1;
  place('sign', northSouthColumnAt(signRow) - 1, signRow, 'sandbox-sign');

  // Hand-placed props beside the starting path, for checking depth sorting (walk above
  // and below them) and for trying interactions.
  for (const [kind, dx, dy, interaction] of [
    ['tree', 3, -3, 'sandbox-tree'],
    ['tree', -3, 3, undefined],
    ['rock', 3, 1, 'sandbox-rock'],
    ['bush', -3, -2, 'sandbox-bush'],
    ['board', -3, 0, 'memory-board'],
  ] as const) {
    const x = northSouthColumnAt(spawnRow + dy) + (dx > 0 ? 1 + dx : dx);
    if (isFree(x, spawnRow + dy, 1)) place(kind, x, spawnRow + dy, interaction);
  }

  // Scatter the rest.
  const scatter = (kind: SandboxObjectKind, count: number, clearance: number): void => {
    for (let placed = 0, attempts = 0; placed < count && attempts < 400; attempts++) {
      const x = randomInt(rng, 1, width - 1);
      const y = randomInt(rng, 2, height);
      if (isFree(x, y, clearance)) {
        place(kind, x, y);
        placed++;
      }
    }
  };
  scatter('tree', 14, 2);
  scatter('bush', 10, 1);
  scatter('rock', 8, 1);

  const areas: SandboxArea[] = [
    {
      interaction: 'flower-bed',
      tileX: heartLeft,
      tileY: heartTop,
      width: HEART_WIDTH,
      height: HEART.length,
    },
  ];

  return { width, height, tiles, objects, areas, playerSpawn, companionSpawn };
}
