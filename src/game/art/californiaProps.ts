import { PixelBuffer } from './pixelBuffer';
import { FONT_HEIGHT, drawTextCentered } from './pixelFont';

/**
 * UC San Diego and the coast at La Jolla (chapter 7), painted in code: buildings
 * inspired by Geisel Library and the campus around Library Walk, the trolley, cafes in
 * white stucco under clay tiles, eucalyptus, palms and jacarandas, and the things of
 * the beach. Original pixel art, not copies of the university's graphics (no logos);
 * the buildings are interpretations. Light comes from the upper left, as everywhere.
 */

const OUTLINE = '#23181f';
const NAVY = { light: '#34548a', base: '#1f3a63', dark: '#152a4a' };
const GOLD = { light: '#ffdc66', base: '#f2c230', dark: '#c69a1e' };
const CONCRETE = { light: '#f0eadf', base: '#dcd4c3', dark: '#bfb6a3', deep: '#998f7b' };
const GLASS = { dark: '#2d4357', base: '#4c6b82', light: '#88abc1', shine: '#d4ebf3' };
const STUCCO = { light: '#fdf8ee', base: '#f1e8d8', dark: '#dccfb9' };
const TAN = { light: '#f2d9b4', base: '#e3c196', dark: '#c6a074' };
const CLAY = { light: '#de8a5f', base: '#c4653f', dark: '#99472d' };
const WOOD = { light: '#c09264', base: '#9a6f45', dark: '#714f31' };
const IRON = { base: '#2f2b33', light: '#4c4752' };
const STEEL = { light: '#c9ced4', base: '#9aa1aa', dark: '#6b727c' };
const TEAL = { light: '#5cc0bb', base: '#2f9e9a', dark: '#217571' };
const CORAL = { light: '#f48f7f', base: '#e8705f', dark: '#c24f42' };
const SUN = { light: '#f9d06a', base: '#f0b93a', dark: '#c98f22' };

/** How wide each lettered prop's lines may be (pixels). Tests keep the art in step. */
export const STUDENT_CENTER_WIDTH = 96;
export const CAMPUS_BUILDING_WIDTH = 64;
export const CAFE_SIGN_WIDTH = 52;
export const SHELTER_SIGN_WIDTH = 36;
export const CAMPUS_SIGN_WIDTH = 40;
export const COAST_SIGN_WIDTH = 42;

/** Lines of lettering centered on a panel, top to bottom. */
function letterLines(
  art: PixelBuffer,
  lines: readonly string[],
  centerX: number,
  top: number,
  height: number,
  color: string,
): void {
  const total = lines.length * FONT_HEIGHT + (lines.length - 1) * 2;
  const start = top + Math.round((height - total) / 2);
  lines.forEach((line, i) =>
    drawTextCentered(art, line, centerX, start + i * (FONT_HEIGHT + 2), color),
  );
}

/** A thick line from (x0, y0) to (x1, y1), `size` pixels square at every step. */
function line(
  art: PixelBuffer,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  size: number,
  color: string,
): void {
  const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    art.fillRect(Math.round(x0 + (x1 - x0) * t), Math.round(y0 + (y1 - y0) * t), size, size, color);
  }
}

/**
 * A band of glass: darker under the floor above, lighter toward the top with diagonal
 * glints of sky, and thin mullions every `mullion` pixels.
 */
function glassBand(
  art: PixelBuffer,
  x: number,
  y: number,
  width: number,
  height: number,
  mullion = 6,
  shaded = true,
): void {
  for (let py = y; py < y + height; py++) {
    for (let px = x; px < x + width; px++) {
      const row = py - y;
      const glint = (px + row * 2) % 37;
      let color: string =
        shaded && row < 2
          ? GLASS.dark
          : row < height * 0.45
            ? GLASS.light
            : row > height * 0.8
              ? GLASS.dark
              : GLASS.base;
      if (glint === 4 && row < height * 0.6 && !(shaded && row < 2)) color = GLASS.shine;
      if ((px - x) % mullion === mullion - 1) color = GLASS.dark;
      art.set(px, py, color);
    }
  }
}

/** Paints semi-transparent shade on the empty pixels of a rectangle (after outlining). */
function groundShade(art: PixelBuffer, x: number, y: number, width: number, height: number): void {
  for (let py = y; py < y + height; py++) {
    for (let px = x; px < x + width; px++) if (!art.isOpaque(px, py)) art.set(px, py, '#2a24384a');
  }
}

// ── Buildings ───────────────────────────────────────────────────────────────

/**
 * A concrete strut, slanting from (x0, y0) to (x1, y1), lit on its left, shaded on its
 * right: one of the great columns that hold up Geisel Library's tower.
 */
