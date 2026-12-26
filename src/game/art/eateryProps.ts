import {
  BAMBOO,
  COAL,
  CREAM,
  DARK_WOOD,
  GOLD,
  LEAF,
  LIT,
  MINT,
  OUTLINE,
  PINK,
  RED,
  RICE,
  STEEL,
  WOOD,
  miniBowl,
  miniPlate,
  paintStall,
  stool,
  type StallLook,
} from './marketProps';
import { PixelBuffer } from './pixelBuffer';
import { FONT_HEIGHT, drawTextCentered } from './pixelFont';

/**
 * The food places of chapter 10, painted in code: restaurant fronts along the street
 * (burritos, wings, burgers, Mediterranean bowls, a wok kitchen, pho), stalls for tacos,
 * Korean street food and mango desserts, a wide name sign, a dumpling kitchen behind
 * glass with round tables, a cheesecake case and booths, and a home kitchen (stove,
 * counter, sink, fridge, pot rack and a table for two). Every name is plain lettering
 * chosen by the map: original art, no logos. Light from the upper left, as everywhere.
 */

const GLASS = { light: '#eef8f8', base: '#d6ecee', dark: '#b4d2d6', shine: '#ffffff' };
const SKIN = { base: '#f0c8a0', dark: '#d9a77c' };
const BROTH = { light: '#e0a65e', base: '#c98a44' };
const TORTILLA = { light: '#f6dfa4', base: '#e9c77a', dark: '#c9a157' };
const MANGO = { light: '#ffe17a', base: '#ffc23a', dark: '#f09a22', skin: '#f07a2a' };
const CHILI = { base: '#d8342a', dark: '#a82220' };
const FOIL = { light: '#f2f4f6', base: '#c9ced4', dark: '#9aa1a9' };
const BUN = { light: '#f2b867', base: '#d9913f', dark: '#b06f2a' };
const LETTUCE = '#7cc44f';
const CHEESE = '#ffd04a';
const PATTY = '#6b3a24';

// ── The name sign ──────────────────────────────────────────────────────────

/** How wide each line on the name sign may be. Tests keep the art in step. */
export const NAME_SIGN_TEXT_WIDTH = 56;

/**
 * A wide wooden sign for a restaurant's name, one or two lines, with two little lamps
 * over it. 4 tiles; hangs on a shop front.
 */
export function paintNameSign(lines: readonly string[]): PixelBuffer {
  const shown = lines.length > 0 ? lines.slice(0, 2) : [''];
  const step = FONT_HEIGHT + 2;
  const board = 8 + FONT_HEIGHT + (shown.length - 1) * step;
  const width = 62;
  const art = new PixelBuffer(width, board + 3);
  for (const x of [14, 46]) {
    art.fillRect(x, 0, 2, 2, STEEL.dark);
    art.fillRect(x - 2, 2, 6, 1, GOLD.base);
  }
  art.fillRect(1, 3, width - 2, board, DARK_WOOD.base);
  art.fillRect(1, 3, width - 2, 1, DARK_WOOD.light);
  art.fillRect(1, 2 + board, width - 2, 1, DARK_WOOD.dark);
  art.fillRect(3, 5, width - 6, board - 4, DARK_WOOD.dark);
  art.fillRect(3, 5, width - 6, 1, GOLD.dark);
  shown.forEach((text, i) => drawTextCentered(art, text, width / 2, 7 + i * step, CREAM.light));
  art.outline(OUTLINE);
  return art;
}

// ── Restaurant fronts on the street ─────────────────────────────────────────

interface Shade {
  readonly light: string;
  readonly base: string;
  readonly dark: string;
}

interface EateryLook {
  readonly wall: Shade;
  readonly trim: Shade;
  readonly awning: Shade;
  /** The awning's other stripe (or the awning's color again for a plain one). */
  readonly stripe: string;
  readonly sign: { readonly board: string; readonly ink: string };
  /** What's in the big window: drawn on its glass (x 6–51, y 36–59). */
  readonly goods: (art: PixelBuffer) => void;
}

/** Size of a restaurant front's art. Its kitchen vent's top is at (VENT.x, VENT.y). */
export const EATERY_ART = { width: 82, height: 72 } as const;
export const EATERY_VENT = { x: 67, y: 1 } as const;

/** How wide a restaurant front's name may be. Tests keep the art in step. */
export const EATERY_TEXT_WIDTH = 62;

/**
 * A one-story restaurant facing the street: its name on a sign along the roof (a
 * kitchen vent behind it), an awning, a big lit window showing what it serves, a door
 * with a lamp each side, and a stone step. 5 tiles wide, 2 deep.
 */
