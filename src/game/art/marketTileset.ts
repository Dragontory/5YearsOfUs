import { TILESETS } from '../maps/tilesets';
import { createRng, randomInt, type Rng } from '../utils/random';
import { PixelBuffer } from './pixelBuffer';
import { speckle, type Painter } from './suburbTileset';
import { brickAt } from './terrain';

/**
 * The night market tileset (chapter 10), painted in code. The restaurants are rooms seen
 * cut away, like the club in chapter 1: the top of a wall (`roof`) over its face. Each
 * restaurant has its own walls: cream plaster between dark beams, pale wooden slats,
 * warm brick or gold patterned wallpaper (and the kitchen, white tiles), each with a
 * lower row (`*-base`) that meets the floor. Their dark timber fronts (`facade`) line
 * the street. Floors of honey wood, pale wood, dark slate, terracotta and a checked
 * kitchen floor; the
 * street is red brick (matching the walkways), the sidewalks pale stone. Planters edge
 * the market, and a garden lies beyond it. Original art; light from the upper left.
 *
 * `path` and `woods` are drawn here as the ground beneath them; they are painted over
 * the tiles as one picture (see art/terrain.ts).
 */

export const MARKET = {
  roof: { base: '#3b2c31', light: '#4b3a40', dark: '#2b2025' },
  beam: { base: '#5a3b2a', light: '#73503a', dark: '#432a1d' },
  plaster: { base: '#f0e2c6', dark: '#e2d0ae', shadow: '#c9b28c' },
  slats: { base: '#dcbd8f', light: '#e9cfa6', dark: '#c3a174', seam: '#a9875c' },
  brickWall: { base: '#a3523f', light: '#b86450', dark: '#8a4232', mortar: '#6b3a30' },
  facade: { base: '#4d3528', light: '#634634', dark: '#3a271d', seam: '#2e1f17' },
  plinth: { base: '#8a8178', light: '#a49b90', dark: '#6c645c' },
  planks: { base: '#b98450', alt: '#ad7a48', seam: '#8a5c35', light: '#c9955f' },
  paleWood: { base: '#e3c79c', alt: '#d9bc90', seam: '#b9996c', light: '#efd8b2' },
  slate: { base: '#4b4f5a', dark: '#3d414b', light: '#5d626e', edge: '#33363f' },
  pavers: { base: '#c8baa2', dark: '#b3a58c', light: '#d8ccb6', joint: '#9a8d76' },
  sill: { base: '#7a5236', light: '#9a6c4a', dark: '#5a3b26' },
  planter: {
    rim: '#8f5a44',
    rimLight: '#a96d55',
    soil: '#4e3626',
    leaf: '#3f7a3a',
    leafLight: '#5b9a4c',
  },
  grass: { base: '#4f8a45', dark: '#437a3b', light: '#609c52', blade: '#3a6c33' },
  bloom: ['#ff8fb8', '#ffd36a', '#c9a0ff', '#fff4e8'],
  floor: { base: '#35532f', dark: '#2b4527', light: '#41633a' },
  wallpaper: { base: '#c98f4a', light: '#ddb070', dark: '#a8733a', motif: '#f0cf8a' },
  kitchenTiles: { base: '#f4f1ea', light: '#ffffff', grout: '#cfc8bb', trim: '#9db89a' },
  terracotta: { base: '#c26a44', alt: '#b45f3c', light: '#d6825a', grout: '#8a4a32' },
  checker: { light: '#efe6d2', dark: '#9db89a', edge: '#d9ceb6' },
} as const;

/** Seed for the market tiles' grain (same art on every load). */
export const MARKET_TILESET_SEED = 1010;

/** The top of a wall, seen from above: dark, faintly mottled. */
function roof(tile: PixelBuffer, rng: Rng): void {
  const { base, light, dark } = MARKET.roof;
  tile.fillRect(0, 0, 16, 16, base);
  speckle(tile, rng, light, 10);
  speckle(tile, rng, dark, 10);
}

/** The shadow the wall's top casts on the face just below it. */
function capShadow(tile: PixelBuffer, color: string): void {
  tile.fillRect(0, 0, 16, 1, MARKET.roof.dark);
  tile.fillRect(0, 1, 16, 1, color);
}

