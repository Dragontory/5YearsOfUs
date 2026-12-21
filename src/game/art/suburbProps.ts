import { createRng } from '../utils/random';
import { dither } from './dither';
import { PixelBuffer } from './pixelBuffer';
import { FONT_HEIGHT, drawTextCentered } from './pixelFont';

/**
 * Houses, shop fronts, cars and street furniture for the suburbs (chapter 4), painted in
 * code. They are generic: no real house, shop or address. Each painter returns art whose
 * bottom edge stands on the prop's base; see maps/props.ts for footprints and collision.
 * It is a summer evening, so windows and porch lights glow warmly.
 */

const OUTLINE = '#22161f';
const GLASS = { lit: '#ffd98a', bright: '#fff0c0', frame: '#c9a35a', dark: '#7a6a72' };
const CONCRETE = { base: '#cfc9bf', light: '#dcd7ce', dark: '#aaa398' };
const IRON = { base: '#3b3a42', light: '#5b5a64', dark: '#26252c' };
const LEAF = { light: '#6fa64e', base: '#4f8a3e', dark: '#3a6d33', deep: '#2b5429' };

interface Tones {
  readonly light: string;
  readonly base: string;
  readonly dark: string;
}

// ── Houses ──────────────────────────────────────────────────────────────────

export interface HouseStyle {
  /** Footprint width in tiles. */
  readonly tiles: number;
  readonly stories: 1 | 2;
  readonly wall: Tones;
  readonly material: 'siding' | 'brick';
  readonly roof: Tones;
  readonly trim: string;
  readonly door: string;
  readonly shutters?: string;
  /** A garage door on one side. */
  readonly garage?: 'left' | 'right';
  /** Little windows set into the roof. */
  readonly dormers?: number;
  /** A peaked gable over the front door. */
  readonly gable?: boolean;
  readonly chimney?: 'left' | 'right';
}

export const HOUSE_STYLES = {
  // Red brick, two stories, black shutters and a chimney.
  colonial: {
    tiles: 5,
    stories: 2,
    wall: { light: '#c27a60', base: '#a95f49', dark: '#8a4a3a' },
    material: 'brick',
    roof: { light: '#6f6a72', base: '#585460', dark: '#45414c' },
    trim: '#f2ece0',
    door: '#2f4a6e',
    shutters: '#2b2a33',
    chimney: 'right',
  },
  // A long single story in tan siding, with an attached garage.
  ranch: {
    tiles: 6,
    stories: 1,
    wall: { light: '#e3cda4', base: '#d3b98c', dark: '#b89e72' },
    material: 'siding',
    roof: { light: '#8a6a55', base: '#735645', dark: '#5c4336' },
    trim: '#f6f0e4',
    door: '#8c3b32',
    shutters: '#6d5040',
    garage: 'right',
  },
  // Pale blue siding, dormers in the roof, white trim.
  cape: {
    tiles: 5,
    stories: 1,
    wall: { light: '#b4cde0', base: '#98b8d0', dark: '#7c9db7' },
    material: 'siding',
    roof: { light: '#7d7a86', base: '#65626e', dark: '#4f4c58' },
    trim: '#fbf8f2',
    door: '#b8433a',
    shutters: '#3f5a78',
    dormers: 2,
    chimney: 'left',
  },
  // Soft yellow siding, a front gable and a garage on the left.
  split: {
    tiles: 6,
    stories: 2,
    wall: { light: '#f0dc9a', base: '#e2c97c', dark: '#c6ad62' },
    material: 'siding',
    roof: { light: '#7a6e66', base: '#635850', dark: '#4e453f' },
    trim: '#fbf8f2',
    door: '#3e6b4f',
    shutters: '#5a6e52',
    garage: 'left',
    gable: true,
  },
} as const satisfies Record<string, HouseStyle>;

export type HouseKind = keyof typeof HOUSE_STYLES;

/** How deep a house's footprint is, in tiles. */
export const HOUSE_DEPTH = 3;