function strut(art: PixelBuffer, x0: number, y0: number, x1: number, y1: number): void {
  const top = Math.min(y0, y1);
  const bottom = Math.max(y0, y1);
  for (let y = top; y <= bottom; y++) {
    const t = (y - y0) / (y1 - y0 || 1);
    const x = Math.round(x0 + (x1 - x0) * t);
    art.fillRect(x - 2, y, 5, 1, CONCRETE.base);
    art.set(x - 2, y, CONCRETE.light);
    art.set(x - 1, y, CONCRETE.light);
    art.set(x + 2, y, CONCRETE.dark);
  }
}

/**
 * A library after Geisel Library at UC San Diego: a tower of five glass floors, each
 * wider than the one below, held up by great slanting concrete columns, like hands
 * holding up a stack of books, over a low, glassy base. 12 tiles wide (its top floors
 * reach out over the tiles either side).
 */
export function paintGeiselLibrary(): PixelBuffer {
  const width = 224;
  const height = 152;
  const art = new PixelBuffer(width, height);
  const cx = width / 2;
  const ground = height - 1;
  const base = 112;
  // The roof: a parapet over the top floor, and a low penthouse.
  art.fillRect(cx - 34, 20, 68, 8, CONCRETE.base);
  art.fillRect(cx - 34, 20, 68, 2, CONCRETE.light);
  art.fillRect(cx - 104, 27, 208, 5, CONCRETE.base);
  art.fillRect(cx - 104, 27, 208, 1, CONCRETE.light);
  art.fillRect(cx - 104, 31, 208, 1, CONCRETE.dark);
  // Five floors, the widest on top: a band of glass over a concrete slab.
  for (let floor = 0; floor < 5; floor++) {
    const floorWidth = 124 + floor * 24;
    const left = cx - floorWidth / 2;
    const bottom = base - floor * 16;
    const top = bottom - 16;
    glassBand(art, left + 2, top, floorWidth - 4, 12, 7, floor < 4);
    art.fillRect(left, top + 12, floorWidth, 4, CONCRETE.base);
    art.fillRect(left, top + 12, floorWidth, 1, CONCRETE.light);
    art.fillRect(left, top + 15, floorWidth, 1, CONCRETE.dark);
    // The glass is set back a little at each end, behind the slab's edge.
    art.fillRect(left, top, 2, 12, CONCRETE.dark);
    art.fillRect(left + floorWidth - 2, top, 2, 12, CONCRETE.dark);
  }
  // The base: two low floors of dark glass behind concrete piers, the doors in the middle.
  art.fillRect(cx - 46, base, 92, ground - base + 1, CONCRETE.base);
  glassBand(art, cx - 42, base + 6, 84, 26, 8);
  for (const x of [cx - 46, cx - 26, cx + 22, cx + 42]) {
    art.fillRect(x, base, 4, 34, CONCRETE.base);
    art.fillRect(x, base, 1, 34, CONCRETE.light);
  }
  art.fillRect(cx - 10, base + 14, 20, 24, '#3b4a57');
  art.fillRect(cx - 9, base + 15, 8, 22, GLASS.base);
  art.fillRect(cx + 1, base + 15, 8, 22, GLASS.base);
  art.fillRect(cx - 9, base + 15, 8, 4, GLASS.light);
  art.fillRect(cx + 1, base + 15, 8, 4, GLASS.light);
  art.fillRect(cx - 48, ground - 3, 96, 4, CONCRETE.dark);
  art.fillRect(cx - 48, ground - 3, 96, 1, CONCRETE.light);
  // The columns: two splay out from the ground to the top floor's ends, two lean out
  // from the base, and two rise straight up the middle.
  strut(art, 32, ground, 8, 32);
  strut(art, width - 33, ground, width - 9, 32);
  strut(art, cx - 40, base, cx - 76, 32);
  strut(art, cx + 39, base, cx + 75, 32);
  strut(art, cx - 14, base, cx - 14, 32);
  strut(art, cx + 13, base, cx + 13, 32);
  art.outline(OUTLINE);
  // Shade on the ground beneath the tower.
  groundShade(art, 34, ground - 12, width - 68, 13);
  return art;
}

/**
 * A student center: two wings of warm stucco with bands of windows either side of a
 * tall glass atrium under a pyramid skylight, banners in navy and gold, the name over
 * the entrance canopy. 12 tiles wide.
 */