/** Cream plaster between dark beams (the ramen shop). */
function plaster(tile: PixelBuffer, rng: Rng): void {
  const { base, dark, shadow } = MARKET.plaster;
  tile.fillRect(0, 0, 16, 16, base);
  speckle(tile, rng, dark, 8);
  capShadow(tile, shadow);
  // A beam along the top and a post every tile.
  tile.fillRect(0, 2, 16, 2, MARKET.beam.base);
  tile.fillRect(0, 2, 16, 1, MARKET.beam.light);
  tile.fillRect(0, 0, 2, 16, MARKET.beam.base);
  tile.fillRect(0, 0, 1, 16, MARKET.beam.light);
  tile.fillRect(2, 4, 14, 1, shadow);
}

/** Plaster over a panelled wooden wainscot, meeting the floor. */
function plasterBase(tile: PixelBuffer, rng: Rng): void {
  const { base, dark } = MARKET.plaster;
  tile.fillRect(0, 0, 16, 16, base);
  speckle(tile, rng, dark, 4);
  tile.fillRect(0, 0, 2, 16, MARKET.beam.base);
  tile.fillRect(0, 0, 1, 16, MARKET.beam.light);
  tile.fillRect(0, 5, 16, 1, MARKET.beam.light);
  tile.fillRect(0, 6, 16, 10, MARKET.beam.base);
  tile.fillRect(3, 8, 10, 5, MARKET.beam.dark);
  tile.fillRect(3, 8, 10, 1, MARKET.beam.light);
  tile.fillRect(0, 14, 16, 2, MARKET.beam.dark);
}

/** Pale wooden slats, standing side by side (the sushi bar). */
function slats(tile: PixelBuffer, rng: Rng, base: boolean): void {
  const { light, dark, seam } = MARKET.slats;
  tile.fillRect(0, 0, 16, 16, MARKET.slats.base);
  for (let x = 0; x < 16; x += 4) {
    tile.fillRect(x, 0, 1, 16, light);
    tile.fillRect(x + 3, 0, 1, 16, seam);
  }
  speckle(tile, rng, dark, 6);
  if (base) {
    // A stone skirting where the slats meet the floor.
    tile.fillRect(0, 11, 16, 1, MARKET.plinth.light);
    tile.fillRect(0, 12, 16, 4, MARKET.plinth.base);
    tile.fillRect(0, 15, 16, 1, MARKET.plinth.dark);
  } else {
    capShadow(tile, dark);
  }
}

/** Warm brick, in a running bond (the Korean barbecue, the cafe). */
function brickWall(tile: PixelBuffer, rng: Rng, base: boolean): void {
  const { light, dark, mortar } = MARKET.brickWall;
  tile.fillRect(0, 0, 16, 16, mortar);
  for (let row = 0; row < 4; row++) {
    const y = row * 4;
    const offset = (row % 2) * 4;
    for (let x = -offset; x < 16; x += 8) {
      const color = rng() < 0.3 ? dark : rng() < 0.3 ? light : MARKET.brickWall.base;
      tile.fillRect(Math.max(0, x), y, Math.min(16, x + 7) - Math.max(0, x), 3, color);
    }
  }
  if (base) {
    tile.fillRect(0, 11, 16, 1, MARKET.beam.light);
    tile.fillRect(0, 12, 16, 4, MARKET.beam.base);
    tile.fillRect(0, 15, 16, 1, MARKET.beam.dark);
  } else {
    capShadow(tile, mortar);
  }
}

/** The restaurants' fronts on the street: dark timber boards, a stone plinth below. */
function facade(tile: PixelBuffer, rng: Rng, base: boolean): void {
  const { light, dark, seam } = MARKET.facade;
  tile.fillRect(0, 0, 16, 16, MARKET.facade.base);
  for (let x = 0; x < 16; x += 5) {
    tile.fillRect(x, 0, 1, 16, seam);
    tile.fillRect(x + 1, 0, 1, 16, light);
  }
  speckle(tile, rng, dark, 8);
  if (base) {
    tile.fillRect(0, 10, 16, 1, MARKET.plinth.light);
    tile.fillRect(0, 11, 16, 5, MARKET.plinth.base);
    tile.fillRect(7, 11, 1, 5, MARKET.plinth.dark);
    tile.fillRect(0, 15, 16, 1, MARKET.plinth.dark);
  } else {
    // The eaves' shadow along the top.
    tile.fillRect(0, 0, 16, 2, MARKET.roof.dark);
    tile.fillRect(0, 2, 16, 1, seam);
  }
}

/** Four planks a tile, their joints staggered. */
function planks(colors: { base: string; alt: string; seam: string; light: string }): Painter {
  return (tile) => {
    const joints = [5, 13, 1, 9];
    for (let plank = 0; plank < 4; plank++) {
      const y = plank * 4;
      tile.fillRect(0, y, 16, 4, plank % 2 === 0 ? colors.base : colors.alt);
      tile.fillRect(0, y, 16, 1, colors.light);
      tile.fillRect(0, y + 3, 16, 1, colors.seam);
      tile.fillRect(joints[plank] ?? 0, y, 1, 3, colors.seam);
    }
  };
}