function wallTexture(
  art: PixelBuffer,
  x: number,
  y: number,
  width: number,
  height: number,
  style: HouseStyle,
): void {
  const { light, base, dark } = style.wall;
  art.fillRect(x, y, width, height, base);
  if (style.material === 'brick') {
    for (let row = 0; row * 3 < height; row++) {
      const top = y + row * 3;
      art.fillRect(x, top + 2, width, 1, dark);
      for (let bx = x + (row % 2 === 0 ? 1 : 4); bx < x + width; bx += 6) art.set(bx, top, dark);
      for (let bx = x + (row % 2 === 0 ? 3 : 0); bx < x + width; bx += 9)
        art.set(bx, top + 1, light);
    }
  } else {
    for (let row = 0; row * 3 < height; row++) {
      art.fillRect(x, y + row * 3, width, 1, light);
      art.fillRect(x, y + row * 3 + 2, width, 1, dark);
    }
  }
}

function lit(art: PixelBuffer, x: number, y: number, width: number, height: number): void {
  art.fillRect(x, y, width, height, GLASS.lit);
  art.fillRect(x, y, Math.ceil(width / 2), Math.ceil(height / 2), GLASS.bright);
}

/** A window with a cross of muntins, trim and (optionally) shutters. */
function window(art: PixelBuffer, x: number, y: number, style: HouseStyle, wide = false): void {
  const width = wide ? 12 : 8;
  const height = 10;
  art.fillRect(x - 1, y - 1, width + 2, height + 2, style.trim);
  lit(art, x, y, width, height);
  art.fillRect(x, y + 4, width, 1, style.trim);
  art.fillRect(x + Math.floor(width / 2), y, 1, height, style.trim);
  if (wide) {
    art.fillRect(x + 3, y, 1, height, style.trim);
    art.fillRect(x + 8, y, 1, height, style.trim);
  }
  // Sill.
  art.fillRect(x - 2, y + height + 1, width + 4, 1, style.trim);
  if (style.shutters) {
    art.fillRect(x - 4, y - 1, 2, height + 2, style.shutters);
    art.fillRect(x + width + 2, y - 1, 2, height + 2, style.shutters);
  }
}

function door(art: PixelBuffer, x: number, y: number, style: HouseStyle): void {
  // Frame, door, its little window, the knob and the porch light beside it.
  art.fillRect(x - 1, y - 1, 10, 15, style.trim);
  art.fillRect(x, y, 8, 14, style.door);
  art.fillRect(x + 1, y + 1, 6, 1, '#ffffff33');
  art.fillRect(x + 2, y + 2, 4, 3, GLASS.lit);
  art.set(x + 6, y + 8, '#e8c45a');
  art.fillRect(x + 10, y + 3, 2, 3, '#fff3c4');
  art.set(x + 10, y + 2, IRON.base);
  art.set(x + 11, y + 2, IRON.base);
}

function garageDoor(art: PixelBuffer, x: number, y: number, style: HouseStyle): void {
  art.fillRect(x - 1, y - 1, 30, 19, style.trim);
  art.fillRect(x, y, 28, 18, '#ece6da');
  for (let row = 0; row < 4; row++) {
    art.fillRect(x, y + row * 4 + 3, 28, 1, '#c9c1b3');
    for (const px of [7, 14, 21]) art.set(x + px, y + row * 4 + 1, '#d6cfc2');
  }
  // A row of small windows near the top.
  for (const px of [2, 9, 16, 23]) art.fillRect(x + px, y + 1, 4, 2, GLASS.lit);
}

/**
 * A house seen from the front and a little above: the roof's front slope with shingles,
 * the wall below with lit windows, a door with its porch light and a step, and the
 * foundation along the ground.
 */
