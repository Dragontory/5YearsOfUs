import { TILESETS } from '../maps/tilesets';
import { createRng, randomInt, type Rng } from '../utils/random';
import { PixelBuffer } from './pixelBuffer';
import { speckle, type Painter } from './suburbTileset';

/**
 * The anniversary garden tileset (chapter 11), painted in code. A hilltop garden at
 * night: lush grass and moss starred with tiny white flowers, beds of dark soil for the
 * glowing flowers, clipped hedges, pale flagstones, and along the top of the garden a
 * stone balustrade with the night sky beyond it (`sky`, painted over by the starry sky:
 * see scenes/location/StarrySky.ts). Drawn in daylight colors: the garden's own light
 * (`starlight`) turns them to night. Original art; light from the upper left.
 *
 * `path`, `water` and `woods` are drawn here as the ground beneath them; they are painted
 * over the tiles as one picture (see art/terrain.ts).
 */

export const GARDEN = {
  sky: { base: '#141a3c', light: '#1c2450' },
  stone: { base: '#d9d2c6', light: '#ece7dd', dark: '#b8afa1', deep: '#8f877b', shadow: '#5f5a63' },
  flag: {
    tones: ['#b0a79b', '#a59c90', '#bab2a6'],
    light: '#c6beb2',
    joint: '#8e857a',
    moss: '#5b8f5c',
  },
  grass: { base: '#4a9058', dark: '#3e7f4d', light: '#5ba366', blade: '#357046' },
  moss: { base: '#4f9a5e', dark: '#42885a', star: '#f4f6ff', heart: '#ffe9a8' },
  bed: { base: '#4a3a33', dark: '#3b2d28', light: '#5e4a40', sprout: '#4f9a5e' },
  hedge: {
    outline: '#1f3b2a',
    dark: '#2c573a',
    base: '#3b7448',
    light: '#4f8f58',
    shine: '#6aa86c',
  },
  floor: { base: '#2f4f3a', dark: '#264331', light: '#3b5d45' },
} as const;

/** Seed for the garden tiles' grain (same art on every load). */
export const GARDEN_TILESET_SEED = 1111;

/** The sky over the balustrade (covered by the starry sky's picture). */
function sky(tile: PixelBuffer, rng: Rng): void {
  tile.fillRect(0, 0, 16, 16, GARDEN.sky.base);
  speckle(tile, rng, GARDEN.sky.light, 6);
}

/**
 * A stone balustrade seen from the garden: its sky behind, a broad cap along the top, a
 * row of turned balusters, and a plinth at the bottom.
 */
function balustrade(tile: PixelBuffer, rng: Rng): void {
  const { base, light, dark, deep, shadow } = GARDEN.stone;
  sky(tile, rng);
  // Plinth.
  tile.fillRect(0, 12, 16, 4, dark);
  tile.fillRect(0, 12, 16, 1, light);
  tile.fillRect(0, 15, 16, 1, deep);
  // Two balusters per tile: round belly, narrow neck.
  for (const x of [2, 10]) {
    tile.fillRect(x + 1, 5, 2, 7, base);
    tile.fillRect(x, 7, 4, 3, base);
    tile.set(x, 7, light);
    tile.set(x, 8, light);
    tile.fillRect(x + 3, 7, 1, 3, dark);
    tile.fillRect(x + 2, 5, 1, 2, dark);
    tile.fillRect(x + 2, 10, 1, 2, dark);
    tile.fillRect(x, 11, 4, 1, dark);
  }
  // The cap, with its shadow under it.
  tile.fillRect(0, 1, 16, 4, base);
  tile.fillRect(0, 1, 16, 1, light);
  tile.fillRect(0, 4, 16, 1, dark);
  tile.fillRect(0, 5, 16, 1, shadow);
  tile.fillRect(0, 0, 16, 1, deep);
}

type Stones = readonly (readonly [number, number, number, number])[];

/**
 * Warm flagstones of different sizes in soft joints, laid out so that the joints don't
 * line up from tile to tile (two layouts, mixed on the map), with a little moss in them.
 * Each stone: its own tone, a joint along its right and bottom edges, one lit corner.
 */
function flagstones(stones: Stones): Painter {
  return (tile, rng) => {
    const { tones, light, joint, moss } = GARDEN.flag;
    for (const [x, y, w, h] of stones) {
      tile.fillRect(x, y, w, h, tones[randomInt(rng, 0, tones.length)] ?? tones[0]);
      tile.fillRect(x + w - 1, y, 1, h, joint);
      tile.fillRect(x, y + h - 1, w, 1, joint);
      tile.set(x, y, light);
      tile.set(x + 1, y, light);
      tile.set(x, y + 1, light);
    }
    speckle(tile, rng, tones[1], 8);
    // Moss in a joint or two.
    for (let i = 0; i < 2; i++) {
      const [x, y, w, h] = stones[randomInt(rng, 0, stones.length)] ?? [0, 0, 16, 16];
      tile.set(x + randomInt(rng, 1, Math.max(2, w - 1)), y + h - 1, moss);
    }
  };
}

const FLAGSTONE: Stones = [
  [0, 0, 10, 6],
  [10, 0, 6, 10],
  [0, 6, 4, 10],
  [4, 6, 6, 10],
  [10, 10, 6, 6],
];

const FLAGSTONE_2: Stones = [
  [0, 0, 5, 9],
  [5, 0, 11, 5],
  [5, 5, 6, 11],
  [11, 5, 5, 7],
  [0, 9, 5, 7],
  [11, 12, 5, 4],
];