function paintEatery(look: EateryLook, lines: readonly string[]): PixelBuffer {
  const { width, height } = EATERY_ART;
  const art = new PixelBuffer(width, height);
  const ground = height - 1;
  const { wall, trim, awning } = look;
  // The kitchen vent on the roof.
  art.fillRect(64, 5, 7, 4, STEEL.dark);
  art.fillRect(66, 1, 3, 5, STEEL.base);
  art.fillRect(66, 1, 1, 5, STEEL.light);
  art.fillRect(65, 0, 5, 2, STEEL.dark);
  // The wall.
  art.fillRect(1, 18, width - 2, ground - 18 + 1, wall.base);
  art.fillRect(1, 18, 2, ground - 18, wall.light);
  art.fillRect(width - 3, 18, 2, ground - 18, wall.dark);
  for (let i = 0; i < 40; i++) {
    const x = 3 + ((i * 37) % (width - 6));
    const y = 22 + ((i * 53) % (ground - 26));
    art.set(x, y, i % 2 ? wall.light : wall.dark);
  }
  // The sign along the roof.
  art.fillRect(4, 6, width - 8, 14, trim.dark);
  art.fillRect(5, 7, width - 10, 12, look.sign.board);
  art.fillRect(5, 7, width - 10, 1, trim.light);
  drawTextCentered(art, lines[0] ?? '', width / 2, 10, look.sign.ink);
  art.fillRect(0, 20, width, 2, trim.base);
  art.fillRect(0, 20, width, 1, trim.light);
  // The awning, scalloped at the front.
  for (let y = 23; y < 31; y++) {
    for (let x = 1; x < width - 1; x++) {
      const on = Math.floor(x / 6) % 2 === 0;
      const shade = y >= 29;
      art.set(x, y, on ? (shade ? awning.dark : awning.base) : shade ? awning.dark : look.stripe);
    }
  }
  art.fillRect(1, 23, width - 2, 1, awning.light);
  for (let x = 1; x < width - 1; x += 6) art.fillRect(x + 1, 31, 4, 1, awning.dark);
  // The window: a frame, the lit room behind the glass, and what's on show.
  art.fillRect(4, 34, 50, 28, trim.base);
  art.fillRect(4, 34, 50, 1, trim.light);
  art.fillRect(6, 36, 46, 24, LIT.base);
  art.fillRect(6, 36, 46, 7, LIT.light);
  art.fillRect(6, 55, 46, 5, LIT.dark);
  look.goods(art);
  art.set(8, 38, GLASS.shine);
  art.set(9, 39, GLASS.shine);
  art.fillRect(3, 61, 52, 2, trim.dark);
  // The door, with a lamp each side.
  art.fillRect(57, 34, 20, ground - 34, trim.base);
  art.fillRect(59, 36, 16, ground - 37, DARK_WOOD.base);
  art.fillRect(59, 36, 1, ground - 37, DARK_WOOD.light);
  art.fillRect(61, 38, 12, 13, LIT.base);
  art.fillRect(61, 38, 12, 4, LIT.light);
  art.fillRect(71, 55, 2, 3, GOLD.base);
  for (const x of [54, 78]) {
    art.fillRect(x, 36, 3, 4, GOLD.light);
    art.fillRect(x, 40, 3, 1, STEEL.dark);
  }
  // The step.
  art.fillRect(1, ground - 2, width - 2, 3, '#8a8178');
  art.fillRect(1, ground - 2, width - 2, 1, '#a49b90');
  art.outline(OUTLINE);
  return art;
}

/** Steel pans in a row on the counter, each with its own filling. */
function servingLine(art: PixelBuffer, fillings: readonly string[], y: number): void {
  fillings.forEach((color, i) => {
    const x = 8 + i * 7;
    art.fillRect(x, y, 6, 4, STEEL.dark);
    art.fillRect(x + 1, y, 4, 2, color);
    art.fillRect(x, y + 3, 6, 1, STEEL.deep);
  });
}

const BURRITOS: EateryLook = {
  wall: { light: '#b0694a', base: '#93533a', dark: '#74402c' },
  trim: { light: '#7a5a44', base: '#5a4032', dark: '#3e2c22' },
  awning: { light: '#e8a070', base: '#c9673d', dark: '#9c4b2b' },
  stripe: CREAM.light,
  sign: { board: '#3a2a24', ink: CREAM.light },
  goods: (art) => {
    // Foil-wrapped burritos and a bowl on the glass, the fillings in their pans below.
    for (const x of [9, 19, 29]) {
      art.fillRect(x, 41, 8, 4, FOIL.base);
      art.fillRect(x, 41, 8, 1, FOIL.light);
      art.fillRect(x + 7, 42, 1, 2, FOIL.dark);
    }
    miniBowl(art, 39, 41, '#a85a34', '#f3e7c8');
    art.set(41, 41, '#5a9a3a');
    art.set(43, 41, '#d64534');
    art.fillRect(6, 46, 46, 1, GLASS.light);
    servingLine(art, [RICE, '#3a2a2a', '#b07a4a', '#7a4a32', '#d64534', '#f2c84a'], 50);
  },
};

const WINGS: EateryLook = {
  wall: { light: '#5a5f66', base: '#454950', dark: '#33363c' },
  trim: { light: '#7a7f86', base: '#2c2f34', dark: '#1e2024' },
  awning: { light: '#ffb070', base: '#f07a2a', dark: '#c45a1a' },
  stripe: '#2c2f34',
  sign: { board: '#1e2024', ink: '#ffb070' },
  goods: (art) => {
    // Baskets of wings on checked paper, fries, little cups of sauce, a drink.
    for (const x of [8, 26]) {
      art.fillRect(x, 48, 15, 6, '#c94a3a');
      for (let i = 0; i < 15; i += 2) art.set(x + i, 48, CREAM.light);
      for (const [dx, dy] of [
        [2, 44],
        [6, 43],
        [10, 44],
        [4, 46],
        [9, 46],
      ] as const) {
        art.fillEllipse(x + dx + 1.5, dy + 1.5, 2, 1.6, '#d8642a');
        art.set(x + dx + 1, dy + 1, '#f2a05a');
      }
    }
    art.fillRect(44, 44, 5, 10, '#c94a3a');
    for (let x = 44; x < 49; x++) art.fillRect(x, 40 + (x % 2), 1, 4, '#f2c84a');
    for (const [x, color] of [
      [10, CREAM.light],
      [16, '#f07a2a'],
      [34, '#7cc44f'],
    ] as const) {
      art.fillRect(x, 56, 4, 3, STEEL.light);
      art.fillRect(x, 56, 4, 1, color);
    }
  },
};