export function paintHouse(kind: HouseKind): PixelBuffer {
  const style: HouseStyle = HOUSE_STYLES[kind];
  const rng = createRng(kind.length * 977);
  const wallWidth = style.tiles * 16 - 2;
  const width = wallWidth + 6;
  const wallHeight = style.stories === 2 ? 38 : 24;
  const roofHeight = style.stories === 2 ? 28 : 26;
  const headroom = 6;
  const foundation = 3;
  const height = headroom + roofHeight + wallHeight + foundation;
  const art = new PixelBuffer(width, height);
  const left = 3;
  const wallTop = headroom + roofHeight;
  const ground = height - foundation;

  // The wall and its foundation.
  wallTexture(art, left, wallTop, wallWidth, wallHeight, style);
  art.fillRect(left, ground, wallWidth, foundation, CONCRETE.dark);
  art.fillRect(left, ground, wallWidth, 1, CONCRETE.base);
  // The eave's shadow on the wall.
  art.fillRect(left, wallTop, wallWidth, 2, style.wall.dark);

  // The roof's front slope: shingle rows, lighter toward the ridge, eaves overhanging.
  const roofTop = headroom;
  const { light, base, dark } = style.roof;
  for (let y = roofTop; y < wallTop; y++) {
    const t = (y - roofTop) / roofHeight;
    const inset = Math.round((1 - t) * 4);
    const row = (y - roofTop) % 4;
    const color = row === 3 ? dark : t < 0.35 ? (dither(0, y, 0.5) ? light : base) : base;
    art.fillRect(inset, y, width - inset * 2, 1, color);
    if (row === 1) {
      for (let x = inset + ((y >> 2) % 2) * 3; x < width - inset; x += 6) art.set(x, y, dark);
    }
  }
  art.fillRect(4, roofTop, width - 8, 1, dark);
  art.fillRect(0, wallTop - 1, width, 1, style.trim);
  // Weathering on the shingles.
  for (let i = 0; i < width; i++) {
    const x = Math.floor(rng() * width);
    const y = roofTop + 2 + Math.floor(rng() * (roofHeight - 4));
    if (art.get(x, y) === base) art.set(x, y, rng() < 0.5 ? light : dark);
  }

  // A chimney through the roof.
  if (style.chimney) {
    const cx = style.chimney === 'left' ? 10 : width - 16;
    art.fillRect(cx, 0, 7, roofTop + 9, '#9a5644');
    for (let y = 2; y < roofTop + 9; y += 3) art.fillRect(cx, y, 7, 1, '#7f4637');
    art.fillRect(cx - 1, 0, 9, 2, '#6e3d31');
  }
  // Dormers: little gabled windows set into the roof.
  for (let i = 0; i < (style.dormers ?? 0); i++) {
    const dx = Math.round(((i + 1) * width) / ((style.dormers ?? 0) + 1)) - 7;
    const dy = roofTop + 7;
    for (let row = 0; row < 6; row++) art.fillRect(dx + 6 - row, dy + row, 2 + row * 2, 1, dark);
    art.fillRect(dx, dy + 6, 14, 12, style.trim);
    lit(art, dx + 3, dy + 8, 8, 8);
    art.fillRect(dx + 7, dy + 8, 1, 8, style.trim);
  }

  // The front: windows, the door, perhaps a garage and a gable over the door.
  const garageWidth = style.garage ? 32 : 0;
  const bodyLeft = left + (style.garage === 'left' ? garageWidth : 0);
  const bodyWidth = wallWidth - garageWidth;
  const doorX = bodyLeft + Math.round(bodyWidth / 2) - 4;
  if (style.gable) {
    const apex = wallTop - 16;
    for (let y = apex; y < wallTop + 2; y++) {
      const half = Math.round((y - apex) * 1.4) + 2;
      art.fillRect(doorX + 4 - half, y, half * 2, 1, style.wall.base);
      art.set(doorX + 4 - half, y, style.trim);
      art.set(doorX + 3 + half, y, style.trim);
    }
    art.fillRect(doorX + 1, apex + 6, 6, 4, GLASS.lit);
  }
  const lower = ground - 14;
  door(art, doorX, lower, style);
  // The front step.
  art.fillRect(doorX - 3, ground, 14, 3, CONCRETE.base);
  art.fillRect(doorX - 3, ground, 14, 1, CONCRETE.light);
  const sideWindows = (row: number, skipDoor: boolean): void => {
    const slots = Math.max(2, Math.floor(bodyWidth / 22));
    for (let i = 0; i < slots; i++) {
      const x = bodyLeft + Math.round(((i + 0.5) * bodyWidth) / slots) - 4;
      if (skipDoor && Math.abs(x - doorX) < 14) continue;
      window(art, x, row, style);
    }
  };
  if (style.stories === 2) {
    sideWindows(wallTop + 5, false);
    sideWindows(lower + 1, true);
  } else {
    sideWindows(lower + 1, true);
  }
  if (style.garage) {
    const gx = style.garage === 'left' ? left + 2 : left + wallWidth - garageWidth + 2;
    garageDoor(art, gx, ground - 18, style);
  }
  // Shrubs along the front.
  for (const sx of [left + 2, left + wallWidth - 8]) {
    if (style.garage === 'left' && sx < left + garageWidth) continue;
    if (style.garage === 'right' && sx > left + wallWidth - garageWidth) continue;
    art.fillEllipse(sx + 3, ground - 1, 5, 4, (x, y) =>
      x + y < sx + ground ? LEAF.light : (x + y) % 3 === 0 ? LEAF.dark : LEAF.base,
    );
  }
  art.outline(OUTLINE);
  return art;
}