export function paintStudentCenter(lines: readonly string[]): PixelBuffer {
  const width = 192;
  const height = 108;
  const art = new PixelBuffer(width, height);
  const ground = height - 1;
  // The wings.
  for (const left of [2, 122]) {
    art.fillRect(left, 34, 68, ground - 34 + 1, TAN.base);
    art.fillRect(left, 34, 68, 3, TAN.light);
    art.fillRect(left, 37, 68, 1, TAN.dark);
    art.fillRect(left, 60, 68, 3, TEAL.base);
    art.fillRect(left, 60, 68, 1, TEAL.light);
    glassBand(art, left + 4, 42, 60, 14, 10);
    glassBand(art, left + 4, 68, 60, 22, 10);
    art.fillRect(left, ground - 4, 68, 5, TAN.dark);
  }
  // Banners on the wings.
  for (const x of [12, 54, 128, 170]) {
    art.fillRect(x - 1, 39, 1, 22, IRON.base);
    art.fillRect(x, 40, 6, 18, x % 2 === 0 ? NAVY.base : GOLD.base);
    art.fillRect(x, 40, 1, 18, x % 2 === 0 ? NAVY.light : GOLD.light);
    art.fillRect(x, 52, 6, 2, x % 2 === 0 ? GOLD.base : NAVY.base);
  }
  // The atrium, rising above the wings, with its pyramid skylight.
  for (let y = 4; y < 26; y++) {
    const half = Math.round(((y - 4) / 22) * 32);
    for (let x = 96 - half; x < 96 + half; x++) {
      const lit = x < 96;
      const strip = (x - 96 + 64) % 8 === 0 || (y - 4) % 6 === 0;
      art.set(x, y, strip ? STEEL.dark : lit ? GLASS.light : GLASS.base);
    }
  }
  art.fillRect(62, 26, 68, 3, STEEL.base);
  art.fillRect(62, 26, 68, 1, STEEL.light);
  glassBand(art, 64, 29, 64, 44, 8, false);
  for (const x of [63, 128]) art.fillRect(x, 26, 2, ground - 26, STEEL.dark);
  // The name, on a band over the canopy.
  art.fillRect(40, 73, 112, 11, STUCCO.light);
  art.fillRect(40, 83, 112, 1, STUCCO.dark);
  letterLines(art, lines, 96, 73, 11, NAVY.base);
  // The canopy over the doors, and the doors.
  art.fillRect(70, 84, 52, 4, NAVY.base);
  art.fillRect(70, 84, 52, 1, NAVY.light);
  art.fillRect(72, 88, 48, ground - 88 - 3, '#3b4a57');
  for (const x of [74, 86, 98, 110]) {
    art.fillRect(x, 89, 9, ground - 89 - 4, GLASS.base);
    art.fillRect(x, 89, 9, 4, GLASS.light);
  }
  art.fillRect(64, ground - 3, 64, 4, CONCRETE.dark);
  art.fillRect(64, ground - 3, 64, 1, CONCRETE.light);
  art.outline(OUTLINE);
  return art;
}

/**
 * A lecture hall in concrete and glass: three floors of windows behind deep sunshades,
 * rooftop plant, a glass ground floor with the name over its entrance. 9 tiles wide.
 */
export function paintCampusBuilding(lines: readonly string[]): PixelBuffer {
  const width = 144;
  const height = 94;
  const art = new PixelBuffer(width, height);
  const ground = height - 1;
  // Rooftop boxes.
  art.fillRect(20, 4, 24, 8, CONCRETE.dark);
  art.fillRect(20, 4, 24, 1, CONCRETE.light);
  art.fillRect(98, 6, 18, 6, CONCRETE.dark);
  art.fillRect(98, 6, 18, 1, CONCRETE.light);
  // The block.
  art.fillRect(2, 12, 140, ground - 12 + 1, CONCRETE.base);
  art.fillRect(2, 12, 140, 3, CONCRETE.light);
  for (let floor = 0; floor < 3; floor++) {
    const top = 20 + floor * 16;
    glassBand(art, 6, top, 132, 11, 12);
    art.fillRect(4, top + 11, 136, 3, CONCRETE.light);
    art.fillRect(4, top + 14, 136, 1, CONCRETE.dark);
  }
  // Vertical sunshades in front of the windows.
  for (let x = 6; x < 138; x += 12) {
    art.fillRect(x, 18, 3, 52, CONCRETE.base);
    art.fillRect(x, 18, 1, 52, CONCRETE.light);
    art.fillRect(x + 2, 18, 1, 52, CONCRETE.dark);
  }
  // The ground floor: glass, the name over the doors.
  glassBand(art, 6, 72, 132, ground - 72 - 3, 9);
  art.fillRect(36, 68, 72, 9, CONCRETE.light);
  art.fillRect(36, 76, 72, 1, CONCRETE.deep);
  letterLines(art, lines, 72, 68, 9, NAVY.dark);
  art.fillRect(62, 77, 20, ground - 77 - 3, '#3b4a57');
  art.fillRect(63, 78, 8, ground - 78 - 4, GLASS.base);
  art.fillRect(73, 78, 8, ground - 78 - 4, GLASS.base);
  art.fillRect(2, ground - 3, 140, 4, CONCRETE.dark);
  art.outline(OUTLINE);
  return art;
}

/**
 * A red trolley car, side on, at the stop: windows all along, doors, its bogies on the
 * rails, and a pantograph up to the overhead wire. 8 tiles long.
 */
