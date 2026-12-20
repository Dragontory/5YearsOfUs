import { TILESETS } from '../maps/tilesets';
import { createRng, randomInt, type Rng } from '../utils/random';
import { PixelBuffer } from './pixelBuffer';

/**
 * The park tileset (chapter 3), painted in code in warm afternoon colors. Light comes
 * from the upper left, as everywhere else.
 *
 * `path`, `water`, `bridge` and `woods` are drawn here as the ground beneath them
 * (grass, or the forest floor): the paths, the pond and the woods themselves are
 * painted over the tiles as one smooth picture (see art/terrain.ts), so their edges can
 * wander instead of following the grid.
 */

export const PARK = {
  grass: {
    base: '#79ae55',
    dark: '#6a9d4a',
    light: '#8bc062',
    blade: '#5f9142',
    sun: '#9ccc6e',
  },
  clover: { base: '#6c9f4b', leaf: '#5a8c3e', light: '#82b55b' },
  flowers: ['#f4f1e6', '#f2cf4a', '#ef9ab0', '#b9a0e0'],
  floor: { base: '#30492d', dark: '#263c25', light: '#3d5a36' },
  stone: { base: '#bcb5a8', light: '#d0cabe', joint: '#958e82', dark: '#a69f92' },
} as const;

/** Seed for the park tiles' grass blades and pebbles (same art on every load). */
export const PARK_TILESET_SEED = 3031;

type Painter = (tile: PixelBuffer, rng: Rng) => void;

function speckle(tile: PixelBuffer, rng: Rng, color: string, count: number): void {
  for (let i = 0; i < count; i++) tile.set(randomInt(rng, 0, 16), randomInt(rng, 0, 16), color);
}

/** Grass: a soft two-tone base, little V-shaped blades and a few sunlit tips. */
function grass(blades: number): Painter {
  return (tile, rng) => {
    const { base, dark, light, blade, sun } = PARK.grass;
    tile.fillRect(0, 0, 16, 16, base);
    speckle(tile, rng, dark, 18);
    speckle(tile, rng, light, 10);
    for (let i = 0; i < blades; i++) {
      const x = randomInt(rng, 1, 15);
      const y = randomInt(rng, 2, 15);
      tile.set(x, y, blade);
      tile.set(x - 1, y - 1, blade);
      tile.set(x + 1, y - 1, rng() < 0.5 ? sun : blade);
    }
  };
}

function flowers(tile: PixelBuffer, rng: Rng): void {
  grass(3)(tile, rng);
  for (let i = 0; i < 5; i++) {
    const x = randomInt(rng, 1, 15);
    const y = randomInt(rng, 1, 15);
    const color = PARK.flowers[randomInt(rng, 0, PARK.flowers.length)] ?? '#f4f1e6';
    tile.set(x, y, color);
    tile.set(x, y + 1, PARK.grass.blade);
  }
}

function clover(tile: PixelBuffer, rng: Rng): void {
  grass(2)(tile, rng);
  const { leaf, light } = PARK.clover;
  for (let i = 0; i < 6; i++) {
    const x = randomInt(rng, 1, 14);
    const y = randomInt(rng, 1, 14);
    tile.set(x, y, leaf);
    tile.set(x + 1, y, leaf);
    tile.set(x, y + 1, leaf);
    tile.set(x + 1, y + 1, light);
  }
}

function forestFloor(tile: PixelBuffer, rng: Rng): void {
  const { base, dark, light } = PARK.floor;
  tile.fillRect(0, 0, 16, 16, base);
  speckle(tile, rng, dark, 30);
  speckle(tile, rng, light, 14);
}

/** Flat paving stones in staggered rows, with mortar joints. */
function stone(tile: PixelBuffer, rng: Rng): void {
  const { base, light, joint, dark } = PARK.stone;
  tile.fillRect(0, 0, 16, 16, base);
  for (let row = 0; row < 2; row++) {
    const y = row * 8;
    tile.fillRect(0, y + 7, 16, 1, joint);
    const offset = row === 0 ? 0 : 5;
    for (const x of [offset, offset + 10]) {
      if (x < 16) tile.fillRect(x, y, 1, 7, joint);
    }
    // Lit top edge on each stone.
    tile.fillRect(0, y, 16, 1, light);
  }
  speckle(tile, rng, dark, 8);
}

const PAINTERS: Readonly<Record<(typeof TILESETS.park.tiles)[number], Painter>> = {
  grass: grass(4),
  'grass-2': grass(6),
  'grass-flowers': flowers,
  clover,
  // Drawn over by art/terrain.ts.
  path: grass(3),
  water: grass(2),
  bridge: grass(2),
  woods: forestFloor,
  stone,
};

export function paintParkTileset(tileSize: number): PixelBuffer {
  const names = TILESETS.park.tiles;
  const sheet = new PixelBuffer(tileSize * names.length, tileSize);
  names.forEach((name, index) => {
    const tile = new PixelBuffer(16, 16);
    PAINTERS[name](tile, createRng(PARK_TILESET_SEED + index));
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) sheet.set(index * tileSize + x, y, tile.get(x, y));
    }
  });
  return sheet;
}