// ── Shop fronts ───────────────────────────────────────────────────────────────

export interface ShopStyle {
  readonly awning: string;
  readonly awningDark: string;
  readonly sign: string;
  readonly wall: Tones;
  readonly material: 'brick' | 'stucco';
}

export const SHOP_STYLES = {
  red: {
    awning: '#c9463f',
    awningDark: '#a13631',
    sign: '#3a2430',
    wall: { light: '#c27a60', base: '#a95f49', dark: '#8a4a3a' },
    material: 'brick',
  },
  green: {
    awning: '#3f8a5a',
    awningDark: '#2f6d46',
    sign: '#1f3a2c',
    wall: { light: '#f1e6cf', base: '#e4d6b8', dark: '#c9b993' },
    material: 'stucco',
  },
  blue: {
    awning: '#3c6fb5',
    awningDark: '#2a528d',
    sign: '#1e2a44',
    wall: { light: '#a9a3a6', base: '#8f898e', dark: '#757075' },
    material: 'brick',
  },
  gold: {
    awning: '#e0a73c',
    awningDark: '#b9842a',
    sign: '#4a2f22',
    wall: { light: '#e9d2b0', base: '#d8bd96', dark: '#bca07a' },
    material: 'stucco',
  },
} as const satisfies Record<string, ShopStyle>;

export type ShopKind = keyof typeof SHOP_STYLES;

/** Room for a shop's name on its sign (pixels), one line. */
export const SHOP_SIGN_WIDTH = 54;

/**
 * A shop front, 4 tiles wide: a flat roof seen from above, a sign with the shop's name,
 * a striped awning, two lit display windows and a glass door.
 */