export function paintTrolley(): PixelBuffer {
  const width = 128;
  const height = 52;
  const art = new PixelBuffer(width, height);
  const ground = height - 1;
  const red = { light: '#e14a4d', base: '#c52b31', dark: '#921d23' };
  // The overhead wire and the pantograph reaching up to it.
  art.fillRect(0, 2, width, 1, IRON.base);
  line(art, 50, 14, 58, 4, 1, IRON.base);
  line(art, 66, 14, 58, 4, 1, IRON.base);
  art.fillRect(52, 3, 12, 1, IRON.light);
  art.fillRect(48, 13, 20, 2, IRON.base);
  // The body: rounded at both ends.
  for (let y = 15; y < ground - 7; y++) {
    const inset = y < 19 ? 19 - y : 0;
    art.fillRect(3 + inset, y, width - 6 - inset * 2, 1, red.base);
  }
  art.fillRect(4, 15, width - 8, 2, red.light);
  art.fillRect(3, ground - 12, width - 6, 4, '#7d8189');
  art.fillRect(3, ground - 12, width - 6, 1, STEEL.light);
  // Windows, and the doors with their own windows.
  glassBand(art, 8, 21, width - 16, 10, 9, false);
  for (const x of [28, 92]) {
    art.fillRect(x, 20, 12, ground - 12 - 20, red.dark);
    art.fillRect(x + 1, 22, 4, 12, GLASS.base);
    art.fillRect(x + 7, 22, 4, 12, GLASS.base);
    art.fillRect(x + 5, 20, 2, ground - 12 - 20, red.dark);
  }
  art.fillRect(3, 32, width - 6, 1, red.dark);
  // Headlights at either end.
  art.fillRect(4, 34, 2, 2, '#fff2c2');
  art.fillRect(width - 6, 34, 2, 2, '#fff2c2');
  // Bogies and wheels.
  for (const x of [14, width - 34]) {
    art.fillRect(x, ground - 8, 20, 5, IRON.base);
    for (const wx of [x + 4, x + 15]) art.fillEllipse(wx, ground - 3, 3, 3, '#3d3a41');
  }
  art.outline(OUTLINE);
  return art;
}

/** A trolley stop's shelter: a navy roof on steel posts, a bench and the stop's name. */
export function paintTrolleyShelter(lines: readonly string[]): PixelBuffer {
  const width = 48;
  const height = 46;
  const art = new PixelBuffer(width, height);
  const ground = height - 1;
  for (const x of [4, 42]) {
    art.fillRect(x, 10, 2, ground - 10 + 1, STEEL.dark);
    art.fillRect(x, 10, 1, ground - 10 + 1, STEEL.light);
  }
  // A glass back panel.
  art.fillRect(6, 16, 36, 20, GLASS.light);
  art.fillRect(6, 16, 36, 1, STEEL.base);
  for (let x = 8; x < 42; x += 9) art.set(x, 20, GLASS.shine);
  // The roof, sloping down to the front, with the name on its edge.
  art.fillRect(0, 2, width, 6, NAVY.base);
  art.fillRect(0, 2, width, 1, NAVY.light);
  art.fillRect(2, 8, width - 4, 7, STUCCO.light);
  letterLines(art, lines, width / 2, 8, 7, NAVY.dark);
  // The bench.
  art.fillRect(10, 34, 28, 3, WOOD.base);
  art.fillRect(10, 34, 28, 1, WOOD.light);
  art.fillRect(12, 37, 2, ground - 37, STEEL.dark);
  art.fillRect(34, 37, 2, ground - 37, STEEL.dark);
  art.outline(OUTLINE);
  return art;
}

/** Awning colors for the cafes. */
export const CAFE_AWNINGS = {
  coral: CORAL,
  teal: TEAL,
  yellow: SUN,
} as const;
export type CafeAwning = keyof typeof CAFE_AWNINGS;

/**
 * A cafe in the Spanish style of the coast: white stucco under a roof of clay barrel
 * tiles, a wooden sign, a striped awning over an arched window and a glass door, a pot
 * of flowers by the step. 5 tiles wide.
 */