/** Dark slate squares, four a tile. */
function slate(tile: PixelBuffer, rng: Rng): void {
  const { base, dark, light, edge } = MARKET.slate;
  tile.fillRect(0, 0, 16, 16, base);
  for (const [x, y] of [
    [0, 0],
    [8, 0],
    [0, 8],
    [8, 8],
  ] as const) {
    tile.fillRect(x, y, 8, 1, light);
    tile.fillRect(x, y, 1, 8, light);
    tile.fillRect(x, y + 7, 8, 1, edge);
    tile.fillRect(x + 7, y, 1, 8, edge);
    if (rng() < 0.5) tile.fillRect(x + 2, y + 2, 4, 4, dark);
  }
}

/** Red brick paving, the same as the walkways' (so they run unseen along the street). */
function brick(tile: PixelBuffer): void {
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) tile.set(x, y, brickAt(x, y));
  }
}

/** Pale stone slabs, two rows a tile, the joints staggered. */
function pavers(tile: PixelBuffer, rng: Rng): void {
  const { base, dark, light, joint } = MARKET.pavers;
  tile.fillRect(0, 0, 16, 16, base);
  speckle(tile, rng, dark, 10);
  speckle(tile, rng, light, 8);
  for (const [y, x] of [
    [0, 0],
    [8, 8],
  ] as const) {
    tile.fillRect(0, y + 7, 16, 1, joint);
    tile.fillRect(x, y, 1, 7, joint);
    tile.fillRect(0, y, 16, 1, light);
  }
}

/** A wooden sill across a doorway. */
function threshold(tile: PixelBuffer): void {
  const { base, light, dark } = MARKET.sill;
  tile.fillRect(0, 0, 16, 16, base);
  for (let y = 0; y < 16; y += 4) {
    tile.fillRect(0, y, 16, 1, light);
    tile.fillRect(0, y + 3, 16, 1, dark);
  }
}

/** A raised planter, seen from above: a brick rim round soil and clipped greenery. */
function planter(tile: PixelBuffer, rng: Rng): void {
  const { rim, rimLight, soil, leaf, leafLight } = MARKET.planter;
  tile.fillRect(0, 0, 16, 16, soil);
  tile.fillRect(0, 0, 16, 3, rim);
  tile.fillRect(0, 0, 16, 1, rimLight);
  tile.fillRect(0, 13, 16, 3, rim);
  tile.fillRect(0, 13, 16, 1, rimLight);
  for (let i = 0; i < 4; i++) {
    const x = 2 + i * 4 + randomInt(rng, 0, 2);
    tile.fillEllipse(x, 7, 3, 3, leaf);
    tile.set(x - 1, 6, leafLight);
    tile.set(x, 5, leafLight);
  }
}

function grass(blades: number): Painter {
  return (tile, rng) => {
    const { base, dark, light, blade } = MARKET.grass;
    tile.fillRect(0, 0, 16, 16, base);
    speckle(tile, rng, dark, 16);
    speckle(tile, rng, light, 8);
    for (let i = 0; i < blades; i++) {
      const x = randomInt(rng, 1, 15);
      const y = randomInt(rng, 2, 15);
      tile.set(x, y, blade);
      tile.set(x - 1, y - 1, blade);
      tile.set(x + 1, y - 1, light);
    }
  };
}

/** Little flowers in the grass, pink and gold and lilac. */
function flowers(tile: PixelBuffer, rng: Rng): void {
  grass(3)(tile, rng);
  for (let i = 0; i < 7; i++) {
    const x = randomInt(rng, 1, 15);
    const y = randomInt(rng, 1, 15);
    const color = MARKET.bloom[i % MARKET.bloom.length]!;
    tile.set(x, y, color);
    tile.set(x + 1, y, color);
    tile.set(x, y + 1, MARKET.grass.blade);
  }
}

