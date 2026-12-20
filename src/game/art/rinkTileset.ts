import { TILESETS } from '../maps/tilesets';
import { createRng, randomInt, type Rng } from '../utils/random';
import { PixelBuffer } from './pixelBuffer';

/**
 * The indoor ice rink tileset (chapter 2), painted in code. Light comes from the upper
 * left, as everywhere else.
 *
 * The rink is ringed by boards: a blue rail on top of a white face with a yellow kick
 * plate. Like walls, boards running across the screen show their face (`boards`), and
 * boards running up and down show only their rail (`boards-w`, `boards-e`). The four
 * corners are rounded, and `boards-gate-w` / `-e` end the boards on either side of the
 * `gate` into the rink.
 */

export const RINK = {
  cap: { base: '#2f3046', light: '#3c3e57', dark: '#262739' },
  block: { base: '#b7cadb', light: '#c6d7e6', mortar: '#9db2c6', shadow: '#8aa2b8' },
  wainscot: { base: '#3b5989', light: '#56789f', rail: '#4c6d9e', dark: '#2a4067' },
  rubber: {
    base: '#444b5d',
    dark: '#3a4051',
    flecks: ['#5a637b', '#66799f', '#7f899d', '#4f7c88'],
  },
  wood: { base: '#c48d5b', alt: '#bb8452', seam: '#966741', light: '#d5a06c' },
  mat: { base: '#3c3442', dark: '#30293a', light: '#4b4252' },
  metal: { base: '#b9c0c7', dark: '#8f979f', light: '#d9dee2' },
  ice: {
    base: '#d4e7f2',
    light: '#e4f1f8',
    shine: '#f2f9fd',
    dark: '#c3dae8',
    scratch: '#bcd3e3',
  },
  rail: { base: '#3c6fb5', light: '#6b9bd8', dark: '#2a528d' },
  face: { base: '#eef3f7', shade: '#dce5ec', seam: '#cad6e0' },
  kick: { base: '#e7bd45', dark: '#c59a2d' },
  base: '#3a3f4e',
  outline: '#2a2f3e',
} as const;

type TileName = (typeof TILESETS.rink.tiles)[number];

/** What one pixel of a board tile shows. */
type BoardPart = 'rubber' | 'ice' | 'rail' | 'face';

/** The rows below the rail: face, then kick plate, then the shadow at its foot. */
const FACE_ROWS = 8;
const KICK_ROWS = 3;

const PAINTERS: Readonly<Record<TileName, (tile: PixelBuffer, rng: Rng) => void>> = {
  'wall-top': (tile, rng) => {
    tile.fillRect(0, 0, 16, 16, RINK.cap.base);
    speckle(tile, rng, RINK.cap.light, 10);
    speckle(tile, rng, RINK.cap.dark, 10);
  },
  wall: (tile) => {
    blocks(tile, 0);
    // The shadow cast by the wall top.
    tile.fillRect(0, 0, 16, 1, RINK.cap.dark);
    tile.fillRect(0, 1, 16, 1, RINK.block.shadow);
  },
  'wall-base': (tile) => {
    blocks(tile, 16);
    // Navy wainscoting with a rail, two panels and a baseboard.
    tile.fillRect(0, 6, 16, 1, RINK.wainscot.light);
    tile.fillRect(0, 7, 16, 1, RINK.wainscot.rail);
    tile.fillRect(0, 8, 16, 6, RINK.wainscot.base);
    for (const x of [0, 8]) {
      tile.fillRect(x + 1, 9, 6, 1, RINK.wainscot.dark);
      tile.fillRect(x + 1, 10, 1, 3, RINK.wainscot.dark);
      tile.fillRect(x + 2, 12, 5, 1, RINK.wainscot.light);
    }
    tile.fillRect(0, 14, 16, 2, RINK.wainscot.dark);
  },
  rubber: (tile, rng) => rubber(tile, rng),
  wood: (tile) => {
    // Four planks per tile, their end joints staggered.
    const joints = [6, 14, 2, 10];
    for (let plank = 0; plank < 4; plank++) {
      const y = plank * 4;
      tile.fillRect(0, y, 16, 4, plank % 2 === 0 ? RINK.wood.base : RINK.wood.alt);
      tile.fillRect(0, y, 16, 1, RINK.wood.light);
      tile.fillRect(0, y + 3, 16, 1, RINK.wood.seam);
      tile.fillRect(joints[plank] ?? 0, y, 1, 3, RINK.wood.seam);
    }
  },
  mat: (tile, rng) => {
    tile.fillRect(0, 0, 16, 16, RINK.mat.base);
    for (let y = 1; y < 16; y += 4) tile.fillRect(0, y, 16, 1, RINK.mat.dark);
    speckle(tile, rng, RINK.mat.light, 14);
  },
  threshold: (tile) => {
    tile.fillRect(0, 0, 16, 16, RINK.metal.base);
    for (const y of [0, 6, 11]) tile.fillRect(0, y, 16, 1, RINK.metal.light);
    for (const y of [5, 10, 15]) tile.fillRect(0, y, 16, 1, RINK.metal.dark);
  },
  'threshold-side': (tile) => {
    tile.fillRect(0, 0, 16, 16, RINK.metal.base);
    for (const x of [0, 6, 11]) tile.fillRect(x, 0, 1, 16, RINK.metal.light);
    for (const x of [5, 10, 15]) tile.fillRect(x, 0, 1, 16, RINK.metal.dark);
  },
  ice: (tile, rng) => ice(tile, rng, false),
  'ice-scuffed': (tile, rng) => ice(tile, rng, true),
  boards: (tile, rng) => boards(tile, rng, () => 'face'),
  'boards-w': (tile, rng) =>
    boards(tile, rng, (x) => (x >= 10 && x <= 13 ? 'rail' : x < 10 ? 'rubber' : 'ice')),
  'boards-e': (tile, rng) =>
    boards(tile, rng, (x) => (x >= 2 && x <= 5 ? 'rail' : x > 5 ? 'rubber' : 'ice')),
  // Corners: the rail curves around a center point; inside the curve is the rink.
  'boards-nw': (tile, rng) => boards(tile, rng, (x, y) => northCorner(x, y), { openAbove: true }),
  'boards-ne': (tile, rng) =>
    boards(tile, rng, (x, y) => northCorner(15 - x, y), { openAbove: true }),
  'boards-sw': (tile, rng) => boards(tile, rng, (x, y) => southCorner(x, y)),
  'boards-se': (tile, rng) => boards(tile, rng, (x, y) => southCorner(15 - x, y)),
  // The boards end in a post on either side of the gate.
  'boards-gate-w': (tile, rng) => {
    boards(tile, rng, () => 'face');
    post(tile, 12);
  },
  'boards-gate-e': (tile, rng) => {
    boards(tile, rng, () => 'face');
    post(tile, 0);
  },
  gate: (tile, rng) => {
    // A rubber mat leading onto the ice, with a metal sill where the ice begins.
    tile.fillRect(0, 0, 16, 16, RINK.mat.base);
    for (let y = 5; y < 16; y += 4) tile.fillRect(0, y, 16, 1, RINK.mat.dark);
    speckle(tile, rng, RINK.mat.light, 10);
    tile.fillRect(0, 0, 16, 1, RINK.metal.light);
    tile.fillRect(0, 1, 16, 1, RINK.metal.base);
    tile.fillRect(0, 2, 16, 1, RINK.metal.dark);
  },
};

