import { TILESETS } from '../maps/tilesets';
import { createRng, randomInt, type Rng } from '../utils/random';
import { PixelBuffer } from './pixelBuffer';
import {
  SUBURB,
  asphalt,
  centerLine,
  crosswalk,
  forestFloor,
  grass,
  lawn,
  mulch,
  sidewalk,
  speckle,
  type Painter,
} from './suburbTileset';
import { brickAt } from './terrain';

/**
 * The campus tileset (chapter 6: Ohio State), painted in code. The lawns, sidewalks and
 * road are the suburb's; the campus adds flower beds in scarlet and white, brick paving
 * that matches the walkways, and pale limestone for the library's terrace.
 *
 * `water` and `woods` are drawn here as the ground beneath them; they are painted over
 * the tiles as one picture (see art/terrain.ts), and so are the curbs along the road.
 */

export const CAMPUS = {
  /** Scarlet and gray, and the white of the flower beds. */
  scarlet: { light: '#d8343a', base: '#b8202a', dark: '#8c141e' },
  gray: { light: '#c9ccd1', base: '#a3a7ae', dark: '#7c8089' },
  stone: { base: '#e4dccb', light: '#efe9db', seam: '#c4b9a3', dark: '#d3c9b4' },
} as const;

/** Seed for the campus tiles' grass blades and grain (same art on every load). */
export const CAMPUS_TILESET_SEED = 6061;

/** A bed of scarlet and white flowers: little clumps of leaves, each with a few blooms. */
function flowers(tile: PixelBuffer, rng: Rng): void {
  tile.fillRect(0, 0, 16, 16, SUBURB.mulch.base);
  speckle(tile, rng, SUBURB.mulch.dark, 18);
  const blooms = [CAMPUS.scarlet.base, '#f4f1e6', CAMPUS.scarlet.light, CAMPUS.scarlet.base];
  const clumps = [
    [3, 3],
    [11, 2],
    [7, 8],
    [2, 12],
    [12, 11],
  ] as const;
  for (const [index, [cx, cy]] of clumps.entries()) {
    const x = cx + randomInt(rng, -1, 1);
    const y = cy + randomInt(rng, -1, 1);
    tile.fillRect(x - 1, y, 4, 3, SUBURB.grass.blade);
    tile.set(x - 1, y + 2, SUBURB.grass.dark);
    tile.set(x + 2, y + 2, SUBURB.grass.dark);
    // A five-petal bloom, with a bud beside it.
    const color = blooms[index % blooms.length] ?? CAMPUS.scarlet.base;
    tile.set(x, y - 1, color);
    tile.set(x - 1, y, color);
    tile.set(x + 1, y, color);
    tile.set(x, y + 1, color);
    tile.set(x, y, '#f2d36b');
    tile.set(x + 2, y + 1, CAMPUS.scarlet.dark);
  }
}

/** Brick paving in the same bond and colors as the walkways, so they join up. */
function brick(tile: PixelBuffer): void {
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) tile.set(x, y, brickAt(x, y));
  }
}

/** Limestone slabs, two to a tile, with thin seams. */
function stone(tile: PixelBuffer, rng: Rng): void {
  const { base, light, seam, dark } = CAMPUS.stone;
  tile.fillRect(0, 0, 16, 16, base);
  speckle(tile, rng, dark, 12);
  speckle(tile, rng, light, 8);
  tile.fillRect(0, 7, 16, 1, seam);
  tile.fillRect(0, 15, 16, 1, seam);
  tile.fillRect(9, 0, 1, 7, seam);
  tile.fillRect(3, 8, 1, 7, seam);
  tile.fillRect(0, 0, 16, 1, light);
  tile.fillRect(0, 8, 16, 1, light);
}

const PAINTERS: Readonly<Record<(typeof TILESETS.campus.tiles)[number], Painter>> = {
  grass: grass(4),
  'grass-2': grass(6),
  lawn: lawn('light'),
  'lawn-alt': lawn('dark'),
  flowers,
  mulch,
  brick,
  stone,
  sidewalk,
  road: asphalt,
  'road-line-h': centerLine('h'),
  'crosswalk-h': crosswalk('h'),
  // Drawn over by art/terrain.ts.
  water: grass(2),
  woods: forestFloor,
};

export function paintCampusTileset(tileSize: number): PixelBuffer {
  const names = TILESETS.campus.tiles;
  const sheet = new PixelBuffer(tileSize * names.length, tileSize);
  names.forEach((name, index) => {
    const tile = new PixelBuffer(16, 16);
    PAINTERS[name](tile, createRng(CAMPUS_TILESET_SEED + index));
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) sheet.set(index * tileSize + x, y, tile.get(x, y));
    }
  });
  return sheet;
}