const BURGERS: EateryLook = {
  wall: { light: '#fffaf2', base: '#f3ece0', dark: '#d9cfbf' },
  trim: { light: '#f06a55', base: '#d6372e', dark: '#a8262a' },
  awning: { light: '#f06a55', base: '#d6372e', dark: '#a8262a' },
  stripe: '#fffaf2',
  sign: { board: '#fffaf2', ink: '#c42a2a' },
  goods: (art) => {
    // Burgers stacked tall, fries in their boxes, shakes.
    for (const x of [9, 22]) {
      art.fillEllipse(x + 5, 43, 5.5, 2.6, BUN.base);
      art.fillRect(x + 2, 42, 3, 1, BUN.light);
      art.fillRect(x, 45, 11, 1, LETTUCE);
      art.fillRect(x, 46, 11, 1, CHEESE);
      art.fillRect(x, 47, 11, 2, PATTY);
      art.fillRect(x + 1, 49, 9, 2, BUN.dark);
    }
    for (const x of [8, 20, 32]) {
      art.fillRect(x, 53, 6, 5, '#d6372e');
      art.fillRect(x, 53, 6, 1, '#fffaf2');
      for (let i = 0; i < 6; i += 2) art.fillRect(x + i, 50, 1, 3, '#f2c84a');
    }
    for (const [x, color] of [
      [38, PINK.base],
      [44, CREAM.light],
    ] as const) {
      art.fillRect(x, 43, 5, 9, '#fffaf2');
      art.fillRect(x, 43, 5, 3, color);
      art.fillRect(x + 2, 39, 1, 4, '#d6372e');
    }
  },
};

const MEZZE: EateryLook = {
  wall: { light: '#a9bf8e', base: '#8aa472', dark: '#6c8457' },
  trim: { light: '#f3e6cc', base: '#d9c9a6', dark: '#8a7a5a' },
  awning: { light: '#c3d6a4', base: '#6c8f4a', dark: '#4f6e36' },
  stripe: CREAM.light,
  sign: { board: '#f3e6cc', ink: '#4f6e36' },
  goods: (art) => {
    // Bowls: hummus with a swirl of oil, falafel, greens and chopped salad; pita.
    const bowl = (x: number, y: number) => {
      art.fillEllipse(x + 6, y + 3, 6.5, 3.4, CREAM.light);
      art.fillRect(x + 1, y + 5, 11, 2, CREAM.dark);
    };
    bowl(8, 46);
    art.fillEllipse(14, 48, 4.5, 2, '#e8cf9a');
    art.set(14, 48, '#b08a2a');
    bowl(23, 46);
    for (const dx of [3, 6, 9]) art.fillEllipse(23 + dx + 1, 48, 1.6, 1.4, '#8a5a2a');
    bowl(37, 46);
    art.fillEllipse(41, 48, 2.6, 1.4, LETTUCE);
    art.set(45, 48, '#d64534');
    art.set(44, 47, '#e8f0c0');
    for (const x of [10, 20]) {
      art.fillRect(x, 40, 7, 3, '#e9c98a');
      art.fillRect(x + 1, 39, 5, 1, '#f3dca8');
    }
    art.fillEllipse(36, 41, 2.5, 2, '#f2e04a');
    art.fillEllipse(44, 41, 2.5, 2, '#7cc44f');
  },
};

const WOK: EateryLook = {
  wall: { light: '#a8423a', base: '#8e2f28', dark: '#6e221e' },
  trim: { light: '#e8b04a', base: '#3a2420', dark: '#22140f' },
  awning: { light: '#f06a55', base: '#c4302a', dark: '#8e2220' },
  stripe: '#e8b04a',
  sign: { board: '#22140f', ink: '#ffd27a' },
  goods: (art) => {
    // Strings of dried chilies; two big black woks over leaping flames; plates of stir-fry.
    for (const x of [9, 47]) {
      for (let y = 37; y < 47; y += 2) {
        art.fillRect(x, y, 2, 2, y % 4 ? CHILI.base : CHILI.dark);
      }
    }
    for (const cx of [20, 36]) {
      for (const [dx, dy, color] of [
        [-4, -6, COAL.glow],
        [0, -8, '#ffe07a'],
        [4, -6, COAL.hot],
        [-2, -4, COAL.hot],
        [2, -5, COAL.glow],
      ] as const) {
        art.fillRect(cx + dx, 47 + dy, 2, 4, color);
      }
      art.fillEllipse(cx, 48, 7, 2.6, '#2a2a2e');
      art.fillRect(cx - 6, 47, 12, 1, '#4a4a50');
      art.fillRect(cx + 7, 47, 4, 1, '#2a2a2e');
    }
    for (const x of [12, 24, 36]) miniPlate(art, x, 55, CHILI.base, '#7cc44f');
  },
};