export function paintCafe(awning: CafeAwning, lines: readonly string[]): PixelBuffer {
  const width = 80;
  const height = 76;
  const art = new PixelBuffer(width, height);
  const ground = height - 1;
  const color = CAFE_AWNINGS[awning];
  // The clay tile roof: rows of rounded tiles, light on their left halves.
  for (let y = 0; y < 13; y++) {
    const row = Math.floor(y / 4);
    for (let x = 1; x < width - 1; x++) {
      const column = (x + row * 2) % 5;
      art.set(x, y, column === 4 ? CLAY.dark : column < 2 ? CLAY.light : CLAY.base);
    }
  }
  for (let x = 1; x < width - 1; x += 5) art.set(x + 4, 12, null);
  // The wall.
  art.fillRect(2, 13, width - 4, ground - 13 + 1, STUCCO.base);
  art.fillRect(2, 13, width - 4, 2, STUCCO.dark);
  art.fillRect(2, 15, 2, ground - 15, STUCCO.light);
  // The sign.
  art.fillRect(12, 17, 56, 11, WOOD.dark);
  art.fillRect(13, 18, 54, 9, WOOD.base);
  letterLines(art, lines, width / 2, 18, 9, STUCCO.light);
  // The awning: stripes, with a scalloped edge.
  for (let y = 31; y < 40; y++) {
    const slope = Math.floor((y - 31) / 3);
    for (let x = 4 - slope; x < width - 4 + slope; x++) {
      const stripe = Math.floor((x + 40) / 5) % 2 === 0;
      art.set(x, y, stripe ? color.base : STUCCO.light);
    }
  }
  for (let x = 2; x < width - 2; x += 5) art.fillRect(x + 2, 40, 3, 1, color.dark);
  art.fillRect(4, 31, width - 8, 1, color.light);
  // An arched window, and a door with a glass panel.
  for (let y = 44; y < 66; y++) {
    for (let x = 8; x < 36; x++) {
      const dx = x + 0.5 - 22;
      const dy = y + 0.5 - 58;
      if (y < 58 && dx * dx + dy * dy > 14 * 14) continue;
      const glint = (x + (y - 44)) % 13;
      art.set(x, y, glint < 2 ? GLASS.shine : y < 52 ? GLASS.light : GLASS.base);
    }
  }
  art.fillRect(21, 44, 1, 22, WOOD.dark);
  art.fillRect(8, 56, 28, 1, WOOD.dark);
  art.fillRect(7, 66, 30, 2, STUCCO.dark);
  art.fillRect(46, 44, 18, ground - 44 - 2, WOOD.dark);
  art.fillRect(48, 46, 14, 14, GLASS.base);
  art.fillRect(48, 46, 14, 4, GLASS.light);
  art.fillRect(59, 64, 2, 2, GOLD.base);
  // A small window beyond the door.
  art.fillRect(67, 46, 8, 12, GLASS.light);
  art.fillRect(66, 58, 10, 2, STUCCO.dark);
  // Tile skirting, the step, and a pot of flowers.
  art.fillRect(2, ground - 4, width - 4, 5, CLAY.base);
  art.fillRect(2, ground - 4, width - 4, 1, CLAY.light);
  art.fillRect(44, ground - 2, 22, 3, CONCRETE.base);
  art.fillRect(38, ground - 8, 6, 8, CLAY.dark);
  art.fillRect(38, ground - 8, 2, 8, CLAY.light);
  art.fillEllipse(41, ground - 11, 4, 3, '#5f8f3c');
  for (const [x, y] of [
    [39, ground - 13],
    [42, ground - 12],
    [40, ground - 10],
  ] as const) {
    art.set(x, y, '#ea63a1');
  }
  art.outline(OUTLINE);
  return art;
}

/** A cafe table under a striped umbrella, with two chairs. 2 tiles. */
export function paintPatioTable(): PixelBuffer {
  const art = new PixelBuffer(32, 40);
  const ground = 39;
  // The umbrella: a shallow dome in cream and teal panels.
  art.fillEllipse(16, 8, 15, 6, (x) =>
    Math.floor((x + 1) / 5) % 2 === 0 ? TEAL.base : STUCCO.light,
  );
  art.fillRect(1, 12, 30, 2, TEAL.dark);
  art.fillRect(15, 2, 2, 2, TEAL.dark);
  art.fillRect(15, 14, 2, 14, STEEL.base);
  // The table and chairs.
  art.fillEllipse(16, 28, 8, 2.5, STUCCO.light);
  art.fillRect(15, 30, 2, ground - 30, STEEL.dark);
  art.fillRect(12, ground - 1, 8, 2, STEEL.dark);
  for (const x of [2, 25]) {
    art.fillRect(x, 22, 5, 2, WOOD.base);
    art.fillRect(x + (x < 16 ? 0 : 4), 22, 1, 8, WOOD.dark);
    art.fillRect(x, 29, 5, 2, WOOD.light);
    art.fillRect(x, 31, 1, ground - 31, WOOD.dark);
    art.fillRect(x + 4, 31, 1, ground - 31, WOOD.dark);
  }
  art.outline(OUTLINE);
  return art;
}

/**
 * A student club's table on the walk: a navy cloth with a gold stripe, a folding poster
 * board, and a stack of flyers. 2 tiles.
 */
export function paintClubTable(): PixelBuffer {
  const art = new PixelBuffer(34, 34);
  const ground = 33;
  // The poster board.
  art.fillRect(5, 2, 24, 16, STUCCO.light);
  art.fillRect(5, 2, 7, 16, STUCCO.base);
  art.fillRect(22, 2, 7, 16, STUCCO.base);
  art.fillRect(14, 4, 7, 5, CORAL.base);
  art.fillRect(6, 6, 5, 3, TEAL.base);
  art.fillRect(23, 5, 5, 4, GOLD.base);
  art.fillRect(14, 11, 7, 1, NAVY.base);
  art.fillRect(14, 13, 5, 1, NAVY.base);
  art.fillRect(7, 11, 3, 4, '#9b7fd0');
  // The table, its cloth, and flyers.
  art.fillRect(1, 18, 32, 2, STUCCO.dark);
  art.fillRect(1, 20, 32, ground - 20 + 1, NAVY.base);
  art.fillRect(1, 20, 32, 1, NAVY.light);
  art.fillRect(1, 25, 32, 2, GOLD.base);
  art.fillRect(25, 16, 6, 2, '#fffdf5');
  art.fillRect(26, 15, 5, 1, '#fffdf5');
  art.outline(OUTLINE);
  return art;
}

