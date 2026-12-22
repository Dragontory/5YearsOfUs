import { TILESETS } from '../maps/tilesets';
import { createRng, randomInt, type Rng } from '../utils/random';
import { PixelBuffer } from './pixelBuffer';
import { asphalt, centerLine, crosswalk, sidewalk, speckle, type Painter } from './suburbTileset';
import { concreteAt } from './terrain';

/**
 * The California tileset (chapter 7: UC San Diego and La Jolla), painted in code, in
 * warmer, brighter colors than Ohio's: sunny grass and golden dry grass, beds of
 * bougainvillea, pale concrete plazas, terracotta tiles, sand and the trolley's track.
 * Sidewalks and roads are the suburb's.
 *
 * `path`, `ocean`, `rocks` and `woods` are drawn here as the ground beneath them; they
 * are painted over the tiles as one picture (see art/terrain.ts), and so are the curbs.
 */

export const CALIFORNIA = {
  grass: { base: '#88bb56', dark: '#79ab49', light: '#9ccb67', blade: '#699c40', sun: '#b8dc76' },
  dry: { base: '#cdb46b', dark: '#b59c56', light: '#dfc983', blade: '#a68d48' },
  lawn: { light: '#90c45b', dark: '#81b54f', blade: '#73a746' },
  bloom: { magenta: '#d2367f', pink: '#ea63a1', orange: '#f0913f', leaf: '#5f8f3c' },
  mulch: { base: '#8a5f3f', dark: '#6f4a31', light: '#a57452' },
  terracotta: { base: '#c9734c', dark: '#b2623f', light: '#d98a62', grout: '#e6caa9' },
  sand: { base: '#ead6a5', dark: '#dcc38e', light: '#f5e7c3', shell: '#fffaf0' },
  rock: { base: '#b38a63', dark: '#977150', light: '#cda57b', crack: '#76573e', weed: '#5c7a4a' },
  track: {
    ballast: '#8f8982',
    stone: '#a7a19a',
    tie: '#6c5545',
    rail: '#c9cdd3',
    shade: '#585c64',
  },
  floor: { base: '#5d5940', dark: '#4b4834', light: '#76704f' },
} as const;

/** Seed for the California tiles' blades and grain (same art on every load). */
export const CALIFORNIA_TILESET_SEED = 7071;

function grass(blades: number, palette: typeof CALIFORNIA.grass | typeof CALIFORNIA.dry): Painter {
  return (tile, rng) => {
    const { base, dark, light, blade } = palette;
    const sun = 'sun' in palette ? palette.sun : light;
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

function lawn(shade: 'light' | 'dark'): Painter {
  return (tile, rng) => {
    const { light, dark, blade } = CALIFORNIA.lawn;
    tile.fillRect(0, 0, 16, 16, shade === 'light' ? light : dark);
    speckle(tile, rng, blade, 10);
    speckle(tile, rng, shade === 'light' ? dark : light, 8);
  };
}

/** A bed of bougainvillea: magenta and pink bracts over dark leaves, a few orange. */
function flowers(tile: PixelBuffer, rng: Rng): void {
  const { magenta, pink, orange, leaf } = CALIFORNIA.bloom;
  tile.fillRect(0, 0, 16, 16, CALIFORNIA.mulch.base);
  speckle(tile, rng, CALIFORNIA.mulch.dark, 14);
  const clumps = [
    [3, 3],
    [11, 3],
    [7, 8],
    [2, 12],
    [12, 12],
  ] as const;
  for (const [index, [cx, cy]] of clumps.entries()) {
    const x = cx + randomInt(rng, -1, 1);
    const y = cy + randomInt(rng, -1, 1);
    tile.fillRect(x - 2, y, 5, 3, leaf);
    tile.set(x - 2, y + 2, '#456d2c');
    tile.set(x + 2, y + 2, '#456d2c');
    const color = index === 2 ? orange : index % 2 === 0 ? magenta : pink;
    tile.fillRect(x - 1, y - 1, 3, 2, color);
    tile.set(x, y - 2, color);
    tile.set(x + 2, y, color);
    tile.set(x - 1, y - 1, index === 2 ? '#f7b46a' : '#f39ac4');
  }
}

/** Bark mulch, warm brown, with a few succulents. */
function mulch(tile: PixelBuffer, rng: Rng): void {
  const { base, dark, light } = CALIFORNIA.mulch;
  tile.fillRect(0, 0, 16, 16, base);
  speckle(tile, rng, dark, 30);
  speckle(tile, rng, light, 16);
  for (let i = 0; i < 2; i++) {
    const x = randomInt(rng, 3, 12);
    const y = randomInt(rng, 3, 12);
    // A little rosette: pale blue-green leaves round a darker heart.
    tile.fillRect(x - 1, y, 3, 1, '#8fb8a2');
    tile.fillRect(x, y - 1, 1, 3, '#8fb8a2');
    tile.set(x, y, '#5f8a73');
    tile.set(x - 1, y + 1, '#6d977f');
    tile.set(x + 1, y + 1, '#6d977f');
  }
}

/** Concrete paving that matches concrete walkways (see art/terrain.ts). */
function concrete(tile: PixelBuffer): void {
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) tile.set(x, y, concreteAt(x, y));
  }
}

