import { TILESETS } from '../maps/tilesets';
import { createRng, randomInt, type Rng } from '../utils/random';
import { PixelBuffer } from './pixelBuffer';

/**
 * The zoo tileset (chapter 5: Cleveland Metroparks Zoo), painted in code: lawns, plaza
 * paving, and the ground of the exhibits, which visitors don't walk on: a meadow, dry
 * savanna grass, packed earth, bark chips, red outback earth, rockwork, and the stage of
 * the lantern festival. Light comes from the upper left, as everywhere else.
 *
 * `path`, `water`, `pool` (water in an exhibit's earth) and `woods` are drawn here as
 * the ground beneath them; they are
 * painted over the tiles as one picture (see art/terrain.ts).
 */

export const ZOO = {
  grass: { base: '#74a650', dark: '#659644', light: '#86b85d', blade: '#5a8a3e', sun: '#98c668' },
  flowers: ['#f4f1e6', '#f2cf4a', '#ef8fa8', '#b9a0e0', '#f08a5a'],
  plaza: { base: '#d6c3a2', light: '#e3d3b6', seam: '#b3a083', dark: '#c7b393', accent: '#c89c7c' },
  meadow: { base: '#6a9a48', dark: '#5a8a3c', light: '#7cac56', blade: '#4e7c34' },
  savanna: { base: '#cdb15c', dark: '#b39648', light: '#dcc476', blade: '#a88a3c' },
  dirt: { base: '#a8825a', dark: '#93704b', light: '#b9946a', pebble: '#c7a67e' },
  bark: { base: '#7a5236', dark: '#634230', light: '#93653f', chip: '#a8784c' },
  outback: { base: '#c06c40', dark: '#a65a34', light: '#d27e50', pebble: '#e09a68' },
  rock: { base: '#9a9088', dark: '#7c736c', light: '#b4aaa0', crack: '#665e58' },
  stage: { base: '#8a5a3a', dark: '#6e4630', light: '#a06c46', seam: '#553624' },
  skirt: { red: '#b8302a', dark: '#8a2220', gold: '#e8b54a' },
  floor: { base: '#30492d', dark: '#263c25', light: '#3d5a36' },
} as const;

/** Seed for the zoo tiles' grass blades and grain (same art on every load). */
export const ZOO_TILESET_SEED = 5051;

type Painter = (tile: PixelBuffer, rng: Rng) => void;

function speckle(tile: PixelBuffer, rng: Rng, color: string, count: number): void {
  for (let i = 0; i < count; i++) tile.set(randomInt(rng, 0, 16), randomInt(rng, 0, 16), color);
}