// ── Trees ───────────────────────────────────────────────────────────────────

interface Foliage {
  readonly highlight: string;
  readonly light: string;
  readonly base: string;
  readonly dark: string;
  readonly deep: string;
}

/** Gray-green eucalyptus, lavender jacaranda in bloom. */
const EUCALYPTUS_LEAVES: Foliage = {
  highlight: '#bdd2b2',
  light: '#93b296',
  base: '#6f9078',
  dark: '#51705e',
  deep: '#3b5547',
};
const JACARANDA_BLOOM: Foliage = {
  highlight: '#ddc8f4',
  light: '#b79de6',
  base: '#9479d1',
  dark: '#7058ae',
  deep: '#503e86',
};

/** Round clumps of leaves, lit from the upper left, lumpy at the edge. */
function clumps(
  art: PixelBuffer,
  list: readonly (readonly [number, number, number])[],
  foliage: Foliage,
): void {
  for (const [cx, cy, r] of list) {
    art.fillEllipse(cx, cy, r, r * 0.8, (x, y) => {
      const nx = (x + 0.5 - cx) / r;
      const ny = (y + 0.5 - cy) / (r * 0.8);
      const edge = Math.hypot(nx, ny);
      if (edge > 0.86 && (x * 7 + y * 3) % 5 === 0) return null;
      const lit = -(nx * 0.6 + ny * 0.8);
      if (lit > 0.55) return foliage.highlight;
      if (lit > 0.2) return foliage.light;
      if (lit > -0.25) return foliage.base;
      if (lit > -0.6) return foliage.dark;
      return foliage.deep;
    });
  }
}

/**
 * A tall eucalyptus: a pale, peeling trunk with patches of tan and gray, slender
 * branches, and loose crowns of drooping gray-green leaves.
 */
export function paintEucalyptus(): PixelBuffer {
  const art = new PixelBuffer(46, 80);
  const ground = 79;
  const bark = ['#e6ddcc', '#d3c7b1', '#b9aa91', '#9e8e75'];
  // The trunk leans a little, mottled where the bark has peeled.
  for (let y = 26; y <= ground; y++) {
    const x = Math.round(22 + (ground - y) * 0.04);
    const w = y > ground - 4 ? 7 : 5;
    for (let i = 0; i < w; i++) {
      const patch = ((Math.floor(y / 5) * 3 + i) * 7) % 11;
      art.set(x - Math.floor(w / 2) + i, y, i === 0 ? bark[0]! : bark[1 + (patch % 3)]!);
    }
  }
  line(art, 24, 40, 12, 24, 2, bark[2]!);
  line(art, 23, 34, 35, 18, 2, bark[1]!);
  line(art, 24, 30, 22, 10, 2, bark[1]!);
  clumps(
    art,
    [
      [12, 22, 9],
      [34, 16, 10],
      [22, 9, 9],
      [38, 30, 6],
      [8, 33, 6],
    ],
    EUCALYPTUS_LEAVES,
  );
  // Leaves hanging down from the crowns.
  for (const [x, y, length] of [
    [6, 28, 5],
    [10, 30, 4],
    [17, 28, 6],
    [28, 23, 5],
    [33, 25, 4],
    [40, 34, 5],
    [36, 34, 3],
    [5, 38, 3],
  ] as const) {
    art.fillRect(x, y, 1, length, EUCALYPTUS_LEAVES.dark);
  }
  art.outline(OUTLINE);
  return art;
}

/**
 * A tall Mexican fan palm: a thin, ringed trunk, a skirt of dry old fronds, and a crown
 * of green fans, spiky at the edge, folded along their ribs.
 */