const PHO: EateryLook = {
  wall: { light: '#62b09c', base: '#3f8f7c', dark: '#2e6e5f' },
  trim: { light: '#f3e6cc', base: '#d9c9a6', dark: '#7a6a4a' },
  awning: { light: '#f7d98a', base: '#e8b84a', dark: '#b8862a' },
  stripe: CREAM.light,
  sign: { board: '#f3e6cc', ink: '#2e6e5f' },
  goods: (art) => {
    // Big bowls of pho, a plate of herbs and lime, bottles of chili and hoisin sauce.
    for (const x of [8, 25]) {
      art.fillEllipse(x + 7, 47, 8, 3.4, CREAM.light);
      art.fillEllipse(x + 7, 47, 6.5, 2.4, BROTH.base);
      art.fillRect(x + 3, 46, 7, 1, '#f3ead2');
      art.fillRect(x + 5, 47, 5, 1, '#f3ead2');
      art.set(x + 4, 47, LETTUCE);
      art.set(x + 10, 46, LETTUCE);
      art.set(x + 8, 48, CHILI.base);
      art.set(x + 6, 46, '#9a5a3a');
      art.fillRect(x + 2, 50, 11, 2, CREAM.dark);
      art.fillRect(x + 12, 42, 1, 5, '#c9a46a');
    }
    art.fillEllipse(45, 50, 5, 2, CREAM.light);
    art.fillEllipse(44, 49, 2.5, 1.4, '#4f9a45');
    art.set(47, 49, '#d8f07a');
    art.set(46, 50, '#f3f0d8');
    art.fillRect(42, 39, 3, 7, CHILI.base);
    art.fillRect(42, 38, 3, 1, '#4f9a45');
    art.fillRect(47, 39, 3, 7, '#5a2a1e');
    art.fillRect(47, 38, 3, 1, CHILI.base);
    art.fillRect(6, 55, 46, 1, LIT.dark);
  },
};

export const paintBurritoBar = (lines: readonly string[]): PixelBuffer =>
  paintEatery(BURRITOS, lines);
export const paintWingShop = (lines: readonly string[]): PixelBuffer => paintEatery(WINGS, lines);
export const paintBurgerStand = (lines: readonly string[]): PixelBuffer =>
  paintEatery(BURGERS, lines);
export const paintMezzeBar = (lines: readonly string[]): PixelBuffer => paintEatery(MEZZE, lines);
export const paintWokHouse = (lines: readonly string[]): PixelBuffer => paintEatery(WOK, lines);
export const paintPhoHouse = (lines: readonly string[]): PixelBuffer => paintEatery(PHO, lines);

// ── Stalls: tacos, Korean street food, mango desserts ───────────────────────

const TACOS: StallLook = {
  awning: { light: '#ff9cc0', base: '#e0457b', dark: '#b02e5c' },
  stripe: '#ffd36a',
  goods: (art, width) => {
    // The spit of al pastor with a pineapple on top, tacos on plates, salsas, limes, the
    // griddle.
    art.fillRect(11, 21, 1, 11, STEEL.dark);
    for (let y = 23; y < 31; y++) {
      const w = 3 + Math.floor((y - 23) / 2);
      art.fillRect(11 - w, y, w * 2 + 1, 1, y % 2 ? '#c4542a' : '#a83e22');
    }
    art.fillEllipse(11.5, 21, 2.5, 2, '#f2c84a');
    art.set(11, 18, '#4f9a45');
    art.set(12, 19, '#4f9a45');
    for (const x of [22, 32]) {
      art.fillRect(x, 30, 9, 2, CREAM.light);
      for (const dx of [0, 4]) {
        art.fillEllipse(x + dx + 2.5, 29, 2.6, 1.8, TORTILLA.base);
        art.set(x + dx + 2, 28, '#c4542a');
        art.set(x + dx + 3, 28, LETTUCE);
      }
    }
    for (const [x, color] of [
      [43, CHILI.base],
      [47, '#4f9a45'],
    ] as const) {
      art.fillRect(x, 24, 3, 7, color);
      art.fillRect(x + 1, 22, 1, 2, CREAM.light);
    }
    art.fillEllipse(53, 30, 1.6, 1.4, '#9ad04a');
    art.fillEllipse(56, 30, 1.6, 1.4, '#9ad04a');
    art.fillRect(width - 22, 27, 14, 4, '#3a3a3e');
    art.fillRect(width - 22, 27, 14, 1, '#5a5a60');
    for (const x of [width - 20, width - 15]) art.fillEllipse(x + 2, 26, 2.5, 1.2, TORTILLA.light);
  },
};

const KOREAN: StallLook = {
  awning: { light: '#8fb0e8', base: '#4a6fb8', dark: '#344f8a' },
  stripe: CREAM.light,
  goods: (art, width) => {
    // A wide pan of tteokbokki, rolls of kimbap sliced, fried chicken, fish cakes on
    // skewers in their broth.
    art.fillEllipse(17, 28, 10, 3, '#3a3a3e');
    art.fillEllipse(17, 28, 8.5, 2, '#d8342a');
    for (const [x, y] of [
      [11, 28],
      [14, 27],
      [17, 28],
      [20, 27],
      [23, 28],
    ] as const) {
      art.fillRect(x, y, 2, 1, '#f7eadf');
    }
    for (let i = 0; i < 5; i++) {
      const x = 30 + i * 4;
      art.fillEllipse(x + 1.5, 29, 1.8, 1.8, '#1e2a22');
      art.set(x + 1, 29, '#f2c84a');
      art.set(x + 2, 29, '#d8642a');
      art.set(x + 1, 28, LETTUCE);
    }
    art.fillRect(51, 26, 10, 6, '#c9a46a');
    for (const [x, y] of [
      [52, 25],
      [55, 24],
      [58, 25],
    ] as const) {
      art.fillEllipse(x + 1.5, y + 1, 2, 1.6, '#c8742a');
    }
    const pot = width - 16;
    art.fillRect(pot, 25, 11, 7, STEEL.base);
    art.fillRect(pot, 25, 2, 7, STEEL.light);
    art.fillRect(pot + 1, 25, 9, 1, BROTH.light);
    for (const dx of [2, 5, 8]) art.fillRect(pot + dx, 20, 1, 5, '#c9a46a');
  },
};