/** NW corner: the rail comes down the left side and curves right along the top. */
function northCorner(x: number, y: number): BoardPart {
  const cx = 16;
  const cy = 6;
  const px = x + 0.5;
  const py = y + 0.5;
  if (py <= cy) {
    const distance = Math.hypot(px - cx, py - cy);
    if (distance >= 6) return 'rubber';
    if (distance >= 2) return 'rail';
    return 'face';
  }
  if (x >= 10 && x <= 13) return 'rail';
  return x < 10 ? 'rubber' : 'face';
}

/** SW corner: the rail comes down the left side and curves right along the bottom. */
function southCorner(x: number, y: number): BoardPart {
  const cx = 15.5;
  const cy = -2;
  const px = x + 0.5;
  const py = y + 0.5;
  const distance = Math.hypot(px - cx, py - cy);
  if (distance < 1.5) return 'ice';
  if (distance < 6) return 'rail';
  // Below the rail's curve, the face shows where it turns toward the lobby.
  return x >= 10 ? 'face' : 'rubber';
}

/**
 * Paints a board tile from a map of its parts. Rail pixels are shaded by their
 * neighbours (lit on the top and left edges); every column with rail above a face
 * shows that face beneath it: white panel, yellow kick plate, then its foot.
 */
function boards(
  tile: PixelBuffer,
  rng: Rng,
  part: (x: number, y: number) => BoardPart,
  options: { readonly openAbove?: boolean } = {},
): void {
  const parts: BoardPart[][] = [];
  for (let y = 0; y < 16; y++) {
    const row: BoardPart[] = [];
    for (let x = 0; x < 16; x++) row.push(part(x, y));
    parts.push(row);
  }
  const at = (x: number, y: number): BoardPart | null => parts[y]?.[x] ?? null;

  // The ground first: rubber outside the rink, ice inside.
  const ground = new PixelBuffer(16, 16);
  rubber(ground, rng);
  const surface = new PixelBuffer(16, 16);
  ice(surface, createRng(7), false);

  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      const here = at(x, y);
      if (here === 'rubber') tile.set(x, y, ground.get(x, y));
      else if (here === 'ice') tile.set(x, y, surface.get(x, y));
      else if (here === 'rail') {
        // Beyond the tile's edges the rail carries on, except above a north corner.
        const top = y > 0 ? at(x, y - 1) !== 'rail' : options.openAbove === true;
        const left = x > 0 && at(x - 1, y) !== 'rail';
        const bottom = y < 15 && at(x, y + 1) !== 'rail';
        const right = x < 15 && at(x + 1, y) !== 'rail';
        const color =
          top || left ? RINK.rail.light : bottom || right ? RINK.rail.dark : RINK.rail.base;
        tile.set(x, y, color);
      }
    }
  }

  // Faces: measured down from the bottom of the rail in each column.
  for (let x = 0; x < 16; x++) {
    let railBottom = -1;
    for (let y = 0; y < 16; y++) if (at(x, y) === 'rail') railBottom = y;
    // Straight boards have no rail in the map: their rail is the top four rows.
    const straight = parts.every((row) => row.every((p) => p === 'face'));
    if (straight) railBottom = 3;
    for (let y = railBottom + 1; y < 16; y++) {
      if (at(x, y) !== 'face') continue;
      const depth = y - railBottom - 1;
      if (depth > FACE_ROWS + KICK_ROWS) {
        // Past the foot of a curving board: the floor outside the rink.
        tile.set(x, y, ground.get(x, y));
        continue;
      }
      const color =
        depth === 0
          ? RINK.face.shade
          : depth < FACE_ROWS
            ? x % 16 === 0
              ? RINK.face.seam
              : RINK.face.base
            : depth < FACE_ROWS + KICK_ROWS - 1
              ? RINK.kick.base
              : depth < FACE_ROWS + KICK_ROWS
                ? RINK.kick.dark
                : RINK.base;
      tile.set(x, y, color);
    }
  }
  if (parts.every((row) => row.every((p) => p === 'face'))) {
    // Straight boards: the rail along the top.
    tile.fillRect(0, 0, 16, 1, RINK.rail.light);
    tile.fillRect(0, 1, 16, 2, RINK.rail.base);
    tile.fillRect(0, 3, 16, 1, RINK.rail.dark);
  }
}