export function paintFanPalm(): PixelBuffer {
  const art = new PixelBuffer(36, 96);
  const ground = 95;
  // The trunk, curving slightly, ringed every few pixels.
  for (let y = 20; y <= ground; y++) {
    const x = Math.round(18 + Math.sin((ground - y) / 40) * 2);
    const w = y > ground - 3 ? 5 : 3;
    const ring = y % 4 === 0;
    for (let i = 0; i < w; i++) {
      art.set(x - Math.floor(w / 2) + i, y, ring ? '#6e5944' : i === 0 ? '#a58a6c' : '#8b7258');
    }
  }
  // The skirt of dry fronds hanging below the crown.
  for (let y = 14; y < 30; y++) {
    const half = 6 - Math.floor((y - 14) / 3);
    for (let x = 18 - half; x <= 18 + half; x++) {
      art.set(x, y, (x * 3 + y) % 4 === 0 ? '#93774f' : (x + y) % 3 === 0 ? '#b0905f' : '#c6a774');
    }
  }
  // The crown: fans all round, spiky at the tips, folded (darker lines) along their ribs.
  const cx = 18;
  const cy = 12;
  art.fillEllipse(cx, cy, 17, 12, (x, y) => {
    const dx = (x + 0.5 - cx) / 17;
    const dy = (y + 0.5 - cy) / 12;
    const angle = Math.atan2(dy, dx);
    const reach = Math.hypot(dx, dy);
    if (reach > 1 - 0.3 * Math.abs(Math.sin(angle * 8))) return null;
    if (dy > 0.55 && Math.abs(dx) < 0.25) return null;
    const lit = -(dx * 0.6 + dy * 0.8);
    if (reach > 0.3 && Math.floor(((angle + Math.PI) * 30) / Math.PI) % 3 === 0) return '#3f6a2c';
    if (lit > 0.45) return '#9cc865';
    if (lit > 0.05) return '#77a94a';
    if (lit > -0.35) return '#5c8e3d';
    return '#467432';
  });
  art.outline(OUTLINE);
  return art;
}

/**
 * A Canary Island date palm: a thick trunk patterned with diamonds where old leaves were,
 * and a great crown of long, feathery fronds arching up and over.
 */
export function paintDatePalm(): PixelBuffer {
  const art = new PixelBuffer(50, 70);
  const ground = 69;
  const cx = 25;
  // The trunk, a little wider at the foot, lit on its left.
  for (let y = 28; y <= ground; y++) {
    const half = y > ground - 4 ? 6 : 5;
    for (let x = cx - half; x < cx + half; x++) {
      const diamond = (x + y) % 6 === 0 || (x - y + 60) % 6 === 0;
      const side = x < cx - 2 ? '#aa9262' : x > cx + 2 ? '#7d6846' : '#917a52';
      art.set(x, y, diamond ? '#62513a' : side);
    }
  }
  art.fillEllipse(cx, 28, 7, 4, '#9a8550');
  art.outline(OUTLINE);
  // Fronds: each rises from the crown, then arches over, leaflets either side. Drawn
  // after the outline so they stay feathery; the darker leaflets edge them.
  const fronds: readonly (readonly [number, number])[] = [
    [-160, 23],
    [-20, 23],
    [-135, 26],
    [-45, 26],
    [-110, 26],
    [-70, 26],
    [-90, 22],
    [175, 20],
    [5, 20],
    [150, 18],
    [30, 18],
  ];
  for (const [index, [angle, reach]] of fronds.entries()) {
    const radians = (angle * Math.PI) / 180;
    const upper = Math.sin(radians) < 0;
    const leaf = upper ? (index % 2 === 0 ? '#7fb24f' : '#6aa043') : '#4f7f33';
    const shade = upper ? '#4c7d31' : '#3a6326';
    let previous: readonly [number, number] | undefined;
    for (let step = 2; step <= reach; step++) {
      const t = step / reach;
      const x = Math.round(cx + Math.cos(radians) * step);
      const y = Math.round(24 + Math.sin(radians) * step * 0.75 + t * t * 16);
      if (previous && previous[0] === x && previous[1] === y) continue;
      previous = [x, y];
      art.set(x, y, '#a9cf74');
      // Leaflets hanging from the rib, shorter toward the tip.
      const length = step < reach - 3 ? 3 : 1;
      for (let i = 1; i <= length; i++) {
        art.set(x, y + i, i === length ? shade : leaf);
        if (step % 2 === 0) art.set(x + (Math.cos(radians) > 0 ? -1 : 1), y + i, leaf);
      }
    }
  }
  return art;
}

/** A jacaranda in bloom: dark branches under a lavender crown. */
export function paintJacaranda(): PixelBuffer {
  const art = new PixelBuffer(48, 54);
  const ground = 53;
  art.fillRect(22, 30, 4, ground - 30 + 1, '#5b4a46');
  art.fillRect(22, 30, 1, ground - 30 + 1, '#7a6660');
  art.fillRect(20, ground - 3, 8, 4, '#5b4a46');
  line(art, 23, 34, 12, 24, 2, '#5b4a46');
  line(art, 24, 32, 36, 22, 2, '#5b4a46');
  clumps(
    art,
    [
      [24, 16, 13],
      [11, 24, 9],
      [37, 23, 9],
      [24, 27, 8],
    ],
    JACARANDA_BLOOM,
  );
  for (const [x, y] of [
    [9, 18],
    [30, 9],
    [40, 26],
    [17, 29],
  ] as const) {
    art.fillRect(x, y, 2, 1, '#6e9a4c');
  }
  art.outline(OUTLINE);
  return art;
}

// ── The beach ───────────────────────────────────────────────────────────────

