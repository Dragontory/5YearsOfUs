import { TILESETS } from '../maps/tilesets';
import { createRng, randomInt, type Rng } from '../utils/random';
import { PixelBuffer } from './pixelBuffer';

/**
 * The suburb tileset (chapter 4: Beachwood and Solon), painted in code: lawns, sidewalks,
 * driveways, roads with their markings, and brick paving. Light comes from the upper
 * left, as everywhere else.
 *
 * `path`, `water` and `woods` are drawn here as the ground beneath them; they are
 * painted over the tiles as one picture (see art/terrain.ts), and so are the curbs along
 * the roads.
 */

export const SUBURB = {
  grass: { base: '#76a852', dark: '#679846', light: '#88ba5f', blade: '#5c8c40', sun: '#9ac86a' },
  lawn: { light: '#80b456', dark: '#71a64b', blade: '#649a42' },
  flowers: ['#f4f1e6', '#f2cf4a', '#ef8fa8', '#b9a0e0', '#f08a5a'],
  mulch: { base: '#6b4632', dark: '#55362a', light: '#83573c' },
  concrete: { base: '#cfc9bf', light: '#dcd7ce', seam: '#aaa398', dark: '#bdb6ab' },
  driveway: { base: '#b9b2a7', light: '#c6bfb4', seam: '#9c958a', stain: '#a59e93' },
  asphalt: { base: '#4a4850', dark: '#3f3d45', light: '#57555d', grain: '#625f68' },
  paint: { yellow: '#e9c34e', white: '#ece8de' },
  brick: { base: '#b56a52', dark: '#9a5644', light: '#c98166', mortar: '#d9c4b2' },
  floor: { base: '#30492d', dark: '#263c25', light: '#3d5a36' },
} as const;

/** Seed for the suburb tiles' grass blades and grain (same art on every load). */
export const SUBURB_TILESET_SEED = 4041;

export type Painter = (tile: PixelBuffer, rng: Rng) => void;

export function speckle(tile: PixelBuffer, rng: Rng, color: string, count: number): void {
  for (let i = 0; i < count; i++) tile.set(randomInt(rng, 0, 16), randomInt(rng, 0, 16), color);
}