export function paintShop(kind: ShopKind, name: string): PixelBuffer {
  const style: ShopStyle = SHOP_STYLES[kind];
  const width = 66;
  const roof = 13;
  const wall = 36;
  const height = roof + wall + 2;
  const art = new PixelBuffer(width, height);
  const rng = createRng(kind.length * 131);

  // The flat roof: gravel, a parapet and a vent.
  art.fillRect(0, 0, width, roof, '#8d8883');
  for (let i = 0; i < 90; i++) {
    art.set(
      Math.floor(rng() * width),
      1 + Math.floor(rng() * (roof - 2)),
      rng() < 0.5 ? '#7b7672' : '#a29d97',
    );
  }
  art.fillRect(0, 0, width, 1, '#b6b0a8');
  art.fillRect(0, roof - 2, width, 2, style.wall.dark);
  art.fillRect(46, 3, 10, 6, '#b5b9be');
  art.fillRect(46, 3, 10, 1, '#d4d7da');
  art.fillRect(47, 5, 8, 1, '#8c9096');

  // The wall.
  const top = roof;
  art.fillRect(1, top, width - 2, wall, style.wall.base);
  if (style.material === 'brick') {
    for (let row = 0; row * 3 < wall; row++) {
      art.fillRect(1, top + row * 3 + 2, width - 2, 1, style.wall.dark);
      for (let x = 1 + (row % 2) * 3; x < width - 1; x += 6)
        art.set(x, top + row * 3, style.wall.dark);
    }
  } else {
    for (let i = 0; i < 60; i++) {
      art.set(
        1 + Math.floor(rng() * (width - 2)),
        top + Math.floor(rng() * wall),
        style.wall.light,
      );
    }
  }
  // The sign.
  art.fillRect(4, top + 2, width - 8, 9, style.sign);
  art.fillRect(4, top + 2, width - 8, 1, '#ffffff22');
  drawTextCentered(art, name, width / 2, top + 4, '#fbf1d6');
  // The awning: stripes with a scalloped edge.
  const awningTop = top + 13;
  for (let x = 3; x < width - 3; x++) {
    const stripe = Math.floor((x - 3) / 4) % 2 === 0;
    art.fillRect(x, awningTop, 1, 6, stripe ? style.awning : '#f7efe2');
    if ((x - 3) % 4 !== 3) art.set(x, awningTop + 6, stripe ? style.awningDark : '#ddd3c4');
  }
  art.fillRect(3, awningTop, width - 6, 1, style.awningDark);
  // Display windows either side of the door, with things on the shelves.
  const windowTop = awningTop + 8;
  const windowHeight = height - 2 - windowTop - 1;
  for (const wx of [4, 40]) {
    art.fillRect(wx - 1, windowTop - 1, 24, windowHeight + 2, '#3a3238');
    lit(art, wx, windowTop, 22, windowHeight);
    art.fillRect(wx, windowTop + windowHeight - 4, 22, 1, GLASS.frame);
    for (let i = 0; i < 5; i++) {
      art.fillRect(
        wx + 2 + i * 4,
        windowTop + windowHeight - 7,
        3,
        3,
        i % 2 ? style.awning : GLASS.dark,
      );
    }
  }
  // The glass door.
  art.fillRect(28, windowTop - 1, 10, windowHeight + 2, '#3a3238');
  lit(art, 29, windowTop, 8, windowHeight);
  art.fillRect(35, windowTop + 5, 1, 3, '#3a3238');
  // The step.
  art.fillRect(0, height - 2, width, 2, CONCRETE.dark);
  art.outline(OUTLINE);
  return art;
}

// ── Cars ──────────────────────────────────────────────────────────────────────

export const CAR_COLORS = {
  red: { light: '#e0675e', base: '#c2443d', dark: '#8f2f2b' },
  blue: { light: '#6f98d4', base: '#3f6fb2', dark: '#2b4f82' },
  silver: { light: '#dfe3e8', base: '#b8bec6', dark: '#878e98' },
  green: { light: '#78a77d', base: '#4f8058', dark: '#365c3e' },
} as const satisfies Record<string, Tones>;

export type CarColor = keyof typeof CAR_COLORS;

/** A parked sedan seen from the side, nose to the right, 2 tiles long. */
export function paintCar(color: CarColor): PixelBuffer {
  const paint: Tones = CAR_COLORS[color];
  const art = new PixelBuffer(34, 21);
  // Cabin: a rounded roof with two windows.
  for (let y = 2; y < 9; y++) {
    const inset = Math.max(0, 4 - (y - 2));
    art.fillRect(9 + inset, y, 16 - inset - Math.max(0, 3 - (y - 2)), 1, paint.base);
  }
  art.fillRect(11, 3, 6, 5, '#a9c3d6');
  art.fillRect(19, 3, 6, 5, '#a9c3d6');
  art.fillRect(11, 3, 2, 2, '#dbe8f1');
  art.fillRect(19, 3, 2, 2, '#dbe8f1');
  art.fillRect(18, 3, 1, 5, paint.dark);
  art.fillRect(10, 2, 13, 1, paint.light);
  // Body: hood, trunk, doors, a light line along the side.
  art.fillRect(1, 9, 32, 7, paint.base);
  art.fillRect(1, 9, 32, 1, paint.light);
  art.fillRect(2, 12, 30, 1, paint.light);
  art.fillRect(1, 15, 32, 1, paint.dark);
  art.fillRect(17, 10, 1, 5, paint.dark);
  art.set(14, 11, paint.dark);
  art.set(22, 11, paint.dark);
  // Lights and bumpers.
  art.fillRect(31, 10, 2, 2, '#fff2b0');
  art.fillRect(1, 10, 2, 2, '#e2483e');
  art.fillRect(0, 14, 3, 2, IRON.light);
  art.fillRect(31, 14, 3, 2, IRON.light);
  // Wheels.
  for (const cx of [7.5, 26.5]) {
    art.fillEllipse(cx, 16.5, 3.6, 3.6, IRON.dark);
    art.fillEllipse(cx, 16.5, 1.6, 1.6, '#c4ccd3');
  }
  art.outline(OUTLINE);
  return art;
}