function grass(blades: number): Painter {
  return (tile, rng) => {
    const { base, dark, light, blade, sun } = ZOO.grass;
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
  grass(2)(tile, rng);
  for (let i = 0; i < 6; i++) {
    const x = randomInt(rng, 1, 15);
    const y = randomInt(rng, 1, 15);
    tile.set(x, y, ZOO.flowers[randomInt(rng, 0, ZOO.flowers.length)] ?? '#f4f1e6');
    tile.set(x, y + 1, ZOO.grass.blade);
  }
}

/** Plaza paving: big square flagstones, two per tile, with a warm one here and there. */
function plaza(tile: PixelBuffer, rng: Rng): void {
  const { base, light, seam, dark, accent } = ZOO.plaza;
  tile.fillRect(0, 0, 16, 16, base);
  if (rng() < 0.3) tile.fillRect(0, 0, 8, 8, accent);
  speckle(tile, rng, dark, 12);
  speckle(tile, rng, light, 8);
  for (const at of [0, 8]) {
    tile.fillRect(0, at, 16, 1, light);
    tile.fillRect(at, 0, 1, 16, light);
    tile.fillRect(0, at + 7, 16, 1, seam);
    tile.fillRect(at + 7, 0, 1, 16, seam);
  }
}

/** Long exhibit grass, a deeper green than the lawns, with tall blades. */
function meadow(tile: PixelBuffer, rng: Rng): void {
  const { base, dark, light, blade } = ZOO.meadow;
  tile.fillRect(0, 0, 16, 16, base);
  speckle(tile, rng, dark, 24);
  speckle(tile, rng, light, 14);
  for (let i = 0; i < 9; i++) {
    const x = randomInt(rng, 1, 15);
    const y = randomInt(rng, 3, 15);
    tile.set(x, y, blade);
    tile.set(x, y - 1, blade);
    tile.set(x + (rng() < 0.5 ? -1 : 1), y - 2, light);
  }
}

/** Dry savanna grass: golden, in tufts. */
function savanna(tile: PixelBuffer, rng: Rng): void {
  const { base, dark, light, blade } = ZOO.savanna;
  tile.fillRect(0, 0, 16, 16, base);
  speckle(tile, rng, dark, 22);
  speckle(tile, rng, light, 16);
  for (let i = 0; i < 5; i++) {
    const x = randomInt(rng, 2, 14);
    const y = randomInt(rng, 4, 15);
    tile.set(x - 1, y - 1, blade);
    tile.set(x, y - 2, blade);
    tile.set(x + 1, y - 1, blade);
    tile.set(x, y, dark);
  }
}

/** Packed earth, with pebbles (elephants, tigers). */
function dirt(tile: PixelBuffer, rng: Rng): void {
  const { base, dark, light, pebble } = ZOO.dirt;
  tile.fillRect(0, 0, 16, 16, base);
  speckle(tile, rng, dark, 26);
  speckle(tile, rng, light, 18);
  for (let i = 0; i < 3; i++) {
    const x = randomInt(rng, 1, 14);
    const y = randomInt(rng, 1, 14);
    tile.fillRect(x, y, 2, 1, pebble);
    tile.set(x, y + 1, dark);
  }
}

/** Bark chips under the climbing frames (gorillas, red pandas). */
function bark(tile: PixelBuffer, rng: Rng): void {
  const { base, dark, light, chip } = ZOO.bark;
  tile.fillRect(0, 0, 16, 16, base);
  speckle(tile, rng, dark, 30);
  for (let i = 0; i < 10; i++) {
    const x = randomInt(rng, 0, 15);
    const y = randomInt(rng, 0, 16);
    tile.fillRect(x, y, 2, 1, rng() < 0.5 ? chip : light);
  }
}

/** Red outback earth (kangaroos), dusty and pebbled. */
function outback(tile: PixelBuffer, rng: Rng): void {
  const { base, dark, light, pebble } = ZOO.outback;
  tile.fillRect(0, 0, 16, 16, base);
  speckle(tile, rng, dark, 24);
  speckle(tile, rng, light, 18);
  speckle(tile, rng, pebble, 6);
}

/** Rockwork: big stones, an exhibit's back wall or a divider between two. */
function rockwork(tile: PixelBuffer, rng: Rng): void {
  const { base, dark, light, crack } = ZOO.rock;
  tile.fillRect(0, 0, 16, 16, base);
  speckle(tile, rng, dark, 16);
  for (const [x, y, w, h] of [
    [0, 0, 9, 7],
    [9, 0, 7, 9],
    [0, 7, 6, 9],
    [6, 9, 10, 7],
  ] as const) {
    tile.fillRect(x, y, w, 1, light);
    tile.fillRect(x, y, 1, h, light);
    tile.fillRect(x, y + h - 1, w, 1, crack);
    tile.fillRect(x + w - 1, y, 1, h, crack);
  }
}

/** The festival stage: wooden planks running across. */
function stage(tile: PixelBuffer, rng: Rng): void {
  const { base, dark, light, seam } = ZOO.stage;
  tile.fillRect(0, 0, 16, 16, base);
  speckle(tile, rng, dark, 12);
  for (const y of [0, 4, 8, 12]) {
    tile.fillRect(0, y, 16, 1, light);
    tile.fillRect(0, y + 3, 16, 1, seam);
  }
  for (const [x, y] of [
    [5, 1],
    [12, 5],
    [3, 9],
    [10, 13],
  ] as const) {
    tile.fillRect(x, y, 1, 2, seam);
  }
}

/** The stage's front: red cloth with a golden hem and tassels. */
function stageFront(tile: PixelBuffer, rng: Rng): void {
  const { red, dark, gold } = ZOO.skirt;
  stage(tile, rng);
  tile.fillRect(0, 4, 16, 12, red);
  for (const x of [3, 8, 13]) tile.fillRect(x, 5, 1, 11, dark);
  tile.fillRect(0, 4, 16, 1, gold);
  tile.fillRect(0, 14, 16, 1, gold);
  for (const x of [1, 6, 11]) tile.set(x, 15, gold);
}

function forestFloor(tile: PixelBuffer, rng: Rng): void {
  const { base, dark, light } = ZOO.floor;
  tile.fillRect(0, 0, 16, 16, base);
  speckle(tile, rng, dark, 30);
  speckle(tile, rng, light, 14);
}

const PAINTERS: Readonly<Record<(typeof TILESETS.zoo.tiles)[number], Painter>> = {
  grass: grass(4),
  'grass-2': grass(6),
  flowers,
  plaza,
  meadow,
  savanna,
  dirt,
  bark,
  outback,
  rockwork,
  stage,
  'stage-front': stageFront,
  // Drawn over by art/terrain.ts: water in a lawn, and a pool in an exhibit of earth.
  path: grass(3),
  water: grass(2),
  pool: dirt,
  woods: forestFloor,
};

export function paintZooTileset(tileSize: number): PixelBuffer {
  const names = TILESETS.zoo.tiles;
  const sheet = new PixelBuffer(tileSize * names.length, tileSize);
  names.forEach((name, index) => {
    const tile = new PixelBuffer(16, 16);
    PAINTERS[name](tile, createRng(ZOO_TILESET_SEED + index));
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) sheet.set(index * tileSize + x, y, tile.get(x, y));
    }
  });
  return sheet;
}