const MANGOES: StallLook = {
  awning: { light: MANGO.light, base: MANGO.base, dark: MANGO.dark },
  stripe: CREAM.light,
  goods: (art, width) => {
    // A big ripe mango, cups of mango sago, mango pancakes, a bowl of cut mango.
    art.fillEllipse(13, 26, 5, 4, (x) =>
      x <= 10 ? MANGO.light : x >= 15 ? MANGO.skin : MANGO.base,
    );
    art.fillRect(14, 21, 3, 2, LEAF.base);
    for (const x of [22, 28, 34]) {
      art.fillRect(x, 25, 5, 6, CREAM.light);
      art.fillRect(x, 26, 5, 4, MANGO.base);
      art.set(x + 1, 27, RICE);
      art.set(x + 3, 28, RICE);
      art.set(x + 2, 29, RICE);
    }
    for (const x of [42, 51]) {
      art.fillRect(x, 30, 8, 2, CREAM.light);
      art.fillEllipse(x + 4, 28, 3.5, 2, '#fbf6ec');
      art.set(x + 4, 28, MANGO.base);
    }
    miniBowl(art, width - 18, 26, '#7ab0d8', MANGO.base);
    art.set(width - 16, 25, MANGO.light);
    art.set(width - 14, 25, MANGO.dark);
  },
};

export const paintTacoStand = (lines: readonly string[]): PixelBuffer =>
  paintStall(TACOS, 5, lines);
export const paintKoreanStall = (lines: readonly string[]): PixelBuffer =>
  paintStall(KOREAN, 5, lines);
export const paintMangoStall = (lines: readonly string[]): PixelBuffer =>
  paintStall(MANGOES, 5, lines);

// ── The dumpling house ──────────────────────────────────────────────────────

/** Where the steamers on a round table are, for their steam. */
export const ROUND_TABLE = { width: 36, height: 30 } as const;

/**
 * The window into the kitchen: behind the glass, cooks in white hats and masks folding
 * dumplings at a steel counter, steamers stacked beside them. 6 tiles; hangs on a wall.
 */
export function paintDumplingWindow(): PixelBuffer {
  const art = new PixelBuffer(94, 30);
  art.fillRect(0, 0, 94, 30, DARK_WOOD.dark);
  art.fillRect(0, 0, 94, 1, DARK_WOOD.light);
  art.fillRect(2, 2, 90, 22, GLASS.base);
  art.fillRect(2, 2, 90, 6, GLASS.light);
  // The cooks.
  for (const x of [22, 47, 72]) {
    art.fillRect(x - 3, 3, 7, 4, CREAM.light);
    art.fillRect(x - 3, 6, 7, 1, CREAM.dark);
    art.fillRect(x - 2, 7, 5, 4, SKIN.base);
    art.set(x - 1, 8, '#2a1c22');
    art.set(x + 1, 8, '#2a1c22');
    art.fillRect(x - 2, 10, 5, 2, '#f7fbfc');
    art.fillRect(x - 4, 12, 9, 7, '#f7fbfc');
    art.fillRect(x - 4, 12, 1, 7, CREAM.dark);
    art.fillRect(x - 6, 15, 3, 2, SKIN.base);
    art.fillRect(x + 4, 15, 3, 2, SKIN.base);
  }
  // The counter, with rows of dumplings on trays.
  art.fillRect(2, 18, 90, 6, STEEL.base);
  art.fillRect(2, 18, 90, 1, STEEL.light);
  for (const x of [14, 39, 64]) {
    art.fillRect(x, 19, 17, 3, STEEL.dark);
    for (let i = 0; i < 5; i++) {
      art.fillEllipse(x + 2 + i * 3.2, 20, 1.4, 1.2, '#fbf3e4');
    }
  }
  // Steamers stacked at either end.
  for (const x of [4, 81]) {
    for (let level = 0; level < 3; level++) {
      const y = 14 - level * 4;
      art.fillRect(x, y, 9, 4, level % 2 ? BAMBOO.base : BAMBOO.light);
      art.fillRect(x, y + 3, 9, 1, BAMBOO.dark);
    }
  }
  art.set(5, 4, GLASS.shine);
  art.set(6, 5, GLASS.shine);
  // The sill.
  art.fillRect(0, 25, 94, 5, WOOD.base);
  art.fillRect(0, 25, 94, 1, WOOD.light);
  art.fillRect(0, 29, 94, 1, WOOD.dark);
  art.outline(OUTLINE);
  return art;
}

/**
 * A round table: a turntable with two bamboo steamers, little dishes of ginger and
 * vinegar, chopsticks, and a chair either side. 2 tiles.
 */