export function grass(blades: number): Painter {
  return (tile, rng) => {
    const { base, dark, light, blade, sun } = SUBURB.grass;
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

/** A mown lawn: even, fine grass in one shade of a striped pair. */
export function lawn(shade: 'light' | 'dark'): Painter {
  return (tile, rng) => {
    const { light, dark, blade } = SUBURB.lawn;
    tile.fillRect(0, 0, 16, 16, shade === 'light' ? light : dark);
    speckle(tile, rng, blade, 10);
    speckle(tile, rng, shade === 'light' ? dark : light, 8);
  };
}

function flowers(tile: PixelBuffer, rng: Rng): void {
  grass(2)(tile, rng);
  for (let i = 0; i < 6; i++) {
    const x = randomInt(rng, 1, 15);
    const y = randomInt(rng, 1, 15);
    tile.set(x, y, SUBURB.flowers[randomInt(rng, 0, SUBURB.flowers.length)] ?? '#f4f1e6');
    tile.set(x, y + 1, SUBURB.grass.blade);
  }
}

/** A garden bed: dark mulch with little plants. */
export function mulch(tile: PixelBuffer, rng: Rng): void {
  const { base, dark, light } = SUBURB.mulch;
  tile.fillRect(0, 0, 16, 16, base);
  speckle(tile, rng, dark, 30);
  speckle(tile, rng, light, 16);
  for (let i = 0; i < 3; i++) {
    const x = randomInt(rng, 2, 13);
    const y = randomInt(rng, 3, 13);
    tile.fillRect(x - 1, y, 3, 2, SUBURB.grass.dark);
    tile.set(x, y - 1, SUBURB.grass.light);
    tile.set(x, y, SUBURB.flowers[randomInt(rng, 1, SUBURB.flowers.length)] ?? '#f2cf4a');
  }
}

/** Sidewalk: a square concrete slab per tile, seams along its right and bottom edges. */
export function sidewalk(tile: PixelBuffer, rng: Rng): void {
  const { base, light, seam, dark } = SUBURB.concrete;
  tile.fillRect(0, 0, 16, 16, base);
  speckle(tile, rng, dark, 10);
  speckle(tile, rng, light, 8);
  tile.fillRect(0, 0, 16, 1, light);
  tile.fillRect(0, 0, 1, 16, light);
  tile.fillRect(15, 0, 1, 16, seam);
  tile.fillRect(0, 15, 16, 1, seam);
}

function driveway(tile: PixelBuffer, rng: Rng): void {
  const { base, light, seam, stain } = SUBURB.driveway;
  tile.fillRect(0, 0, 16, 16, base);
  speckle(tile, rng, light, 10);
  speckle(tile, rng, stain, 10);
  tile.fillRect(0, 15, 16, 1, seam);
}

export function asphalt(tile: PixelBuffer, rng: Rng): void {
  const { base, dark, light, grain } = SUBURB.asphalt;
  tile.fillRect(0, 0, 16, 16, base);
  speckle(tile, rng, dark, 26);
  speckle(tile, rng, light, 14);
  speckle(tile, rng, grain, 5);
}

/** A dashed yellow center line across the tile's middle (dashes line up tile to tile). */
export function centerLine(direction: 'h' | 'v'): Painter {
  return (tile, rng) => {
    asphalt(tile, rng);
    const { yellow } = SUBURB.paint;
    if (direction === 'h') tile.fillRect(0, 7, 10, 2, yellow);
    else tile.fillRect(7, 0, 2, 10, yellow);
  };
}

/** Crosswalk bars, running the same way as the road. */
export function crosswalk(direction: 'h' | 'v'): Painter {
  return (tile, rng) => {
    asphalt(tile, rng);
    const { white } = SUBURB.paint;
    for (const at of [1, 6, 11]) {
      if (direction === 'h') tile.fillRect(2, at, 12, 3, white);
      else tile.fillRect(at, 2, 3, 12, white);
    }
  };
}

/** A parking stall: asphalt with a white line along its top. */
function parkingLine(tile: PixelBuffer, rng: Rng): void {
  asphalt(tile, rng);
  tile.fillRect(0, 0, 16, 1, SUBURB.paint.white);
}

/** Red brick pavers in a running bond, with light mortar. */
function brick(tile: PixelBuffer, rng: Rng): void {
  const { base, dark, light, mortar } = SUBURB.brick;
  tile.fillRect(0, 0, 16, 16, base);
  for (let row = 0; row < 4; row++) {
    const y = row * 4;
    tile.fillRect(0, y + 3, 16, 1, mortar);
    const offset = row % 2 === 0 ? 0 : 4;
    for (let x = offset; x < 16; x += 8) tile.fillRect(x, y, 1, 3, mortar);
    tile.fillRect(0, y, 16, 1, light);
  }
  speckle(tile, rng, dark, 10);
}

export function forestFloor(tile: PixelBuffer, rng: Rng): void {
  const { base, dark, light } = SUBURB.floor;
  tile.fillRect(0, 0, 16, 16, base);
  speckle(tile, rng, dark, 30);
  speckle(tile, rng, light, 14);
}

const PAINTERS: Readonly<Record<(typeof TILESETS.suburb.tiles)[number], Painter>> = {
  grass: grass(4),
  'grass-2': grass(6),
  lawn: lawn('light'),
  'lawn-alt': lawn('dark'),
  flowers,
  mulch,
  sidewalk,
  driveway,
  road: asphalt,
  'road-line-h': centerLine('h'),
  'road-line-v': centerLine('v'),
  'crosswalk-h': crosswalk('h'),
  'crosswalk-v': crosswalk('v'),
  'parking-line': parkingLine,
  brick,
  // Drawn over by art/terrain.ts.
  path: grass(3),
  water: grass(2),
  woods: forestFloor,
};

export function paintSuburbTileset(tileSize: number): PixelBuffer {
  const names = TILESETS.suburb.tiles;
  const sheet = new PixelBuffer(tileSize * names.length, tileSize);
  names.forEach((name, index) => {
    const tile = new PixelBuffer(16, 16);
    PAINTERS[name](tile, createRng(SUBURB_TILESET_SEED + index));
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) sheet.set(index * tileSize + x, y, tile.get(x, y));
    }
  });
  return sheet;
}