/** An end post where the boards stop at the gate, 4 px wide at column `x`. */
function post(tile: PixelBuffer, x: number): void {
  tile.fillRect(x, 0, 4, 15, RINK.rail.base);
  tile.fillRect(x, 0, 1, 15, RINK.rail.light);
  tile.fillRect(x + 3, 0, 1, 15, RINK.rail.dark);
  tile.fillRect(x, 0, 4, 1, RINK.rail.light);
  tile.fillRect(x, 15, 4, 1, RINK.base);
}

/** Pale painted blocks, 8 × 5 with staggered joints; `row` offsets the courses. */
function blocks(tile: PixelBuffer, row: number): void {
  tile.fillRect(0, 0, 16, 16, RINK.block.base);
  for (let y = 0; y < 16; y++) {
    const course = Math.floor((y + row) / 5);
    const inCourse = (y + row) % 5;
    if (inCourse === 4) {
      tile.fillRect(0, y, 16, 1, RINK.block.mortar);
      continue;
    }
    if (inCourse === 0) tile.fillRect(0, y, 16, 1, RINK.block.light);
    const joint = course % 2 === 0 ? 3 : 7;
    for (let x = joint; x < 16; x += 8) tile.set(x, y, RINK.block.mortar);
  }
}

function rubber(tile: PixelBuffer, rng: Rng): void {
  tile.fillRect(0, 0, 16, 16, RINK.rubber.base);
  speckle(tile, rng, RINK.rubber.dark, 12);
  for (const color of RINK.rubber.flecks) speckle(tile, rng, color, 2);
}

/** Smooth ice with a soft sheen; scuffed ice adds a few skate marks. */
function ice(tile: PixelBuffer, rng: Rng, scuffed: boolean): void {
  tile.fillRect(0, 0, 16, 16, RINK.ice.base);
  // Faint diagonal sheen, continuous from tile to tile.
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      const band = (x + y) % 16;
      if (band === 3 || band === 4) tile.set(x, y, RINK.ice.light);
    }
  }
  speckle(tile, rng, RINK.ice.dark, 5);
  speckle(tile, rng, RINK.ice.shine, 2);
  if (!scuffed) return;
  // Shallow arcs left by blades.
  for (let i = 0; i < 2; i++) {
    const startX = randomInt(rng, 0, 9);
    const startY = randomInt(rng, 2, 14);
    const length = randomInt(rng, 5, 9);
    const slope = rng() < 0.5 ? -1 : 1;
    for (let step = 0; step < length; step++) {
      const x = startX + step;
      const y = startY + Math.round((slope * step * step) / 14);
      tile.set(x, y, RINK.ice.scratch);
      if (step % 3 === 0) tile.set(x, y - 1, RINK.ice.shine);
    }
  }
}

export const RINK_TILESET_SEED = 2025;

/** All rink tiles side by side, in the order listed in maps/tilesets.ts. */
export function paintRinkTileset(tileSize: number): PixelBuffer {
  const names = TILESETS.rink.tiles;
  const sheet = new PixelBuffer(tileSize * names.length, tileSize);
  names.forEach((name, index) => {
    const tile = new PixelBuffer(16, 16);
    PAINTERS[name](tile, createRng(RINK_TILESET_SEED + index));
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) sheet.set(index * tileSize + x, y, tile.get(x, y));
    }
  });
  return sheet;
}

function speckle(tile: PixelBuffer, rng: Rng, color: string, count: number): void {
  for (let i = 0; i < count; i++) tile.set(randomInt(rng, 0, 16), randomInt(rng, 0, 16), color);
}