export function paintRoundTable(): PixelBuffer {
  const { width, height } = ROUND_TABLE;
  const art = new PixelBuffer(width, height);
  // Chairs.
  for (const x of [0, 30]) {
    art.fillRect(x, 12, 6, 10, DARK_WOOD.base);
    art.fillRect(x, 12, 6, 1, DARK_WOOD.light);
    art.fillRect(x + 1, 22, 1, 7, DARK_WOOD.dark);
    art.fillRect(x + 4, 22, 1, 7, DARK_WOOD.dark);
  }
  // The table and its pedestal.
  art.fillRect(16, 21, 4, 7, DARK_WOOD.dark);
  art.fillEllipse(18, 28.5, 6, 1.5, DARK_WOOD.dark);
  art.fillEllipse(18, 17, 13, 5.5, (_x, y) => (y >= 20 ? DARK_WOOD.dark : DARK_WOOD.light));
  art.fillEllipse(18, 16, 7, 2.8, DARK_WOOD.base);
  // Two steamers, stacked a little.
  for (const [x, y] of [
    [10, 10],
    [19, 9],
  ] as const) {
    art.fillRect(x, y, 8, 6, BAMBOO.light);
    art.fillRect(x, y + 2, 8, 1, BAMBOO.dark);
    art.fillRect(x, y + 5, 8, 1, BAMBOO.dark);
    art.fillRect(x, y, 8, 1, '#f3dca8');
  }
  // Ginger, vinegar, chopsticks.
  art.fillRect(7, 17, 4, 2, CREAM.light);
  art.fillRect(8, 17, 2, 1, '#f2d48a');
  art.fillRect(25, 18, 4, 2, CREAM.light);
  art.fillRect(26, 18, 2, 1, '#5a2a1e');
  art.fillRect(12, 20, 6, 1, '#c9a46a');
  art.outline(OUTLINE);
  return art;
}

// ── The cheesecake place ────────────────────────────────────────────────────

/** Cheesecakes: the filling, the topping. */
const CHEESECAKES: ReadonlyArray<readonly [string, string]> = [
  ['#f6ead0', '#f6ead0'],
  ['#f6ead0', '#d8342a'],
  ['#7a4a33', '#4a2a1e'],
  ['#f6ead0', '#6a4ab0'],
  ['#dff0b8', '#9ad04a'],
  ['#f3dcae', '#c98a2a'],
];

/**
 * A glass case of cheesecakes on a wooden counter: two shelves of whole cakes, plain,
 * strawberry, chocolate, blueberry, lime and caramel, warm light inside. 4 tiles.
 */
export function paintCheesecakeCase(): PixelBuffer {
  const art = new PixelBuffer(64, 38);
  // The counter.
  art.fillRect(1, 24, 62, 13, DARK_WOOD.base);
  art.fillRect(1, 24, 62, 1, DARK_WOOD.light);
  for (const x of [4, 24, 44]) {
    art.fillRect(x, 27, 16, 8, DARK_WOOD.dark);
    art.fillRect(x, 27, 16, 1, DARK_WOOD.light);
  }
  art.fillRect(1, 36, 62, 2, '#2c1f18');
  // The case.
  art.fillRect(1, 3, 62, 21, GLASS.base);
  art.fillRect(1, 3, 62, 3, LIT.light);
  art.fillRect(1, 2, 62, 1, CREAM.light);
  art.fillRect(1, 14, 62, 1, CREAM.dark);
  art.fillRect(1, 23, 62, 1, CREAM.dark);
  CHEESECAKES.forEach(([filling, topping], i) => {
    const shelf = i < 3 ? 0 : 1;
    const x = 5 + (i % 3) * 20;
    const y = 8 + shelf * 9;
    art.fillRect(x, y, 13, 5, filling);
    art.fillRect(x, y, 13, 1, topping);
    if (topping !== filling) art.fillRect(x + 2, y - 1, 9, 1, topping);
    art.fillRect(x, y + 5, 13, 1, '#a8763e');
    art.fillRect(x + 11, y + 1, 1, 4, CREAM.dark);
  });
  art.set(3, 5, GLASS.shine);
  art.set(4, 6, GLASS.shine);
  art.outline(OUTLINE);
  return art;
}

/**
 * A booth: a tall padded bench behind a table laid with a menu as thick as a book, two
 * glasses and a slice of cheesecake, the front bench below. 3 tiles.
 */
export function paintBooth(): PixelBuffer {
  const art = new PixelBuffer(48, 34);
  const leather = { light: '#b0503e', base: '#8e3a2e', dark: '#6a2a22' };
  // The high back.
  art.fillRect(1, 0, 46, 16, leather.base);
  art.fillRect(1, 0, 46, 2, leather.light);
  for (let x = 6; x < 46; x += 8) {
    art.fillRect(x, 4, 1, 10, leather.dark);
    art.set(x + 4, 8, leather.dark);
  }
  art.fillRect(1, 0, 2, 16, DARK_WOOD.base);
  art.fillRect(45, 0, 2, 16, DARK_WOOD.base);
  // The table.
  art.fillRect(3, 15, 42, 9, DARK_WOOD.light);
  art.fillRect(3, 15, 42, 1, WOOD.light);
  art.fillRect(3, 24, 42, 2, DARK_WOOD.dark);
  art.fillRect(8, 16, 10, 6, '#3a2a24');
  art.fillRect(9, 16, 8, 1, GOLD.dark);
  art.fillRect(8, 21, 10, 1, CREAM.dark);
  for (const x of [22, 27]) {
    art.fillRect(x, 15, 3, 5, '#e8f4f6');
    art.fillRect(x, 17, 3, 3, '#f2c06a');
  }
  art.fillRect(33, 19, 8, 2, CREAM.light);
  art.fillRect(34, 17, 5, 2, '#f6ead0');
  art.fillRect(34, 17, 5, 1, '#d8342a');
  // The front bench.
  art.fillRect(1, 26, 46, 6, leather.base);
  art.fillRect(1, 26, 46, 1, leather.light);
  art.fillRect(1, 32, 46, 2, leather.dark);
  art.outline(OUTLINE);
  return art;
}