/** A lifeguard tower on the sand: a blue hut on stilts, yellow trim, a ramp. 2 tiles. */
export function paintLifeguardTower(): PixelBuffer {
  const art = new PixelBuffer(36, 50);
  const ground = 49;
  // Stilts and the ramp.
  for (const x of [5, 13, 21, 27]) art.fillRect(x, 30, 2, ground - 30 + 1, WOOD.dark);
  line(art, 29, 31, 35, ground, 2, WOOD.base);
  // The deck with its railing.
  art.fillRect(2, 28, 30, 3, WOOD.base);
  art.fillRect(2, 28, 30, 1, WOOD.light);
  // The hut.
  art.fillRect(4, 10, 26, 18, '#6db7d6');
  art.fillRect(4, 10, 2, 18, '#9ad2e8');
  glassBand(art, 7, 13, 20, 7, 7, false);
  art.fillRect(4, 21, 26, 1, '#f4f1e6');
  // The roof.
  art.fillRect(1, 5, 32, 5, SUN.base);
  art.fillRect(1, 5, 32, 1, SUN.light);
  art.fillRect(1, 9, 32, 1, SUN.dark);
  // A red rescue can hanging on the rail.
  art.fillRect(30, 23, 4, 5, '#d8342f');
  art.fillRect(30, 23, 1, 5, '#ef6a62');
  art.outline(OUTLINE);
  return art;
}

/** A low railing along the edge of the bluff; railings side by side join up. 1 tile. */
export function paintCoastRailing(): PixelBuffer {
  const art = new PixelBuffer(16, 14);
  const ground = 13;
  for (const y of [3, 8]) {
    art.fillRect(0, y, 16, 2, '#cfd8d1');
    art.fillRect(0, y + 1, 16, 1, '#93a199');
  }
  art.fillRect(2, 2, 2, ground - 1, '#a7b3ab');
  art.fillRect(2, 2, 1, ground - 1, '#e2e9e3');
  art.fillRect(1, ground - 1, 4, 2, '#7d8a83');
  return art;
}

/** A campus sign: a navy panel with a gold stripe on a low concrete base. 3 tiles. */
export function paintCampusSign(lines: readonly string[]): PixelBuffer {
  const width = CAMPUS_SIGN_WIDTH + 10;
  const art = new PixelBuffer(width, 26);
  art.fillRect(3, 19, width - 6, 7, CONCRETE.base);
  art.fillRect(3, 19, width - 6, 1, CONCRETE.light);
  art.fillRect(3, 25, width - 6, 1, CONCRETE.dark);
  art.fillRect(1, 2, width - 2, 17, NAVY.base);
  art.fillRect(1, 2, width - 2, 2, GOLD.base);
  art.fillRect(1, 17, width - 2, 2, NAVY.dark);
  letterLines(art, lines, width / 2, 4, 13, '#fbf6ea');
  art.outline(OUTLINE);
  return art;
}

/** A carved wooden sign on two posts, as at the parks along the coast. 3 tiles. */
export function paintCoastSign(lines: readonly string[]): PixelBuffer {
  const width = COAST_SIGN_WIDTH + 10;
  const art = new PixelBuffer(width, 36);
  const ground = 35;
  for (const x of [8, width - 10]) {
    art.fillRect(x, 16, 3, ground - 16 + 1, WOOD.dark);
    art.fillRect(x, 16, 1, ground - 16 + 1, WOOD.base);
  }
  art.fillRect(1, 2, width - 2, 17, WOOD.dark);
  art.fillRect(3, 4, width - 6, 13, WOOD.base);
  art.fillRect(3, 4, width - 6, 1, WOOD.light);
  letterLines(art, lines, width / 2, 4, 13, STUCCO.light);
  art.outline(OUTLINE);
  return art;
}

/** Three surfboards standing in a wooden rack. 2 tiles. */
export function paintSurfboards(): PixelBuffer {
  const art = new PixelBuffer(32, 42);
  const ground = 41;
  for (const [index, color] of [TEAL, CORAL, SUN].entries()) {
    const x = 5 + index * 8;
    const top = 2 + (index === 1 ? 0 : 3);
    art.fillEllipse(x + 3, top + 4, 3.5, 4.5, color.base);
    art.fillRect(x, top + 4, 7, ground - 6 - top, color.base);
    art.fillEllipse(x + 3, ground - 4, 3.5, 3, color.base);
    art.fillRect(x, top + 4, 1, ground - 10 - top, color.light);
    art.fillRect(x + 3, top + 2, 1, ground - 6 - top, '#fbf6ea');
  }
  // The rack's bars and feet.
  for (const y of [18, 30]) {
    art.fillRect(1, y, 30, 2, WOOD.base);
    art.fillRect(1, y, 30, 1, WOOD.light);
  }
  art.fillRect(1, 18, 2, ground - 18 + 1, WOOD.dark);
  art.fillRect(29, 18, 2, ground - 18 + 1, WOOD.dark);
  art.outline(OUTLINE);
  return art;
}