// ── Street furniture ─────────────────────────────────────────────────────────

/** A mailbox on a post, with its red flag up. */
export function paintMailbox(): PixelBuffer {
  const art = new PixelBuffer(12, 22);
  art.fillRect(5, 9, 2, 13, '#6d5040');
  art.fillRect(5, 9, 1, 13, '#8a6a55');
  art.fillRect(1, 3, 10, 7, '#3b3a42');
  art.fillRect(2, 2, 8, 1, '#3b3a42');
  art.fillRect(2, 3, 8, 1, '#5b5a64');
  art.fillRect(9, 1, 1, 5, '#d1463f');
  art.fillRect(10, 1, 2, 2, '#d1463f');
  art.outline(OUTLINE);
  return art;
}

/** A red fire hydrant. */
export function paintHydrant(): PixelBuffer {
  const art = new PixelBuffer(12, 16);
  art.fillRect(4, 1, 4, 2, '#d1463f');
  art.fillRect(3, 3, 6, 10, '#c2403a');
  art.fillRect(3, 3, 2, 10, '#e0675e');
  art.fillRect(1, 6, 10, 3, '#c2403a');
  art.fillRect(1, 6, 10, 1, '#e0675e');
  art.fillRect(2, 13, 8, 2, '#8f2f2b');
  art.fillRect(5, 7, 2, 1, '#f2c14e');
  art.outline(OUTLINE);
  return art;
}

/** An eight-sided stop sign on a post. */
export function paintStopSign(): PixelBuffer {
  const art = new PixelBuffer(21, 40);
  art.fillRect(9, 18, 2, 22, '#8f979f');
  art.fillRect(9, 18, 1, 22, '#c4ccd3');
  const size = 21;
  const cut = 6;
  for (let y = 0; y < size; y++) {
    const inset = Math.max(0, cut - y, y - (size - 1 - cut));
    art.fillRect(inset, y, size - inset * 2, 1, '#f4f1e6');
    if (y > 0 && y < size - 1) {
      const inner = Math.max(1, inset + 1);
      art.fillRect(inner, y, size - inner * 2, 1, '#c9302c');
    }
  }
  drawTextCentered(art, 'STOP', size / 2, 8, '#ffffff');
  art.outline(OUTLINE);
  return art;
}

/** A street-name sign at a corner: two green blades on a pole (names left blank). */
export function paintStreetSign(): PixelBuffer {
  const art = new PixelBuffer(22, 42);
  art.fillRect(10, 6, 2, 36, '#8f979f');
  art.fillRect(10, 6, 1, 36, '#c4ccd3');
  // The blade facing us, and the one end-on above it.
  art.fillRect(1, 8, 20, 6, '#2f7a4a');
  art.fillRect(2, 9, 18, 4, '#3b8f58');
  art.fillRect(4, 10, 14, 2, '#e8efe6');
  for (const x of [7, 12]) art.fillRect(x, 10, 1, 2, '#3b8f58');
  art.fillRect(8, 1, 6, 5, '#2f7a4a');
  art.fillRect(9, 2, 4, 3, '#e8efe6');
  art.outline(OUTLINE);
  return art;
}

/** White picket fence, one tile wide (it joins up with its neighbors). */
export function paintPicketFence(): PixelBuffer {
  const art = new PixelBuffer(16, 14);
  art.fillRect(0, 4, 16, 2, '#e2dcd0');
  art.fillRect(0, 9, 16, 2, '#e2dcd0');
  for (let x = 1; x < 16; x += 4) {
    art.fillRect(x, 1, 3, 13, '#fbf8f2');
    art.set(x + 1, 0, '#fbf8f2');
    art.fillRect(x + 2, 1, 1, 13, '#d8d1c4');
  }
  return art;
}