// ── The kitchen ─────────────────────────────────────────────────────────────

/** Size of the stove's art: its two pots' steam rises from it. */
export const STOVE_ART = { width: 32, height: 38 } as const;

/**
 * A cooker: a cream range with four burners (a pot simmering on one, a pan on another),
 * knobs and an oven door with a window and a warm light inside. 2 tiles.
 */
export function paintStove(): PixelBuffer {
  const { width, height } = STOVE_ART;
  const art = new PixelBuffer(width, height);
  const ground = height - 1;
  // The range.
  art.fillRect(1, 12, 30, ground - 12 + 1, CREAM.base);
  art.fillRect(1, 12, 2, ground - 12, CREAM.light);
  art.fillRect(29, 12, 2, ground - 12, CREAM.dark);
  art.fillRect(1, 12, 30, 5, STEEL.deep);
  art.fillRect(1, 12, 30, 1, STEEL.dark);
  for (const x of [5, 13, 19, 26]) art.fillEllipse(x, 14.5, 2.4, 1.2, '#2a2a2e');
  for (const x of [5, 11, 17, 23]) art.fillRect(x, 18, 2, 2, STEEL.dark);
  // The oven door.
  art.fillRect(4, 21, 24, 13, CREAM.dark);
  art.fillRect(6, 23, 20, 8, '#3a2a24');
  art.fillRect(7, 24, 18, 6, '#e8a050');
  art.fillRect(7, 24, 18, 2, '#f2c06a');
  art.fillRect(6, 21, 20, 1, STEEL.base);
  art.fillRect(1, ground - 1, 30, 2, STEEL.dark);
  // A red pot with a lid, and a pan with something sizzling.
  art.fillRect(1, 5, 11, 8, RED.base);
  art.fillRect(1, 5, 2, 8, RED.light);
  art.fillRect(10, 5, 2, 8, RED.dark);
  art.fillRect(0, 4, 13, 2, RED.dark);
  art.fillRect(5, 2, 3, 2, STEEL.dark);
  art.fillEllipse(23, 11, 7, 2.2, '#2a2a2e');
  art.fillEllipse(23, 10.5, 5.5, 1.3, '#d8a050');
  art.set(21, 10, '#7cc44f');
  art.set(25, 10, CHILI.base);
  art.fillRect(29, 10, 3, 1, '#2a2a2e');
  art.outline(OUTLINE);
  return art;
}

/**
 * The counter where the cooking happens: cupboards below, a wooden worktop with a
 * chopping board of carrots and spring onions, a knife, and a mixing bowl. 3 tiles.
 */
export function paintKitchenCounter(): PixelBuffer {
  const art = new PixelBuffer(48, 30);
  const ground = 29;
  art.fillRect(1, 12, 46, ground - 12 + 1, CREAM.base);
  for (const x of [3, 18, 33]) {
    art.fillRect(x, 15, 13, 12, CREAM.light);
    art.fillRect(x, 26, 13, 1, CREAM.dark);
    art.fillRect(x + 11, 20, 1, 2, STEEL.dark);
  }
  art.fillRect(1, ground - 1, 46, 2, DARK_WOOD.dark);
  // The worktop.
  art.fillRect(0, 9, 48, 4, WOOD.light);
  art.fillRect(0, 9, 48, 1, CREAM.light);
  art.fillRect(0, 12, 48, 1, WOOD.dark);
  // The chopping board and what's on it.
  art.fillRect(5, 5, 17, 6, BAMBOO.light);
  art.fillRect(5, 10, 17, 1, BAMBOO.dark);
  for (const x of [7, 9, 11]) art.fillEllipse(x, 7, 1, 1, '#f08a2a');
  art.fillRect(14, 6, 6, 1, LETTUCE);
  art.fillRect(15, 7, 5, 1, '#e8f0c0');
  art.fillRect(13, 9, 8, 1, STEEL.light);
  art.fillRect(21, 9, 3, 1, DARK_WOOD.dark);
  // A whole carrot, a bowl.
  art.fillRect(25, 8, 6, 1, '#f08a2a');
  art.fillRect(31, 7, 2, 2, LETTUCE);
  art.fillEllipse(40, 7, 5, 3, STEEL.base);
  art.fillEllipse(40, 6, 4, 1.4, '#f6e8c8');
  art.fillRect(36, 7, 8, 1, STEEL.light);
  art.outline(OUTLINE);
  return art;
}

