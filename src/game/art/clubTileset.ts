import { TILESETS } from '../maps/tilesets';
import { createRng, randomInt, type Rng } from '../utils/random';
import { PixelBuffer } from './pixelBuffer';

/**
 * The indoor tennis club tileset (chapter 1), painted in code. Light comes from the
 * upper left, like everywhere else. Each tile tiles seamlessly with itself; walls are
 * a dark cap (the top of the wall, seen from above) over a face (`*-wall`, `backdrop`,
 * `glass`) whose lower row (`*-base`) meets the floor.
 */

export const CLUB = {
  cap: { base: '#3d2f40', light: '#4d3c50', dark: '#2e2331' },
  curtain: { base: '#2f5c5d', light: '#3b6e6e', dark: '#264b4d', deep: '#1f3f41' },
  kick: { base: '#3c4b4f', light: '#566a6e' },
  court: { base: '#4b78b3', dark: '#4470a8', light: '#5784bf' },
  runoff: { base: '#4f8d6b', dark: '#47815f', light: '#5a9977' },
  divider: { mesh: '#2b3338', light: '#4a565c' },
  cream: { base: '#f0e3cd', dark: '#e3d2b6', shadow: '#cdb795', molding: '#d6bf9c' },
  wainscot: {
    base: '#c48f61',
    light: '#d6a271',
    dark: '#a87650',
    rail: '#b07a52',
    base2: '#8f5d3e',
  },
  glass: {
    base: '#a6d0e2',
    deep: '#8dbdd3',
    light: '#d4ecf5',
    frame: '#66737f',
    frameLight: '#8c99a4',
  },
  wood: { base: '#cf9e6c', alt: '#c89664', seam: '#a77850', light: '#dcae7e' },
  carpet: { base: '#b9607a', dark: '#a7536c', light: '#c8718a' },
  mat: { base: '#4a4147', dark: '#3c3439', light: '#5a5057' },
  metal: { base: '#b9c0c7', dark: '#8f979f', light: '#d9dee2' },
} as const;

type TileName = (typeof TILESETS.club.tiles)[number];

const PAINTERS: Readonly<Record<TileName, (tile: PixelBuffer, rng: Rng) => void>> = {
  'wall-top': (tile, rng) => {
    tile.fillRect(0, 0, 16, 16, CLUB.cap.base);
    speckle(tile, rng, CLUB.cap.light, 10);
    speckle(tile, rng, CLUB.cap.dark, 10);
  },
  backdrop: (tile) => {
    curtain(tile);
    // The shadow cast by the wall top onto the curtain.
    tile.fillRect(0, 0, 16, 1, CLUB.cap.dark);
    tile.fillRect(0, 1, 16, 1, CLUB.curtain.deep);
  },
  'backdrop-base': (tile) => {
    curtain(tile);
    // Kickboard where the curtain meets the floor.
    tile.fillRect(0, 12, 16, 1, CLUB.kick.light);
    tile.fillRect(0, 13, 16, 3, CLUB.kick.base);
  },
  court: (tile, rng) => surface(tile, rng, CLUB.court),
  runoff: (tile, rng) => surface(tile, rng, CLUB.runoff),
  divider: (tile, rng) => {
    // A netting curtain hanging between two courts, seen from above.
    surface(tile, rng, CLUB.runoff);
    tile.fillRect(9, 0, 3, 16, CLUB.runoff.dark); // its shadow on the floor
    tile.fillRect(6, 0, 4, 16, CLUB.divider.mesh);
    for (let y = 0; y < 16; y += 2) tile.set(7 + ((y / 2) % 2), y, CLUB.divider.light);
  },
  'lobby-wall': (tile, rng) => {
    tile.fillRect(0, 0, 16, 16, CLUB.cream.base);
    speckle(tile, rng, CLUB.cream.dark, 8);
    // Crown molding under the wall top.
    tile.fillRect(0, 0, 16, 1, CLUB.cream.shadow);
    tile.fillRect(0, 1, 16, 2, CLUB.cream.molding);
    tile.fillRect(0, 3, 16, 1, CLUB.cream.dark);
  },
  'lobby-wall-base': (tile, rng) => {
    tile.fillRect(0, 0, 16, 16, CLUB.cream.base);
    speckle(tile, rng, CLUB.cream.dark, 4);
    // Wainscoting: a chair rail, a raised panel and a baseboard.
    tile.fillRect(0, 2, 16, 1, CLUB.wainscot.light);
    tile.fillRect(0, 3, 16, 2, CLUB.wainscot.rail);
    tile.fillRect(0, 5, 16, 8, CLUB.wainscot.base);
    tile.fillRect(2, 6, 12, 1, CLUB.wainscot.dark);
    tile.fillRect(2, 7, 1, 5, CLUB.wainscot.dark);
    tile.fillRect(3, 11, 11, 1, CLUB.wainscot.light);
    tile.fillRect(13, 7, 1, 4, CLUB.wainscot.light);
    tile.fillRect(0, 13, 16, 3, CLUB.wainscot.base2);
  },
  glass: (tile) => {
    glass(tile, 0);
    tile.fillRect(0, 0, 16, 1, CLUB.cap.dark);
    tile.fillRect(0, 1, 16, 2, CLUB.glass.frame);
    tile.fillRect(0, 1, 16, 1, CLUB.glass.frameLight);
  },
  'glass-base': (tile) => {
    glass(tile, 16);
    tile.fillRect(0, 12, 16, 1, CLUB.glass.frameLight);
    tile.fillRect(0, 13, 16, 3, CLUB.glass.frame);
  },
  wood: (tile) => {
    // Four planks per tile, their end joints staggered.
    const joints = [5, 13, 1, 9];
    for (let plank = 0; plank < 4; plank++) {
      const y = plank * 4;
      tile.fillRect(0, y, 16, 4, plank % 2 === 0 ? CLUB.wood.base : CLUB.wood.alt);
      tile.fillRect(0, y, 16, 1, CLUB.wood.light);
      tile.fillRect(0, y + 3, 16, 1, CLUB.wood.seam);
      const joint = joints[plank] ?? 0;
      tile.fillRect(joint, y, 1, 3, CLUB.wood.seam);
    }
    for (const [x, y] of [
      [3, 1],
      [11, 6],
      [7, 9],
      [14, 13],
    ] as const) {
      tile.set(x, y, CLUB.wood.seam);
    }
  },
  carpet: (tile) => {
    tile.fillRect(0, 0, 16, 16, CLUB.carpet.base);
    // A small diamond pattern, repeating every 8 pixels.
    for (const [ox, oy] of [
      [0, 0],
      [8, 8],
      [8, 0],
      [0, 8],
    ] as const) {
      const color = (ox + oy) % 16 === 0 ? CLUB.carpet.light : CLUB.carpet.dark;
      tile.set(ox + 4, oy + 3, color);
      tile.set(ox + 3, oy + 4, color);
      tile.set(ox + 5, oy + 4, color);
      tile.set(ox + 4, oy + 5, color);
    }
  },
  mat: (tile, rng) => {
    tile.fillRect(0, 0, 16, 16, CLUB.mat.base);
    for (let y = 1; y < 16; y += 4) tile.fillRect(0, y, 16, 1, CLUB.mat.dark);
    speckle(tile, rng, CLUB.mat.light, 14);
  },
  threshold: (tile) => {
    tile.fillRect(0, 0, 16, 16, CLUB.metal.base);
    tile.fillRect(0, 0, 16, 1, CLUB.metal.light);
    tile.fillRect(0, 5, 16, 1, CLUB.metal.dark);
    tile.fillRect(0, 6, 16, 1, CLUB.metal.light);
    tile.fillRect(0, 10, 16, 1, CLUB.metal.dark);
    tile.fillRect(0, 11, 16, 1, CLUB.metal.light);
    tile.fillRect(0, 15, 16, 1, CLUB.metal.dark);
  },
};