/** A clipped boxwood hedge, one tile wide (it joins up with its neighbors). */
export function paintHedge(): PixelBuffer {
  const art = new PixelBuffer(16, 16);
  art.fillRect(0, 3, 16, 13, LEAF.base);
  art.fillRect(0, 2, 16, 3, LEAF.light);
  art.fillRect(0, 13, 16, 3, LEAF.dark);
  const rng = createRng(16);
  for (let i = 0; i < 30; i++) {
    const x = Math.floor(rng() * 16);
    const y = 3 + Math.floor(rng() * 12);
    art.set(x, y, y < 8 ? LEAF.light : rng() < 0.5 ? LEAF.dark : LEAF.deep);
  }
  return art;
}

/** A driveway basketball hoop on its pole. */
export function paintBasketballHoop(): PixelBuffer {
  const art = new PixelBuffer(20, 48);
  art.fillRect(9, 12, 2, 36, IRON.base);
  art.fillRect(9, 12, 1, 36, IRON.light);
  art.fillRect(2, 0, 16, 12, '#f7f5f0');
  art.fillRect(3, 1, 14, 10, '#e6edf3');
  art.fillRect(6, 4, 8, 6, '#f7f5f0');
  art.fillRect(6, 4, 8, 1, '#c9302c');
  art.fillRect(6, 4, 1, 6, '#c9302c');
  art.fillRect(13, 4, 1, 6, '#c9302c');
  art.fillRect(5, 11, 10, 1, '#e0672e');
  for (let y = 12; y < 17; y++) {
    for (let x = 6 + (y - 12) / 2; x < 14 - (y - 12) / 2; x += 2)
      art.set(Math.round(x), y, '#f4f1e6');
  }
  art.outline(OUTLINE);
  return art;
}

/** Two wheelie bins out by the curb: trash and recycling. */
export function paintGarbageBins(): PixelBuffer {
  const art = new PixelBuffer(16, 20);
  const bin = (x: number, body: string, lid: string): void => {
    art.fillRect(x, 4, 7, 14, body);
    art.fillRect(x, 4, 2, 14, lid);
    art.fillRect(x - 1, 2, 9, 3, lid);
    art.fillRect(x + 1, 18, 2, 2, IRON.dark);
  };
  bin(1, '#4f5a52', '#66736a');
  bin(8, '#2f5f9a', '#4479bd');
  art.outline(OUTLINE);
  return art;
}

/** Room for a town sign's lettering (pixels per line). */
export const TOWN_SIGN_WIDTH = 42;
/** Room for a neighborhood sign's lettering (pixels per line). */
export const NEIGHBORHOOD_SIGN_WIDTH = 32;

/** Lines of lettering centered on a panel, top to bottom. */
function letterLines(
  art: PixelBuffer,
  lines: readonly string[],
  centerX: number,
  top: number,
  height: number,
  colors: readonly string[],
): void {
  const total = lines.length * FONT_HEIGHT + (lines.length - 1) * 2;
  const start = top + Math.round((height - total) / 2);
  lines.forEach((line, i) =>
    drawTextCentered(art, line, centerX, start + i * (FONT_HEIGHT + 2), colors[i] ?? colors[0]!),
  );
}

/**
 * A town's welcome sign, 3 tiles wide: a cream panel with its name in a brick frame,
 * on a brick base with flowers in front.
 */