/** Terracotta tiles, four to a tile, each a little different, in pale grout. */
function plaza(tile: PixelBuffer, rng: Rng): void {
  const { base, dark, light, grout } = CALIFORNIA.terracotta;
  tile.fillRect(0, 0, 16, 16, grout);
  for (const [x, y] of [
    [0, 0],
    [8, 0],
    [0, 8],
    [8, 8],
  ] as const) {
    const shade = (x + y) % 16 === 0 ? base : dark;
    tile.fillRect(x, y, 7, 7, shade);
    tile.fillRect(x, y, 7, 1, light);
    tile.fillRect(x, y, 1, 7, light);
    if (rng() < 0.5) tile.set(x + randomInt(rng, 2, 6), y + randomInt(rng, 2, 6), light);
  }
}

/** Beach sand: pale and warm, rippled a little, with the odd shell. */
function sand(tile: PixelBuffer, rng: Rng): void {
  const { base, dark, light, shell } = CALIFORNIA.sand;
  tile.fillRect(0, 0, 16, 16, base);
  speckle(tile, rng, dark, 22);
  speckle(tile, rng, light, 14);
  for (let i = 0; i < 2; i++) {
    const x = randomInt(rng, 1, 11);
    const y = randomInt(rng, 2, 14);
    tile.fillRect(x, y, 4, 1, dark);
  }
  if (rng() < 0.4) tile.set(randomInt(rng, 2, 14), randomInt(rng, 2, 14), shell);
}

/** The shadowed cracks between the rocks (the boulders are painted over them). */
function crevice(tile: PixelBuffer, rng: Rng): void {
  const { crack, dark, weed } = CALIFORNIA.rock;
  tile.fillRect(0, 0, 16, 16, crack);
  speckle(tile, rng, dark, 20);
  for (let i = 0; i < 2; i++) tile.set(randomInt(rng, 1, 15), randomInt(rng, 1, 15), weed);
}

/** The trolley's track, running across: gravel, wooden ties and two steel rails. */
function track(tile: PixelBuffer, rng: Rng): void {
  const { ballast, stone, tie, rail, shade } = CALIFORNIA.track;
  tile.fillRect(0, 0, 16, 16, ballast);
  speckle(tile, rng, stone, 26);
  speckle(tile, rng, shade, 10);
  for (let x = 1; x < 16; x += 5) tile.fillRect(x, 2, 3, 12, tie);
  for (const y of [4, 10]) {
    tile.fillRect(0, y, 16, 1, rail);
    tile.fillRect(0, y + 1, 16, 1, shade);
  }
}

/** The ground under the eucalyptus: dry leaf litter, olive and brown. */
function grove(tile: PixelBuffer, rng: Rng): void {
  const { base, dark, light } = CALIFORNIA.floor;
  tile.fillRect(0, 0, 16, 16, base);
  speckle(tile, rng, dark, 26);
  speckle(tile, rng, light, 14);
}

const PAINTERS: Readonly<Record<(typeof TILESETS.california.tiles)[number], Painter>> = {
  grass: grass(4, CALIFORNIA.grass),
  'grass-2': grass(7, CALIFORNIA.grass),
  'dry-grass': grass(9, CALIFORNIA.dry),
  lawn: lawn('light'),
  'lawn-alt': lawn('dark'),
  flowers,
  mulch,
  concrete,
  plaza,
  sidewalk,
  road: asphalt,
  'road-line-h': centerLine('h'),
  'road-line-v': centerLine('v'),
  'crosswalk-h': crosswalk('h'),
  'crosswalk-v': crosswalk('v'),
  sand,
  track,
  // Drawn over by art/terrain.ts.
  rocks: crevice,
  path: grass(3, CALIFORNIA.dry),
  ocean: sand,
  woods: grove,
  pier: sand,
  'pier-sand': sand,
};

export function paintCaliforniaTileset(tileSize: number): PixelBuffer {
  const names = TILESETS.california.tiles;
  const sheet = new PixelBuffer(tileSize * names.length, tileSize);
  names.forEach((name, index) => {
    const tile = new PixelBuffer(16, 16);
    PAINTERS[name](tile, createRng(CALIFORNIA_TILESET_SEED + index));
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) sheet.set(index * tileSize + x, y, tile.get(x, y));
    }
  });
  return sheet;
}