function grass(blades: number): Painter {
  return (tile, rng) => {
    const { base, dark, light, blade } = GARDEN.grass;
    tile.fillRect(0, 0, 16, 16, base);
    speckle(tile, rng, dark, 18);
    speckle(tile, rng, light, 9);
    for (let i = 0; i < blades; i++) {
      const x = randomInt(rng, 1, 15);
      const y = randomInt(rng, 2, 15);
      tile.set(x, y, blade);
      tile.set(x - 1, y - 1, blade);
      tile.set(x + 1, y - 1, light);
    }
  };
}

/** Soft moss starred with tiny white flowers. */
function moss(tile: PixelBuffer, rng: Rng): void {
  const { base, dark, star, heart } = GARDEN.moss;
  tile.fillRect(0, 0, 16, 16, base);
  speckle(tile, rng, dark, 24);
  for (let i = 0; i < 4; i++) {
    const x = randomInt(rng, 2, 14);
    const y = randomInt(rng, 2, 14);
    tile.set(x, y - 1, star);
    tile.set(x - 1, y, star);
    tile.set(x + 1, y, star);
    tile.set(x, y + 1, star);
    tile.set(x, y, heart);
  }
}

/** Dark, crumbly soil with a few sprouts: where the glowing flowers grow. */
function bed(tile: PixelBuffer, rng: Rng): void {
  const { base, dark, light, sprout } = GARDEN.bed;
  tile.fillRect(0, 0, 16, 16, base);
  speckle(tile, rng, dark, 26);
  speckle(tile, rng, light, 12);
  for (let i = 0; i < 3; i++) {
    const x = randomInt(rng, 2, 14);
    const y = randomInt(rng, 3, 14);
    tile.set(x, y, sprout);
    tile.set(x - 1, y - 1, sprout);
    tile.set(x + 1, y - 1, sprout);
  }
}

/** A clipped box hedge from above: a leafy top, lit on the left, its face in shade below. */
function hedge(tile: PixelBuffer, rng: Rng): void {
  const { outline, dark, base, light, shine } = GARDEN.hedge;
  tile.fillRect(0, 0, 16, 16, base);
  // Leaves: little clusters, lighter toward the top.
  for (let i = 0; i < 30; i++) {
    const x = randomInt(rng, 0, 16);
    const y = randomInt(rng, 0, 11);
    tile.set(x, y, y < 5 ? light : rng() < 0.5 ? light : dark);
  }
  speckle(tile, rng, shine, 5);
  // The face below the top, in shade, with its foot.
  tile.fillRect(0, 11, 16, 4, dark);
  for (let x = 0; x < 16; x += 3) tile.set(x + randomInt(rng, 0, 2), 12, base);
  tile.fillRect(0, 15, 16, 1, outline);
}

/**
 * Clouds, seen from above them (round the secret place's hilltop): soft puffs that tile
 * seamlessly, lit from the upper left.
 */
function cloud(tile: PixelBuffer, rng: Rng): void {
  tile.fillRect(0, 0, 16, 16, '#c9d2e8');
  const puffs: [number, number, number][] = [
    [3, 4, 5],
    [11, 2, 4],
    [8, 10, 6],
    [15, 12, 4],
    [1, 14, 3],
  ];
  for (const [cx, cy, r] of puffs) {
    for (let y = -r - 1; y <= r + 1; y++) {
      for (let x = -r - 1; x <= r + 1; x++) {
        const d = Math.hypot(x, y);
        // Wrap round, so neighbouring tiles join up.
        const px = (((cx + x) % 16) + 16) % 16;
        const py = (((cy + y) % 16) + 16) % 16;
        if (d <= r - 1 && x + y < 0) tile.set(px, py, '#f3f6ff');
        else if (d <= r) tile.set(px, py, '#e2e8f7');
        else if (d <= r + 1 && x + y > 0 && tile.get(px, py) === '#c9d2e8')
          tile.set(px, py, '#b4bed8');
      }
    }
  }
  speckle(tile, rng, '#f8faff', 3);
}

/** The shady ground under the trees. */
function forest(tile: PixelBuffer, rng: Rng): void {
  const { base, dark, light } = GARDEN.floor;
  tile.fillRect(0, 0, 16, 16, base);
  speckle(tile, rng, dark, 26);
  speckle(tile, rng, light, 14);
}

const PAINTERS: Readonly<Record<(typeof TILESETS.garden.tiles)[number], Painter>> = {
  sky,
  balustrade,
  flagstone: flagstones(FLAGSTONE),
  'flagstone-2': flagstones(FLAGSTONE_2),
  grass: grass(4),
  'grass-2': grass(8),
  moss,
  bed,
  hedge,
  // Drawn over by art/terrain.ts.
  path: grass(2),
  water: grass(2),
  woods: forest,
  // A step of the secret stair into the sky: sky until its light appears over it.
  'star-stair': sky,
  cloud,
};

/** All garden tiles side by side, in the order listed in maps/tilesets.ts. */
export function paintGardenTileset(tileSize: number): PixelBuffer {
  const names = TILESETS.garden.tiles;
  const sheet = new PixelBuffer(tileSize * names.length, tileSize);
  names.forEach((name, index) => {
    const tile = new PixelBuffer(16, 16);
    PAINTERS[name](tile, createRng(GARDEN_TILESET_SEED + index));
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) sheet.set(index * tileSize + x, y, tile.get(x, y));
    }
  });
  return sheet;
}