export function paintTownSign(lines: readonly string[]): PixelBuffer {
  // A little wider than its footprint: the panel has room for TOWN_SIGN_WIDTH and a
  // pixel either side.
  const width = TOWN_SIGN_WIDTH + 12;
  const panel = TOWN_SIGN_WIDTH + 2;
  const art = new PixelBuffer(width, 34);
  // Brick base and frame.
  art.fillRect(2, 2, width - 4, 26, '#a95f49');
  for (let y = 4; y < 28; y += 3) art.fillRect(2, y, width - 4, 1, '#8a4a3a');
  art.fillRect(0, 0, width, 3, '#d9d2c4');
  art.fillRect(0, 0, width, 1, '#ece6da');
  art.fillRect((width - panel) / 2, 5, panel, 17, '#f4ecd6');
  art.fillRect((width - panel) / 2, 5, panel, 1, '#ffffff');
  letterLines(art, lines, width / 2, 5, 17, ['#2a4a6e', '#1e3655']);
  // Flowers along the bottom.
  const colors = ['#ef8fa8', '#f2cf4a', '#f4f1e6', '#b9a0e0'];
  for (let x = 1; x < width - 1; x += 2) {
    art.fillRect(x, 28, 2, 6, x % 4 === 1 ? LEAF.base : LEAF.dark);
    art.set(x, 28 + (x % 3), colors[(x >> 1) % colors.length]!);
  }
  art.outline(OUTLINE);
  return art;
}

/**
 * A neighborhood's entrance sign, 3 tiles wide: a wooden board with carved lettering
 * between two stone pillars.
 */
export function paintNeighborhoodSign(lines: readonly string[]): PixelBuffer {
  const art = new PixelBuffer(50, 30);
  const stone = (x: number): void => {
    art.fillRect(x, 4, 7, 26, '#b9b2a4');
    for (let y = 7; y < 30; y += 5) art.fillRect(x, y, 7, 1, '#968f82');
    art.fillRect(x + 3, 9, 1, 4, '#968f82');
    art.fillRect(x - 1, 2, 9, 3, '#d4cdbf');
  };
  stone(1);
  stone(42);
  art.fillRect(8, 8, 34, 16, '#b98a5e');
  art.fillRect(8, 8, 34, 1, '#d4a676');
  art.fillRect(8, 23, 34, 1, '#8a6040');
  letterLines(art, lines, 25, 8, 16, ['#4a2f22']);
  art.outline(OUTLINE);
  return art;
}

// ── Ground decals ────────────────────────────────────────────────────────────

/** A hopscotch grid chalked on the sidewalk, 1 × 3 tiles. */
export function paintHopscotch(): PixelBuffer {
  const art = new PixelBuffer(16, 46);
  const chalk = '#f4f1f8cc';
  const box = (x: number, y: number, w: number, h: number): void => {
    art.fillRect(x, y, w, 1, chalk);
    art.fillRect(x, y + h - 1, w, 1, chalk);
    art.fillRect(x, y, 1, h, chalk);
    art.fillRect(x + w - 1, y, 1, h, chalk);
  };
  const rows: ReadonlyArray<readonly [number, number]> = [
    [1, 1],
    [2, 0],
    [1, 1],
    [2, 0],
    [1, 1],
  ];
  rows.forEach(([count], i) => {
    const y = 2 + i * 8;
    if (count === 1) box(4, y, 8, 8);
    else {
      box(1, y, 8, 8);
      box(8, y, 8, 8);
    }
  });
  art.fillRect(6, 4, 3, 1, '#f2a6c0cc');
  art.fillRect(10, 20, 3, 1, '#a6d8f2cc');
  return art;
}

/** A round manhole cover in the road. */
export function paintManhole(): PixelBuffer {
  const art = new PixelBuffer(12, 8);
  art.fillEllipse(6, 4, 5.5, 3.5, '#35333a');
  art.fillEllipse(6, 4, 4.5, 2.6, '#4a4850');
  for (let x = 3; x < 10; x += 2) art.set(x, 4, '#35333a');
  return art;
}

/** A street lamp's warm pool of light on the ground, about 4 × 3 tiles (drawn additively). */
export function paintStreetGlow(): PixelBuffer {
  const art = new PixelBuffer(64, 40);
  const cx = 32;
  const cy = 20;
  for (let y = 0; y < art.height; y++) {
    for (let x = 0; x < art.width; x++) {
      const d = Math.hypot((x + 0.5 - cx) / 32, (y + 0.5 - cy) / 20);
      if (d > 1) continue;
      const level = d < 0.4 ? 3 : d < 0.68 ? 2 : d < 0.88 ? 1 : dither(x, y, 0.5) ? 1 : 0;
      if (level > 0) art.set(x, y, ['', '#120c04', '#1e1408', '#2a1c0b'][level] ?? '');
    }
  }
  return art;
}
