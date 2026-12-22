import { TILESETS } from '../maps/tilesets';
import { createRng, randomInt, type Rng } from '../utils/random';
import { PixelBuffer } from './pixelBuffer';
import { speckle, type Painter } from './suburbTileset';
import { brickAt, concreteAt } from './terrain';

/**
 * The theme park tileset (chapter 8), painted in code: lawns kept like a garden, beds of
 * bright flowers, red brick and pale concrete (matching the walkways, so walkways can run
 * unseen across them), warm cobbles in the fairytale quarter, a reddish street with a
 * streetcar's rails, the castle's granite footing, the grassy embankment the railroad
 * runs along, and its track. Original art.
 *
 * `path`, `water` and `woods` are drawn here as the ground beneath them; they are
 * painted over the tiles as one picture (see art/terrain.ts), and so are the curbs
 * along the street. The bridge over the moat is water underneath; a decal is its deck.
 */

export const THEMEPARK = {
  grass: { base: '#72bf52', dark: '#63ad46', light: '#86d064', blade: '#559a3c', sun: '#a6e07a' },
  lawn: { light: '#7cc95a', dark: '#6dba4d', blade: '#5ea844' },
  bloom: ['#ff5a6e', '#ffd34d', '#b77cff', '#fff4f0', '#ff8fc8', '#ff9f43'],
  soil: { base: '#6b4a35', dark: '#563a29', light: '#82593f' },
  cobble: { base: '#cdb89a', dark: '#b39d80', light: '#e2d1b6', gap: '#8f7d68' },
  street: { base: '#9a5d4c', dark: '#874e40', light: '#ad6c59', grain: '#c08470' },
  rail: { steel: '#d2d6dc', shade: '#5e5a60', slot: '#5b3a31' },
  granite: { base: '#a9a4a6', dark: '#8d888b', light: '#c2bec0', seam: '#77727a' },
  berm: { base: '#5fa443', dark: '#4f9038', light: '#73b955', shrub: '#3f7a2e' },
  track: {
    ballast: '#8c837c',
    stone: '#a49c94',
    tie: '#6a4e3c',
    rail: '#cfd3d8',
    shade: '#55585f',
  },
  floor: { base: '#3f6a37', dark: '#33592d', light: '#4e7d43' },
} as const;

/** Seed for the theme park tiles' blades and grain (same art on every load). */
export const THEMEPARK_TILESET_SEED = 8081;

function grass(blades: number): Painter {
  return (tile, rng) => {
    const { base, dark, light, blade, sun } = THEMEPARK.grass;
    tile.fillRect(0, 0, 16, 16, base);
    speckle(tile, rng, dark, 16);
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
    const { light, dark, blade } = THEMEPARK.lawn;
    tile.fillRect(0, 0, 16, 16, shade === 'light' ? light : dark);
    speckle(tile, rng, blade, 10);
    speckle(tile, rng, shade === 'light' ? dark : light, 8);
  };
}

/** A bed of bright flowers in rows, as a gardener plants them: every color at once. */
function flowers(tile: PixelBuffer, rng: Rng): void {
  const { base, dark } = THEMEPARK.soil;
  tile.fillRect(0, 0, 16, 16, base);
  speckle(tile, rng, dark, 12);
  for (let row = 0; row < 4; row++) {
    for (let column = 0; column < 4; column++) {
      const x = column * 4 + (row % 2) * 2;
      const y = row * 4 + 1;
      const color = THEMEPARK.bloom[(row * 2 + column + randomInt(rng, 0, 2)) % 6]!;
      tile.fillRect(x, y + 1, 3, 2, '#4c8a34');
      tile.fillRect(x, y, 2, 2, color);
      tile.set(x + 1, y - 1 < 0 ? 0 : y - 1, color);
      tile.set(x, y, '#fffbe8');
    }
  }
}

/** Dark soil under hedges and trees. */
function mulch(tile: PixelBuffer, rng: Rng): void {
  const { base, dark, light } = THEMEPARK.soil;
  tile.fillRect(0, 0, 16, 16, base);
  speckle(tile, rng, dark, 30);
  speckle(tile, rng, light, 14);
}

/** Paving that matches walkways of the same name (see art/terrain.ts). */
function paving(at: (x: number, y: number) => string): Painter {
  return (tile) => {
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) tile.set(x, y, at(x, y));
    }
  };
}