/** Gold wallpaper with a little pattern of diamonds (the cheesecake place). */
function wallpaper(tile: PixelBuffer, rng: Rng, base: boolean): void {
  const { light, dark, motif } = MARKET.wallpaper;
  tile.fillRect(0, 0, 16, 16, MARKET.wallpaper.base);
  speckle(tile, rng, dark, 6);
  for (const [x, y] of [
    [4, 4],
    [12, 12],
    [12, 4],
    [4, 12],
  ] as const) {
    if (base && y > 8) continue;
    tile.set(x, y - 1, motif);
    tile.set(x - 1, y, motif);
    tile.set(x + 1, y, motif);
    tile.set(x, y + 1, motif);
    tile.set(x, y, light);
  }
  if (base) {
    // A dark wooden wainscot along the bottom.
    tile.fillRect(0, 9, 16, 1, MARKET.beam.light);
    tile.fillRect(0, 10, 16, 6, MARKET.beam.base);
    tile.fillRect(2, 11, 12, 3, MARKET.beam.dark);
    tile.fillRect(0, 15, 16, 1, MARKET.beam.dark);
  } else {
    capShadow(tile, dark);
  }
}

/** White tiles in rows, the joints staggered (the kitchen). */
function kitchenTiles(tile: PixelBuffer, base: boolean): void {
  const { light, grout, trim } = MARKET.kitchenTiles;
  tile.fillRect(0, 0, 16, 16, MARKET.kitchenTiles.base);
  for (let row = 0; row < 4; row++) {
    const y = row * 4;
    tile.fillRect(0, y + 3, 16, 1, grout);
    tile.fillRect(0, y, 16, 1, light);
    const offset = (row % 2) * 4;
    for (let x = offset; x < 16; x += 8) tile.fillRect(x, y, 1, 3, grout);
  }
  if (base) {
    tile.fillRect(0, 12, 16, 1, light);
    tile.fillRect(0, 13, 16, 3, trim);
    tile.fillRect(0, 15, 16, 1, '#7a9a78');
  } else {
    capShadow(tile, grout);
  }
}

/** Warm terracotta squares, four a tile, a little uneven. */
function terracotta(tile: PixelBuffer, rng: Rng): void {
  const { base, alt, light, grout } = MARKET.terracotta;
  tile.fillRect(0, 0, 16, 16, grout);
  for (const [x, y] of [
    [0, 0],
    [8, 0],
    [0, 8],
    [8, 8],
  ] as const) {
    tile.fillRect(x, y, 7, 7, rng() < 0.5 ? base : alt);
    tile.fillRect(x, y, 7, 1, light);
  }
}

/** A checked floor, cream and sage. */
function checker(tile: PixelBuffer): void {
  const { light, dark, edge } = MARKET.checker;
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      const on = (Math.floor(x / 8) + Math.floor(y / 8)) % 2 === 0;
      tile.set(x, y, on ? light : dark);
    }
  }
  tile.fillRect(0, 0, 8, 1, edge);
  tile.fillRect(8, 8, 8, 1, edge);
}

/** The shady ground under the trees. */
function forest(tile: PixelBuffer, rng: Rng): void {
  const { base, dark, light } = MARKET.floor;
  tile.fillRect(0, 0, 16, 16, base);
  speckle(tile, rng, dark, 26);
  speckle(tile, rng, light, 14);
}

const PAINTERS: Readonly<Record<(typeof TILESETS.market.tiles)[number], Painter>> = {
  roof,
  plaster,
  'plaster-base': plasterBase,
  slats: (tile, rng) => slats(tile, rng, false),
  'slats-base': (tile, rng) => slats(tile, rng, true),
  'brick-wall': (tile, rng) => brickWall(tile, rng, false),
  'brick-wall-base': (tile, rng) => brickWall(tile, rng, true),
  facade: (tile, rng) => facade(tile, rng, false),
  'facade-base': (tile, rng) => facade(tile, rng, true),
  planks: planks(MARKET.planks),
  'pale-wood': planks(MARKET.paleWood),
  slate,
  brick,
  pavers,
  threshold,
  planter,
  grass: grass(4),
  'grass-2': grass(7),
  flowers,
  // Drawn over by art/terrain.ts.
  path: grass(2),
  woods: forest,
  wallpaper: (tile, rng) => wallpaper(tile, rng, false),
  'wallpaper-base': (tile, rng) => wallpaper(tile, rng, true),
  'kitchen-tiles': (tile) => kitchenTiles(tile, false),
  'kitchen-tiles-base': (tile) => kitchenTiles(tile, true),
  terracotta,
  checker,
};

/** All market tiles side by side, in the order listed in maps/tilesets.ts. */
export function paintMarketTileset(tileSize: number): PixelBuffer {
  const names = TILESETS.market.tiles;
  const sheet = new PixelBuffer(tileSize * names.length, tileSize);
  names.forEach((name, index) => {
    const tile = new PixelBuffer(16, 16);
    PAINTERS[name](tile, createRng(MARKET_TILESET_SEED + index));
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) sheet.set(index * tileSize + x, y, tile.get(x, y));
    }
  });
  return sheet;
}