/** A kitchen sink in the counter: a steel basin, a tall tap, a rack of plates. 2 tiles. */
export function paintKitchenSink(): PixelBuffer {
  const art = new PixelBuffer(32, 30);
  const ground = 29;
  art.fillRect(1, 12, 30, ground - 12 + 1, CREAM.base);
  for (const x of [3, 17]) {
    art.fillRect(x, 15, 12, 12, CREAM.light);
    art.fillRect(x, 26, 12, 1, CREAM.dark);
  }
  art.fillRect(15, 20, 1, 2, STEEL.dark);
  art.fillRect(17, 20, 1, 2, STEEL.dark);
  art.fillRect(1, ground - 1, 30, 2, DARK_WOOD.dark);
  art.fillRect(0, 9, 32, 4, WOOD.light);
  art.fillRect(0, 9, 32, 1, CREAM.light);
  art.fillRect(0, 12, 32, 1, WOOD.dark);
  // The basin and the tap.
  art.fillRect(4, 9, 14, 3, STEEL.dark);
  art.fillRect(5, 10, 12, 1, STEEL.deep);
  art.fillRect(10, 2, 2, 8, STEEL.base);
  art.fillRect(10, 2, 5, 2, STEEL.base);
  art.fillRect(10, 2, 1, 8, STEEL.light);
  // Plates drying in a rack.
  art.fillRect(20, 8, 10, 2, STEEL.dark);
  for (const x of [21, 24, 27]) {
    art.fillRect(x, 2, 2, 7, CREAM.light);
    art.fillRect(x + 1, 2, 1, 7, CREAM.dark);
  }
  art.outline(OUTLINE);
  return art;
}

/**
 * A fridge: cream, a freezer door over the main one, chrome handles, magnets and a
 * note. 1 tile, tall.
 */
export function paintFridge(): PixelBuffer {
  const art = new PixelBuffer(18, 40);
  art.fillRect(1, 1, 16, 38, '#f4f1ea');
  art.fillRect(1, 1, 2, 38, '#ffffff');
  art.fillRect(15, 1, 2, 38, '#d9d4c8');
  art.fillRect(1, 1, 16, 1, '#ffffff');
  art.fillRect(1, 13, 16, 1, '#c9c2b4');
  art.fillRect(13, 5, 1, 6, STEEL.base);
  art.fillRect(13, 16, 1, 10, STEEL.base);
  // Magnets and a shopping list.
  art.fillRect(4, 18, 6, 7, '#fffbe8');
  for (const y of [19, 21, 23]) art.fillRect(5, y, 4, 1, '#9aa1a9');
  art.set(6, 17, RED.base);
  for (const [x, y, color] of [
    [5, 5, PINK.base],
    [9, 7, MINT.base],
    [6, 28, GOLD.base],
    [10, 31, '#7ab0d8'],
  ] as const) {
    art.fillRect(x, y, 2, 2, color);
  }
  art.fillRect(1, 38, 16, 2, STEEL.dark);
  art.outline(OUTLINE);
  return art;
}

/** A rail of pots, pans and spoons, hung on the kitchen wall. 3 tiles; hangs. */
export function paintPotRack(): PixelBuffer {
  const art = new PixelBuffer(46, 20);
  art.fillRect(1, 1, 44, 2, STEEL.dark);
  art.fillRect(1, 1, 44, 1, STEEL.light);
  // A frying pan, a saucepan, a ladle, a whisk, a spatula, a little pot.
  art.fillRect(5, 3, 1, 5, STEEL.dark);
  art.fillEllipse(5.5, 12, 4.5, 4.5, '#2a2a2e');
  art.fillEllipse(5, 11.5, 3, 3, '#4a4a50');
  art.fillRect(14, 3, 1, 4, STEEL.dark);
  art.fillRect(11, 7, 8, 7, '#c8742a');
  art.fillRect(11, 7, 2, 7, '#e8964a');
  art.fillRect(23, 3, 1, 9, STEEL.base);
  art.fillEllipse(23.5, 13, 2.5, 2, STEEL.base);
  art.fillRect(29, 3, 1, 6, STEEL.base);
  art.fillEllipse(29.5, 11, 2, 3, STEEL.light);
  art.fillRect(34, 3, 1, 7, DARK_WOOD.base);
  art.fillRect(33, 10, 3, 4, DARK_WOOD.base);
  art.fillRect(40, 3, 1, 4, STEEL.dark);
  art.fillRect(37, 7, 7, 6, RED.base);
  art.fillRect(37, 7, 2, 6, RED.light);
  art.outline(OUTLINE);
  return art;
}

/**
 * A little kitchen table: a checked cloth, two plates, two glasses and a flower in a
 * jar, a chair either side. 2 tiles.
 */
export function paintKitchenTable(): PixelBuffer {
  const art = new PixelBuffer(40, 32);
  stool(art, 0, 22, '#7ab0d8', '#4a7aa8');
  stool(art, 32, 22, '#7ab0d8', '#4a7aa8');
  // The table, its cloth checked blue and white.
  art.fillRect(10, 22, 2, 9, DARK_WOOD.dark);
  art.fillRect(28, 22, 2, 9, DARK_WOOD.dark);
  for (let y = 12; y < 22; y++) {
    for (let x = 7; x < 33; x++) {
      const check = (Math.floor(x / 3) + Math.floor(y / 3)) % 2 === 0;
      art.set(x, y, y >= 20 ? '#b8cce0' : check ? '#ffffff' : '#9ab8dc');
    }
  }
  miniPlate(art, 10, 14, '#f2895a', '#ffd0b0');
  miniPlate(art, 22, 15, '#7cc44f', '#f2c84a');
  for (const x of [18, 30]) {
    art.fillRect(x, 13, 2, 4, '#e8f4f6');
    art.fillRect(x, 15, 2, 2, '#f2c06a');
  }
  art.fillRect(19, 9, 2, 4, '#c8e0e8');
  art.fillRect(19, 6, 1, 3, LEAF.base);
  art.fillEllipse(20, 5, 1.6, 1.6, PINK.base);
  art.outline(OUTLINE);
  return art;
}