/** Rounded cobbles, warm and pale, in uneven rows, with dark gaps between. */
function cobble(tile: PixelBuffer, rng: Rng): void {
  const { base, dark, light, gap } = THEMEPARK.cobble;
  tile.fillRect(0, 0, 16, 16, gap);
  for (let row = 0; row < 4; row++) {
    const shift = row % 2 === 0 ? 0 : 2;
    for (let x = -shift; x < 16; x += 4) {
      const y = row * 4;
      const shade = rng() < 0.25 ? dark : base;
      tile.fillRect(x + 1, y, 2, 3, shade);
      tile.fillRect(x, y + 1, 4, 1, shade);
      tile.set(x + 1, y, light);
      tile.set(x, y + 1, light);
    }
  }
}

/** The street: warm red pavement, a little worn. */
function street(tile: PixelBuffer, rng: Rng): void {
  const { base, dark, light, grain } = THEMEPARK.street;
  tile.fillRect(0, 0, 16, 16, base);
  speckle(tile, rng, dark, 24);
  speckle(tile, rng, light, 14);
  speckle(tile, rng, grain, 4);
}

/** The street with the streetcar's two rails running up it, set in the pavement. */
function streetRail(tile: PixelBuffer, rng: Rng): void {
  street(tile, rng);
  const { steel, shade, slot } = THEMEPARK.rail;
  for (const x of [3, 11]) {
    tile.fillRect(x - 1, 0, 1, 16, slot);
    tile.fillRect(x, 0, 1, 16, steel);
    tile.fillRect(x + 1, 0, 1, 16, shade);
  }
}

/** Big granite blocks, the castle's footing. */
function granite(tile: PixelBuffer, rng: Rng): void {
  const { base, dark, light, seam } = THEMEPARK.granite;
  tile.fillRect(0, 0, 16, 16, base);
  speckle(tile, rng, dark, 16);
  speckle(tile, rng, light, 10);
  tile.fillRect(0, 7, 16, 1, seam);
  tile.fillRect(0, 15, 16, 1, seam);
  tile.fillRect(10, 0, 1, 7, seam);
  tile.fillRect(4, 8, 1, 7, seam);
  tile.fillRect(0, 0, 16, 1, light);
  tile.fillRect(0, 8, 16, 1, light);
}

/** The railroad's embankment: thick grass with clipped shrubs. */
function berm(tile: PixelBuffer, rng: Rng): void {
  const { base, dark, light, shrub } = THEMEPARK.berm;
  tile.fillRect(0, 0, 16, 16, base);
  speckle(tile, rng, dark, 22);
  speckle(tile, rng, light, 12);
  const x = randomInt(rng, 3, 12);
  const y = randomInt(rng, 4, 12);
  tile.fillEllipse(x, y, 3, 2, shrub);
  tile.set(x - 1, y - 1, light);
}

/** The railroad, running across: gravel, wooden ties and two steel rails. */
function track(tile: PixelBuffer, rng: Rng): void {
  const { ballast, stone, tie, rail, shade } = THEMEPARK.track;
  tile.fillRect(0, 0, 16, 16, ballast);
  speckle(tile, rng, stone, 26);
  speckle(tile, rng, shade, 10);
  for (let x = 1; x < 16; x += 5) tile.fillRect(x, 2, 3, 12, tie);
  for (const y of [4, 10]) {
    tile.fillRect(0, y, 16, 1, rail);
    tile.fillRect(0, y + 1, 16, 1, shade);
  }
}

/** The shady ground under the trees. */
function forest(tile: PixelBuffer, rng: Rng): void {
  const { base, dark, light } = THEMEPARK.floor;
  tile.fillRect(0, 0, 16, 16, base);
  speckle(tile, rng, dark, 26);
  speckle(tile, rng, light, 14);
}

const PAINTERS: Readonly<Record<(typeof TILESETS.themepark.tiles)[number], Painter>> = {
  grass: grass(4),
  'grass-2': grass(7),
  lawn: lawn('light'),
  'lawn-alt': lawn('dark'),
  flowers,
  mulch,
  brick: paving(brickAt),
  concrete: paving(concreteAt),
  cobble,
  street,
  'street-rail': streetRail,
  stone: granite,
  berm,
  track,
  // Drawn over by art/terrain.ts.
  water: grass(2),
  bridge: grass(2),
  path: grass(2),
  woods: forest,
};

export function paintThemeparkTileset(tileSize: number): PixelBuffer {
  const names = TILESETS.themepark.tiles;
  const sheet = new PixelBuffer(tileSize * names.length, tileSize);
  names.forEach((name, index) => {
    const tile = new PixelBuffer(16, 16);
    PAINTERS[name](tile, createRng(THEMEPARK_TILESET_SEED + index));
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) sheet.set(index * tileSize + x, y, tile.get(x, y));
    }
  });
  return sheet;
}