export const CLUB_TILESET_SEED = 2024;

/** All club tiles side by side, in the order listed in maps/tilesets.ts. */
export function paintClubTileset(tileSize: number): PixelBuffer {
  const names = TILESETS.club.tiles;
  const sheet = new PixelBuffer(tileSize * names.length, tileSize);
  names.forEach((name, index) => {
    const tile = new PixelBuffer(16, 16);
    PAINTERS[name](tile, createRng(CLUB_TILESET_SEED + index));
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) sheet.set(index * tileSize + x, y, tile.get(x, y));
    }
  });
  return sheet;
}

function surface(
  tile: PixelBuffer,
  rng: Rng,
  colors: { readonly base: string; readonly dark: string; readonly light: string },
): void {
  tile.fillRect(0, 0, 16, 16, colors.base);
  speckle(tile, rng, colors.dark, 12);
  speckle(tile, rng, colors.light, 7);
}

/** Heavy backdrop curtain: soft vertical folds every 8 pixels. */
function curtain(tile: PixelBuffer): void {
  const folds = ['base', 'light', 'light', 'base', 'base', 'dark', 'deep', 'dark'] as const;
  for (let x = 0; x < 16; x++) {
    tile.fillRect(x, 0, 1, 16, CLUB.curtain[folds[x % 8] ?? 'base']);
  }
}

/** Window glass with a pane edge on the left and diagonal reflections across both rows. */
function glass(tile: PixelBuffer, row: number): void {
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      const band = (x + y + row) % 22;
      const color =
        band < 2
          ? CLUB.glass.light
          : band < 4
            ? CLUB.glass.base
            : y + row > 18
              ? CLUB.glass.deep
              : CLUB.glass.base;
      tile.set(x, y, color);
    }
  }
  tile.fillRect(0, 0, 1, 16, CLUB.glass.frame);
  tile.fillRect(1, 0, 1, 16, CLUB.glass.frameLight);
}

function speckle(tile: PixelBuffer, rng: Rng, color: string, count: number): void {
  for (let i = 0; i < count; i++) tile.set(randomInt(rng, 0, 16), randomInt(rng, 0, 16), color);
}
