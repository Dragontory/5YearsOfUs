import { PixelBuffer } from './pixelBuffer';
import { FONT_HEIGHT, drawTextCentered, textWidth } from './pixelFont';

/**
 * The night market (chapter 10), painted in code: the fittings of three little
 * restaurants (a ramen shop's curtains and steaming pots, a sushi bar's conveyor belt, a
 * Korean barbecue's grill tables), the stalls along the street (boba, sweets, coffee,
 * dumplings, a counter for making a meal), tables to eat at, the market's arch, a wall
 * of food photographs, and the garden gate and lanterns of the way on. Original pixel
 * art; light from the upper left, as everywhere. The palette and the stall are shared
 * with the food places' own art (art/eateryProps.ts).
 */

export const OUTLINE = '#23181f';
export const WOOD = { light: '#c99a6a', base: '#a87a4e', dark: '#7d5634', deep: '#5a3c24' };
export const DARK_WOOD = { light: '#73503a', base: '#573b2b', dark: '#3e2a1e' };
export const CREAM = { light: '#fff8ea', base: '#f3e6cc', dark: '#dccba8' };
export const STEEL = { light: '#dde1e6', base: '#aab1b9', dark: '#737a83', deep: '#50565e' };
export const RED = { light: '#f06a55', base: '#d64534', dark: '#a8302a' };
export const INDIGO = { light: '#5a6eae', base: '#3a4c8e', dark: '#27346a' };
export const PINK = { light: '#ffc6d8', base: '#ff9cb9', dark: '#e0738f' };
export const TEAL = { light: '#9be6da', base: '#55c2b3', dark: '#33968b' };
export const MINT = { light: '#c3ecaa', base: '#88cc70', dark: '#5ea54d' };
export const GOLD = { light: '#ffdb7c', base: '#f2b844', dark: '#c98a22' };
export const LEAF = { light: '#7cc062', base: '#4f9a45', dark: '#36733a' };
export const LIT = { light: '#fff1c4', base: '#ffd78a', dark: '#f0b060' };
export const CHALK = { board: '#2e3b35', light: '#eef0e6', dim: '#9aa79e' };
export const BAMBOO = { light: '#e6c58c', base: '#cfa86a', dark: '#a8824a' };
export const COAL = { glow: '#ffb347', hot: '#ff7a3a', dark: '#3a2a26' };
export const UNLIT = { light: '#d9d2c4', base: '#b9b0a2', dark: '#8f877c' };
export const RICE = '#f7f3ea';

export function line(
  art: PixelBuffer,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  color: string,
): void {
  const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
  for (let i = 0; i <= steps; i++) {
    art.set(
      Math.round(x0 + ((x1 - x0) * i) / steps),
      Math.round(y0 + ((y1 - y0) * i) / steps),
      color,
    );
  }
}

/** A post (or leg), lit on its left. */
export function post(art: PixelBuffer, x: number, top: number, bottom: number, width = 2): void {
  art.fillRect(x, top, width, bottom - top + 1, WOOD.dark);
  art.fillRect(x, top, 1, bottom - top + 1, WOOD.base);
}

// ── Small food on counters and tables ──────────────────────────────────────

/** A bowl seen from above at an angle, 7 wide: rim, then what's in it. */
export function miniBowl(art: PixelBuffer, x: number, y: number, body: string, fill: string): void {
  art.fillRect(x, y + 1, 7, 2, body);
  art.fillRect(x + 1, y + 3, 5, 1, body);
  art.fillRect(x, y, 7, 1, CREAM.light);
  art.fillRect(x + 1, y, 5, 1, fill);
}

/** A plate with something on it, 7 wide. */
export function miniPlate(
  art: PixelBuffer,
  x: number,
  y: number,
  food: string,
  accent?: string,
): void {
  art.fillRect(x, y + 1, 7, 2, CREAM.light);
  art.fillRect(x + 1, y + 2, 5, 1, CREAM.dark);
  art.fillRect(x + 2, y, 3, 2, food);
  if (accent) art.set(x + 3, y, accent);
}

/** A tall cup with a straw (boba), 4 wide. */
export function miniCup(art: PixelBuffer, x: number, y: number, drink: string): void {
  art.fillRect(x, y + 1, 4, 5, drink);
  art.fillRect(x, y + 1, 1, 5, CREAM.light);
  art.set(x + 1, y + 5, '#3a2420');
  art.set(x + 2, y + 4, '#3a2420');
  art.fillRect(x, y, 4, 1, CREAM.light);
  art.fillRect(x + 2, y - 2, 1, 2, PINK.base);
}

/** Chopsticks lying across. */
function chopsticks(art: PixelBuffer, x: number, y: number): void {
  art.fillRect(x, y, 6, 1, WOOD.light);
  art.fillRect(x + 1, y + 1, 6, 1, WOOD.base);
}

/** A round stool seen from above at an angle, 8 wide. */
export function stool(
  art: PixelBuffer,
  x: number,
  y: number,
  cushion: string,
  shade: string,
): void {
  art.fillRect(x + 3, y + 3, 2, 4, STEEL.dark);
  art.fillRect(x + 1, y + 6, 6, 1, STEEL.dark);
  art.fillEllipse(x + 4, y + 2, 4, 2, shade);
  art.fillEllipse(x + 4, y + 1.5, 3.5, 1.6, cushion);
}

// ── Restaurant fronts ───────────────────────────────────────────────────────

/** A shop curtain hanging in a doorway, split into three panels. 2 tiles; hangs. */
export function paintNoren(colors: { light: string; base: string; dark: string }): PixelBuffer {
  const art = new PixelBuffer(32, 14);
  art.fillRect(0, 0, 32, 2, WOOD.deep);
  art.fillRect(0, 0, 32, 1, WOOD.base);
  for (const [x, width] of [
    [1, 9],
    [11, 10],
    [22, 9],
  ] as const) {
    art.fillRect(x, 2, width, 12, colors.base);
    art.fillRect(x, 2, 1, 12, colors.light);
    art.fillRect(x + width - 1, 2, 1, 12, colors.dark);
    art.fillRect(x, 12, width, 2, colors.dark);
  }
  // A white circle across the middle panel, and a wave under it.
  art.fillEllipse(16, 6.5, 3, 3, CREAM.light);
  art.fillEllipse(16, 6.5, 1.6, 1.6, colors.base);
  for (let x = 2; x < 30; x++) {
    if (x === 10 || x === 21) continue;
    art.set(x, 10 + (Math.floor(x / 2) % 2), CREAM.base);
  }
  art.outline(OUTLINE);
  return art;
}

export const NOREN_COLORS = { indigo: INDIGO, red: RED } as const;

/** A wooden sign board hung on a shop front, its name in cream letters. 3 tiles; hangs. */
export function paintShopSign(lines: readonly string[]): PixelBuffer {
  const text = lines[0] ?? '';
  const art = new PixelBuffer(44, 15);
  // A little lamp over it.
  art.fillRect(21, 0, 2, 2, STEEL.dark);
  art.fillRect(19, 2, 6, 1, GOLD.base);
  art.fillRect(1, 3, 42, 12, DARK_WOOD.base);
  art.fillRect(1, 3, 42, 1, DARK_WOOD.light);
  art.fillRect(1, 14, 42, 1, DARK_WOOD.dark);
  art.fillRect(3, 5, 38, 8, DARK_WOOD.dark);
  art.fillRect(3, 5, 38, 1, GOLD.dark);
  drawTextCentered(art, text, 22, 6, CREAM.light);
  art.outline(OUTLINE);
  return art;
}

/** How wide the shop sign's name may be. Tests keep the art in step. */
export const SHOP_SIGN_TEXT_WIDTH = 36;

/** A neon sign: glowing pink letters (one or two lines) on a dark board. 3 tiles; hangs. */
export function paintNeonSign(lines: readonly string[]): PixelBuffer {
  const shown = lines.length > 0 ? lines.slice(0, 2) : [''];
  const step = FONT_HEIGHT + 2;
  const height = 14 + (shown.length - 1) * step;
  const art = new PixelBuffer(44, height);
  art.fillRect(1, 1, 42, height - 1, '#2a2030');
  art.fillRect(1, 1, 42, 1, '#3c3046');
  // The tubes: a soft halo behind bright letters.
  shown.forEach((text, i) => {
    const y = 5 + i * step;
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        if (dx !== 0 || dy !== 0) drawTextCentered(art, text, 22 + dx, y + dy, '#9c3a6a');
      }
    }
  });
  shown.forEach((text, i) => drawTextCentered(art, text, 22, 5 + i * step, '#ffd6ec'));
  // Little hearts either side of the widest line, halfway down.
  const widest = Math.max(...shown.map((text) => textWidth(text)));
  const left = Math.round(22 - widest / 2);
  const top = Math.round(5 + ((shown.length - 1) * step) / 2) + 1;
  for (const x of [left - 6, left + widest + 3]) {
    if (x < 3 || x > 39) continue;
    art.set(x, top, PINK.base);
    art.set(x + 2, top, PINK.base);
    art.fillRect(x, top + 1, 3, 1, PINK.base);
    art.set(x + 1, top + 2, PINK.base);
  }
  art.outline(OUTLINE);
  return art;
}

export const NEON_SIGN_TEXT_WIDTH = 30;

/** A red paper lantern on a cord, gold at top and bottom. 1 tile; hangs. */
export function paintRedLantern(): PixelBuffer {
  const art = new PixelBuffer(10, 16);
  art.fillRect(4, 0, 2, 2, DARK_WOOD.dark);
  art.fillRect(2, 2, 6, 1, GOLD.dark);
  art.fillEllipse(5, 8, 4.5, 5, (x) => (x <= 3 ? RED.light : x >= 7 ? RED.dark : RED.base));
  for (const y of [5, 8, 11]) art.fillRect(1, y, 8, 1, RED.dark);
  art.fillRect(3, 6, 1, 2, LIT.light);
  art.fillRect(2, 13, 6, 1, GOLD.dark);
  art.fillRect(4, 14, 2, 2, GOLD.base);
  art.outline(OUTLINE);
  return art;
}

/** A warmly lit shop window: a plant and a lamp inside. 2 tiles; on the wall. */
export function paintShopWindow(): PixelBuffer {
  const art = new PixelBuffer(28, 18);
  art.fillRect(0, 0, 28, 18, DARK_WOOD.dark);
  art.fillRect(2, 2, 24, 13, LIT.base);
  art.fillRect(2, 2, 24, 4, LIT.light);
  art.fillRect(2, 12, 24, 3, LIT.dark);
  // What's inside, against the light.
  art.fillRect(6, 4, 1, 4, DARK_WOOD.base);
  art.fillRect(4, 8, 5, 2, '#b0743c');
  art.fillRect(19, 9, 4, 4, '#8a6a3a');
  art.fillEllipse(21, 7, 3, 2.4, '#6f8a4a');
  art.fillRect(13, 2, 2, 13, DARK_WOOD.base);
  art.fillRect(2, 8, 24, 1, DARK_WOOD.base);
  art.fillRect(0, 15, 28, 3, WOOD.dark);
  art.fillRect(0, 15, 28, 1, WOOD.base);
  art.outline(OUTLINE);
  return art;
}

/** A chalkboard menu on a little easel, doodles of a bowl and a cup. 1 tile. */
export function paintMenuBoard(): PixelBuffer {
  const art = new PixelBuffer(14, 21);
  line(art, 2, 20, 4, 2, WOOD.dark);
  line(art, 11, 20, 9, 2, WOOD.dark);
  art.fillRect(2, 2, 10, 13, WOOD.base);
  art.fillRect(3, 3, 8, 11, CHALK.board);
  art.fillRect(4, 4, 6, 1, CHALK.light);
  art.fillRect(4, 6, 4, 1, CHALK.dim);
  art.fillRect(4, 8, 5, 1, CHALK.dim);
  art.fillRect(4, 11, 3, 1, CHALK.light);
  art.fillRect(5, 12, 1, 1, CHALK.light);
  art.fillRect(8, 10, 2, 3, PINK.light);
  art.outline(OUTLINE);
  return art;
}

/** A menu of wooden plaques on a rail, hung on a wall. 2 tiles; hangs. */
export function paintWallMenu(): PixelBuffer {
  const art = new PixelBuffer(30, 17);
  art.fillRect(0, 0, 30, 2, DARK_WOOD.base);
  art.fillRect(0, 0, 30, 1, DARK_WOOD.light);
  for (let i = 0; i < 6; i++) {
    const x = 1 + i * 5;
    art.fillRect(x, 3, 4, 14, i % 2 === 0 ? CREAM.base : CREAM.dark);
    art.fillRect(x, 3, 4, 1, CREAM.light);
    for (let y = 5; y < 15; y += 3) art.fillRect(x + 1, y, 2, 1, '#3b2a22');
    art.set(x + 1, 15, RED.base);
  }
  art.outline(OUTLINE);
  return art;
}

// ── The ramen shop ──────────────────────────────────────────────────────────

/** Big stock pots on a steel range, a blue flame under each. 2 tiles. */
export function paintStockPots(): PixelBuffer {
  const art = new PixelBuffer(34, 28);
  // The range.
  art.fillRect(1, 15, 32, 13, STEEL.base);
  art.fillRect(1, 15, 32, 2, STEEL.light);
  art.fillRect(1, 25, 32, 3, STEEL.dark);
  for (const x of [5, 21]) {
    art.fillRect(x, 19, 8, 4, STEEL.deep);
    art.fillRect(x + 1, 20, 6, 2, '#2a2e33');
  }
  // Two pots, lids just off, broth inside.
  for (const x of [3, 18]) {
    art.fillRect(x + 2, 14, 9, 1, '#5fb8ff');
    art.fillRect(x, 4, 13, 11, STEEL.base);
    art.fillRect(x, 4, 2, 11, STEEL.light);
    art.fillRect(x + 10, 4, 3, 11, STEEL.dark);
    art.fillRect(x, 3, 13, 2, STEEL.light);
    art.fillRect(x + 1, 3, 11, 1, '#d9a85a');
    art.fillRect(x - 1, 6, 1, 2, STEEL.dark);
    art.fillRect(x + 13, 6, 1, 2, STEEL.dark);
  }
  art.outline(OUTLINE);
  return art;
}

/** A long wooden counter with three bowls of ramen and chopsticks. 5 tiles. */
export function paintRamenCounter(): PixelBuffer {
  const art = new PixelBuffer(82, 22);
  // The counter: a light top, a panelled front.
  art.fillRect(1, 6, 80, 5, WOOD.light);
  art.fillRect(1, 6, 80, 1, CREAM.base);
  art.fillRect(1, 11, 80, 11, WOOD.base);
  for (let x = 1; x < 81; x += 16) {
    art.fillRect(x + 2, 13, 12, 7, WOOD.dark);
    art.fillRect(x + 2, 13, 12, 1, WOOD.light);
  }
  art.fillRect(1, 20, 80, 2, WOOD.deep);
  // Bowls, chopsticks and a pot of sauce.
  for (const x of [10, 37, 64]) {
    miniBowl(art, x, 3, RED.base, '#ecb766');
    art.set(x + 2, 3, '#fff6ea');
    art.set(x + 4, 3, '#2a3d33');
    chopsticks(art, x + 9, 8);
  }
  art.fillRect(28, 3, 3, 4, '#3b2a22');
  art.fillRect(28, 2, 3, 1, RED.base);
  art.fillRect(55, 4, 3, 3, CREAM.light);
  art.outline(OUTLINE);
  return art;
}

/** A row of round stools along a counter, red cushions on steel legs. 5 tiles. */
export function paintStools(): PixelBuffer {
  const art = new PixelBuffer(80, 9);
  for (let i = 0; i < 5; i++) stool(art, 4 + i * 16, 1, RED.base, RED.dark);
  art.outline(OUTLINE);
  return art;
}

/** A small table for two with two bowls of ramen, a stool on each side. 2 tiles. */
export function paintRamenTable(): PixelBuffer {
  const art = new PixelBuffer(40, 20);
  stool(art, 0, 10, RED.base, RED.dark);
  stool(art, 32, 10, RED.base, RED.dark);
  art.fillRect(9, 5, 22, 7, WOOD.light);
  art.fillRect(9, 5, 22, 1, CREAM.base);
  art.fillRect(9, 12, 22, 3, WOOD.dark);
  art.fillRect(11, 15, 2, 5, WOOD.deep);
  art.fillRect(27, 15, 2, 5, WOOD.deep);
  miniBowl(art, 11, 5, RED.base, '#ecb766');
  miniBowl(art, 22, 5, RED.base, '#ecb766');
  chopsticks(art, 16, 10);
  art.outline(OUTLINE);
  return art;
}

// ── The sushi bar ───────────────────────────────────────────────────────────

/** The sushi belt's oval: where the plates go round (pixels, in the art). */
export const SUSHI_BELT = { width: 128, height: 40, cy: 20, rx: 50, ry: 8 } as const;

/**
 * A conveyor-belt sushi counter, seen from above at an angle: an oval wooden counter
 * round a belt, stools along its front. The plates (scenes/location/Rides.ts) go round
 * the belt, the chef's island (`paintSushiBeltTop`) in the middle over the far ones.
 * 8 tiles, 2 deep.
 */
export function paintSushiBelt(): PixelBuffer {
  const { width, height, cy } = SUSHI_BELT;
  const art = new PixelBuffer(width, height);
  const cx = width / 2;
  // The counter's front, then its top.
  art.fillEllipse(cx, cy + 5, 62, 13, WOOD.dark);
  art.fillEllipse(cx, cy, 62, 13, WOOD.light);
  art.fillEllipse(cx, cy, 60, 11.5, WOOD.base);
  // The belt: a dark band with steel edges.
  art.fillEllipse(cx, cy, 55, 10.5, STEEL.light);
  art.fillEllipse(cx, cy, 54, 9.6, '#4a4f57');
  art.fillEllipse(cx, cy, 46, 6.6, STEEL.light);
  art.fillEllipse(cx, cy, 45, 5.8, CREAM.base);
  for (let x = 12; x < width - 12; x += 6) {
    const dy = 9.6 * Math.sqrt(Math.max(0, 1 - ((x - cx) / 54) ** 2));
    art.set(x, Math.round(cy + dy - 1), '#5d636c');
  }
  // Stools along the front.
  for (let i = 0; i < 6; i++) stool(art, 15 + i * 17, 31, INDIGO.base, INDIGO.dark);
  art.outline(OUTLINE);
  return art;
}

/** The chef's island in the middle of the sushi belt: a fish case, the rice, a lamp. */
export function paintSushiBeltTop(): PixelBuffer {
  const { width, height, cy } = SUSHI_BELT;
  const art = new PixelBuffer(width, height);
  const cx = width / 2;
  // A raised wooden island, with a glass case of fish along it.
  art.fillRect(cx - 40, cy - 6, 80, 9, WOOD.dark);
  art.fillRect(cx - 40, cy - 7, 80, 3, WOOD.light);
  art.fillRect(cx - 30, cy - 13, 60, 6, '#cfe8ee');
  art.fillRect(cx - 30, cy - 13, 60, 1, '#f4fbfd');
  const fish = ['#f2895a', '#d33a4c', '#f5d24c', '#f2895a', '#e9e4dc', '#d33a4c'];
  fish.forEach((color, i) => {
    const x = cx - 27 + i * 9;
    art.fillRect(x, cy - 10, 6, 3, color);
    art.set(x + 1, cy - 10, CREAM.light);
  });
  // A wooden tub of rice and a lamp hanging over the island.
  art.fillEllipse(cx + 34, cy - 7, 4, 2, WOOD.base);
  art.fillEllipse(cx + 34, cy - 8, 3, 1.4, RICE);
  art.fillRect(cx - 2, 0, 1, cy - 19, STEEL.dark);
  art.fillRect(cx - 6, cy - 20, 9, 3, GOLD.base);
  art.fillRect(cx - 5, cy - 17, 7, 1, LIT.light);
  art.outline(OUTLINE);
  return art;
}

/** A hanging scroll with a koi painted on it. 1 tile; hangs. */
export function paintWallScroll(): PixelBuffer {
  const art = new PixelBuffer(12, 24);
  art.fillRect(1, 0, 10, 2, DARK_WOOD.base);
  art.fillRect(2, 2, 8, 19, CREAM.light);
  art.fillRect(2, 2, 8, 1, CREAM.dark);
  // The koi, a ripple.
  art.fillEllipse(6, 10, 2.2, 4, '#f08a3c');
  art.set(5, 9, CREAM.light);
  art.fillRect(5, 14, 3, 2, '#f08a3c');
  art.set(7, 8, RED.base);
  line(art, 3, 18, 8, 18, '#7ab8d8');
  art.fillRect(1, 21, 10, 2, DARK_WOOD.base);
  art.fillRect(5, 23, 2, 1, RED.base);
  art.outline(OUTLINE);
  return art;
}

/** A little host stand with a waving lucky cat on top. 1 tile. */
export function paintHostStand(): PixelBuffer {
  const art = new PixelBuffer(16, 25);
  art.fillRect(2, 11, 12, 14, DARK_WOOD.base);
  art.fillRect(2, 11, 12, 2, DARK_WOOD.light);
  art.fillRect(4, 15, 8, 7, DARK_WOOD.dark);
  // The cat: white, a red collar and a gold coin, one paw raised.
  art.fillRect(4, 5, 8, 6, CREAM.light);
  art.fillRect(5, 2, 6, 4, CREAM.light);
  art.set(5, 1, CREAM.light);
  art.set(10, 1, CREAM.light);
  art.set(6, 3, '#2a1c22');
  art.set(9, 3, '#2a1c22');
  art.fillRect(12, 2, 2, 4, CREAM.light);
  art.fillRect(5, 6, 6, 1, RED.base);
  art.fillRect(7, 7, 2, 2, GOLD.base);
  art.set(6, 9, CREAM.dark);
  art.outline(OUTLINE);
  return art;
}

// ── The Korean barbecue ─────────────────────────────────────────────────────

/**
 * A barbecue table: a round grill set in the middle with glowing coals, meat on it,
 * little side dishes round it, a stool each side and a steel hood hanging over it.
 * 2 tiles.
 */
export function paintBbqTable(): PixelBuffer {
  const art = new PixelBuffer(40, 44);
  // The hood and its pipe up to the ceiling.
  art.fillRect(18, 0, 4, 9, STEEL.base);
  art.fillRect(18, 0, 1, 9, STEEL.light);
  art.fillEllipse(20, 11, 7, 3, STEEL.base);
  art.fillRect(13, 9, 14, 2, STEEL.light);
  art.fillRect(14, 13, 12, 1, STEEL.dark);
  // Stools.
  stool(art, 0, 34, RED.base, RED.dark);
  stool(art, 32, 34, RED.base, RED.dark);
  // The table.
  art.fillRect(8, 26, 24, 8, DARK_WOOD.light);
  art.fillRect(8, 26, 24, 1, WOOD.light);
  art.fillRect(8, 34, 24, 4, DARK_WOOD.dark);
  art.fillRect(10, 38, 2, 6, DARK_WOOD.dark);
  art.fillRect(28, 38, 2, 6, DARK_WOOD.dark);
  // The grill: a steel ring, a grate over red coals, slices of meat.
  art.fillEllipse(20, 29, 7, 3.4, STEEL.dark);
  art.fillEllipse(20, 29, 6, 2.6, COAL.dark);
  for (const [x, y] of [
    [16, 29],
    [19, 28],
    [22, 30],
    [24, 28],
  ] as const) {
    art.set(x, y, COAL.hot);
    art.set(x + 1, y, COAL.glow);
  }
  for (let x = 15; x <= 25; x += 2) art.fillRect(x, 27, 1, 5, STEEL.base);
  art.fillRect(16, 28, 3, 1, '#c25a4a');
  art.fillRect(21, 30, 3, 1, '#c25a4a');
  // Side dishes: kimchi, greens, sprouts, sauce.
  for (const [x, y, color] of [
    [10, 27, '#e0563c'],
    [10, 31, MINT.base],
    [28, 27, '#f3e7a6'],
    [28, 31, '#8a4a2a'],
  ] as const) {
    art.fillRect(x, y, 3, 2, CREAM.light);
    art.fillRect(x, y, 3, 1, color);
  }
  art.outline(OUTLINE);
  return art;
}

/** Three glazed earthenware jars of kimchi, lids on. 2 tiles. */
export function paintKimchiJars(): PixelBuffer {
  const art = new PixelBuffer(34, 20);
  const glaze = { light: '#8a5a3c', base: '#6a4029', dark: '#4c2c1c' };
  for (const [cx, rx, ry, top] of [
    [8, 6, 7, 6],
    [20, 7, 8, 3],
    [29, 4.5, 5, 10],
  ] as const) {
    art.fillEllipse(cx, top + ry, rx, ry, (x) =>
      x < cx - rx / 3 ? glaze.light : x > cx + rx / 3 ? glaze.dark : glaze.base,
    );
    art.fillEllipse(cx, top + 1, rx * 0.6, 1.6, glaze.dark);
    art.fillRect(Math.round(cx - 1), top - 1, 2, 2, glaze.base);
    art.set(Math.round(cx - rx / 2), top + ry - 2, '#b48a6a');
  }
  art.fillRect(1, 19, 32, 1, glaze.dark);
  art.outline(OUTLINE);
  return art;
}

// ── Stalls along the street ─────────────────────────────────────────────────

export interface StallLook {
  readonly awning: { readonly light: string; readonly base: string; readonly dark: string };
  readonly stripe: string;
  /** The goods on (and behind) the counter. */
  readonly goods: (art: PixelBuffer, width: number) => void;
}

/** Room on a stall's sign for its name, by width in tiles. Tests keep the art in step. */
export const STALL_SIGN_TEXT_WIDTH = { 4: 50, 5: 66 } as const;

/**
 * A market stall facing the street: its name on a board on top, a striped awning with a
 * scalloped edge, goods on a wooden counter, and a string of bulbs along the awning.
 * 4 or 5 tiles wide, 2 deep.
 */
export function paintStall(look: StallLook, tiles: 4 | 5, lines: readonly string[]): PixelBuffer {
  const width = tiles * 16 + 2;
  const art = new PixelBuffer(width, 54);
  const ground = 53;
  // Inside, in shadow, and the posts.
  art.fillRect(3, 18, width - 6, 14, DARK_WOOD.dark);
  art.fillRect(3, 18, width - 6, 2, '#2c1f18');
  post(art, 2, 14, ground);
  post(art, width - 4, 14, ground);
  // The counter.
  art.fillRect(1, 32, width - 2, 3, WOOD.light);
  art.fillRect(1, 32, width - 2, 1, CREAM.base);
  art.fillRect(1, 35, width - 2, ground - 35 + 1, WOOD.base);
  for (let x = 4; x < width - 6; x += 10) {
    art.fillRect(x, 38, 8, 12, WOOD.dark);
    art.fillRect(x, 38, 8, 1, WOOD.light);
  }
  art.fillRect(1, ground - 1, width - 2, 2, WOOD.deep);
  // The awning, striped, scalloped.
  const { awning, stripe } = look;
  for (let y = 9; y < 18; y++) {
    for (let x = 0; x < width; x++) {
      const on = Math.floor(x / 6) % 2 === 0;
      const shade = y >= 16;
      art.set(x, y, on ? (shade ? awning.dark : awning.base) : shade ? '#d9cfc0' : stripe);
    }
  }
  art.fillRect(0, 9, width, 1, awning.light);
  for (let x = 0; x < width; x += 6) {
    const on = Math.floor(x / 6) % 2 === 0;
    art.fillRect(x + 1, 18, 4, 1, on ? awning.dark : '#d9cfc0');
  }
  // Bulbs along its edge.
  for (let x = 4; x < width - 2; x += 8) art.set(x, 19, LIT.light);
  // The name board on top.
  const text = lines[0] ?? '';
  art.fillRect(6, 0, width - 12, 9, CREAM.light);
  art.fillRect(6, 8, width - 12, 1, CREAM.dark);
  art.fillRect(7, 1, width - 14, 7, awning.dark);
  drawTextCentered(art, text, width / 2, 2, CREAM.light);
  look.goods(art, width);
  art.outline(OUTLINE);
  return art;
}

const BOBA: StallLook = {
  awning: TEAL,
  stripe: CREAM.light,
  goods: (art, width) => {
    // A menu of drinks under the awning, cups on the counter, a jar of pearls.
    art.fillRect(8, 21, 20, 8, CHALK.board);
    for (const [i, color] of ['#c99a6b', PINK.base, MINT.base, GOLD.base].entries()) {
      art.fillRect(10 + i * 5, 23, 3, 4, color);
    }
    for (const [i, color] of ['#c99a6b', PINK.base, MINT.base, '#ffb35a'].entries()) {
      miniCup(art, 31 + i * 5, 26, color);
    }
    art.fillRect(width - 14, 24, 7, 8, '#e8f4f6');
    art.fillRect(width - 13, 28, 5, 3, '#3a2420');
    art.fillRect(width - 14, 23, 7, 1, STEEL.base);
  },
};

const SWEETS: StallLook = {
  awning: PINK,
  stripe: CREAM.light,
  goods: (art, width) => {
    // A glass case of cakes, mochi on a stand.
    art.fillRect(6, 23, width - 20, 9, '#e8f4f6');
    art.fillRect(6, 23, width - 20, 1, '#ffffff');
    for (const [i, [cake, top]] of (
      [
        [CREAM.light, RED.base],
        ['#7a4a33', PINK.light],
        [PINK.base, CREAM.light],
        [MINT.light, RED.base],
        [GOLD.light, '#7a4a33'],
      ] as const
    ).entries()) {
      const x = 8 + i * 8;
      art.fillRect(x, 27, 6, 4, cake);
      art.fillRect(x, 26, 6, 1, top);
      art.set(x + 2, 25, RED.base);
    }
    const x = width - 12;
    art.fillRect(x, 30, 8, 1, STEEL.base);
    art.fillRect(x + 3, 28, 2, 2, STEEL.base);
    for (const [i, color] of [PINK.base, RICE, MINT.base].entries()) {
      art.fillEllipse(x + 1 + i * 3, 27, 1.5, 1.4, color);
    }
  },
};

const COFFEE: StallLook = {
  awning: { light: '#7fb48a', base: '#4f8a5e', dark: '#386b47' },
  stripe: CREAM.light,
  goods: (art, width) => {
    // An espresso machine, cups in a stack, pastries in a basket.
    art.fillRect(9, 21, 18, 11, STEEL.base);
    art.fillRect(9, 21, 18, 2, STEEL.light);
    art.fillRect(11, 25, 3, 3, STEEL.deep);
    art.fillRect(21, 25, 3, 3, STEEL.deep);
    art.fillRect(16, 23, 3, 2, RED.base);
    art.fillRect(12, 29, 2, 2, CREAM.light);
    art.fillRect(22, 29, 2, 2, CREAM.light);
    for (let i = 0; i < 4; i++)
      art.fillRect(32, 30 - i * 2, 5, 2, i % 2 ? CREAM.dark : CREAM.light);
    art.fillRect(width - 22, 28, 12, 4, BAMBOO.base);
    for (let i = 0; i < 3; i++) art.fillEllipse(width - 19 + i * 3.5, 27, 2, 1.4, GOLD.base);
  },
};

const DUMPLINGS: StallLook = {
  awning: RED,
  stripe: GOLD.light,
  goods: (art, width) => {
    // Bamboo steamers stacked high, a pot of soup.
    for (const x of [7, 21, width - 18]) {
      for (let level = 0; level < 3; level++) {
        const y = 28 - level * 4;
        art.fillRect(x, y, 12, 4, level % 2 ? BAMBOO.base : BAMBOO.light);
        art.fillRect(x, y + 3, 12, 1, BAMBOO.dark);
      }
      art.fillRect(x + 1, 20, 10, 1, BAMBOO.light);
    }
    art.fillRect(36, 26, 10, 6, STEEL.base);
    art.fillRect(36, 25, 10, 1, '#d9a85a');
    art.fillRect(36, 26, 2, 6, STEEL.light);
  },
};

const MEALS: StallLook = {
  awning: { light: '#ffcf8a', base: '#f59a3c', dark: '#c9732a' },
  stripe: CREAM.light,
  goods: (art) => {
    // Trays ready, and a row of dishes to choose from.
    for (const x of [8, 24, 40, 56]) {
      art.fillRect(x, 29, 12, 3, '#b56a3a');
      art.fillRect(x, 29, 12, 1, '#d4895a');
    }
    miniBowl(art, 9, 22, RED.base, '#ecb766');
    miniPlate(art, 18, 23, '#f2895a', '#ffd0b0');
    miniBowl(art, 28, 22, '#4d4649', '#f08a2c');
    miniPlate(art, 37, 23, '#e0563c');
    miniCup(art, 48, 22, '#c99a6b');
    miniCup(art, 54, 22, MINT.base);
    miniPlate(art, 62, 23, PINK.base, RED.base);
    miniPlate(art, 71, 23, GOLD.base);
  },
};

export const paintBobaStall = (lines: readonly string[]): PixelBuffer => paintStall(BOBA, 4, lines);
export const paintSweetsStall = (lines: readonly string[]): PixelBuffer =>
  paintStall(SWEETS, 4, lines);
export const paintCoffeeStall = (lines: readonly string[]): PixelBuffer =>
  paintStall(COFFEE, 4, lines);
export const paintDumplingStall = (lines: readonly string[]): PixelBuffer =>
  paintStall(DUMPLINGS, 4, lines);
export const paintMealCounter = (lines: readonly string[]): PixelBuffer =>
  paintStall(MEALS, 5, lines);

/** A charcoal grill on legs with skewers over glowing coals, under a little roof. 2 tiles. */
export function paintSkewerGrill(): PixelBuffer {
  const art = new PixelBuffer(36, 30);
  // The roof on two poles.
  art.fillRect(1, 0, 34, 4, RED.base);
  art.fillRect(1, 0, 34, 1, RED.light);
  art.fillRect(1, 4, 34, 1, RED.dark);
  post(art, 3, 5, 29, 1);
  post(art, 32, 5, 29, 1);
  // The grill box, coals, skewers.
  art.fillRect(4, 16, 28, 7, STEEL.deep);
  art.fillRect(4, 16, 28, 1, STEEL.base);
  art.fillRect(5, 17, 26, 2, COAL.dark);
  for (let x = 6; x < 30; x += 3) art.set(x, 17 + (x % 2), x % 6 === 0 ? COAL.glow : COAL.hot);
  for (let x = 7; x < 30; x += 4) {
    art.fillRect(x, 13, 1, 5, WOOD.light);
    art.fillRect(x - 1, 14, 3, 2, '#b8573a');
  }
  art.fillRect(6, 23, 2, 7, STEEL.dark);
  art.fillRect(28, 23, 2, 7, STEEL.dark);
  art.outline(OUTLINE);
  return art;
}

// ── Tables, the arch, the gallery ───────────────────────────────────────────

/** A little round table on the street with two stools: bowls and cups, or drinks. 2 tiles. */
export function paintMarketTable(set: 'food' | 'drinks'): PixelBuffer {
  const art = new PixelBuffer(40, 22);
  stool(art, 0, 12, GOLD.base, GOLD.dark);
  stool(art, 32, 12, GOLD.base, GOLD.dark);
  art.fillRect(19, 12, 2, 9, STEEL.dark);
  art.fillRect(15, 20, 10, 2, STEEL.dark);
  art.fillEllipse(20, 9, 12, 4, WOOD.dark);
  art.fillEllipse(20, 8, 12, 4, WOOD.light);
  if (set === 'food') {
    miniBowl(art, 10, 5, RED.base, '#ecb766');
    miniPlate(art, 23, 6, '#e0563c');
    chopsticks(art, 15, 10);
  } else {
    miniCup(art, 12, 4, '#c99a6b');
    miniCup(art, 18, 4, PINK.base);
    miniPlate(art, 24, 6, PINK.base, RED.base);
  }
  art.outline(OUTLINE);
  return art;
}

/** Room on the arch's board for each line of its name. Tests keep the art in step. */
export const ARCH_TEXT_WIDTH = 40;

/**
 * The market's gateway: two red posts, a beam with the name on a board, a little tiled
 * roof, red lanterns hanging under it. Walked under. 6 tiles.
 */
export function paintMarketArch(lines: readonly string[]): PixelBuffer {
  const art = new PixelBuffer(100, 66);
  const ground = 65;
  for (const x of [8, 88]) {
    art.fillRect(x, 14, 5, ground - 14 + 1, RED.base);
    art.fillRect(x, 14, 1, ground - 14 + 1, RED.light);
    art.fillRect(x + 4, 14, 1, ground - 14 + 1, RED.dark);
    art.fillRect(x - 1, ground - 3, 7, 4, '#3a2e2a');
  }
  // The roof: dark tiles, its ends turned up.
  art.fillRect(2, 5, 96, 6, '#3c3640');
  for (let x = 2; x < 98; x += 4) art.fillRect(x, 5, 1, 6, '#4e4754');
  art.fillRect(2, 4, 96, 1, '#5c5462');
  art.fillRect(0, 2, 4, 3, '#3c3640');
  art.fillRect(96, 2, 4, 3, '#3c3640');
  art.fillRect(4, 11, 92, 4, RED.base);
  art.fillRect(4, 11, 92, 1, RED.light);
  // The name board.
  const shown = lines.slice(0, 2);
  const boardHeight = shown.length > 1 ? 15 : 9;
  art.fillRect(28, 15, 44, boardHeight, GOLD.base);
  art.fillRect(29, 16, 42, boardHeight - 2, '#2a2030');
  shown.forEach((text, i) =>
    drawTextCentered(art, text, 50, 17 + i * (FONT_HEIGHT + 1), GOLD.light),
  );
  // Lanterns either side of the board.
  for (const x of [20, 80]) {
    art.fillRect(x, 15, 1, 4, DARK_WOOD.dark);
    art.fillEllipse(x, 23, 4, 4.5, (px) =>
      px <= x - 2 ? RED.light : px >= x + 2 ? RED.dark : RED.base,
    );
    art.fillRect(x - 2, 18, 5, 1, GOLD.dark);
    art.fillRect(x - 2, 27, 5, 1, GOLD.dark);
    art.fillRect(x, 28, 1, 2, GOLD.base);
  }
  art.outline(OUTLINE);
  return art;
}

/** Room on the gallery's board for its title. Tests keep the art in step. */
export const GALLERY_TEXT_WIDTH = 60;

/** The colors of the little pictures in the gallery's frames (food, seen small). */
const PICTURES = [
  ['#ecb766', RED.base],
  ['#f2895a', CREAM.light],
  [PINK.base, CREAM.light],
  ['#c99a6b', '#3a2420'],
  [MINT.base, '#f08a2c'],
  [GOLD.base, RED.base],
  ['#e0563c', CREAM.light],
  ['#7a4a33', PINK.light],
] as const;

/**
 * A wall of food photographs: a wooden frame on two posts holding eight framed pictures,
 * its title on a board on top, bulbs strung across. Its photos open in the gallery.
 * 6 tiles.
 */
export function paintGalleryWall(lines: readonly string[]): PixelBuffer {
  const art = new PixelBuffer(98, 60);
  const ground = 59;
  post(art, 4, 6, ground, 3);
  post(art, 91, 6, ground, 3);
  // The board.
  art.fillRect(6, 12, 86, 40, WOOD.base);
  art.fillRect(6, 12, 86, 2, WOOD.light);
  art.fillRect(8, 15, 82, 35, '#e9d8bc');
  art.fillRect(8, 49, 82, 1, WOOD.dark);
  art.fillRect(6, 52, 86, 3, WOOD.dark);
  // Eight framed pictures, two rows, a little crooked.
  PICTURES.forEach(([food, plate], i) => {
    const column = i % 4;
    const row = Math.floor(i / 4);
    const x = 13 + column * 19 + (row === 1 ? 4 : 0);
    const y = 18 + row * 16 + (column % 2);
    art.fillRect(x, y, 15, 12, i % 3 === 0 ? CREAM.light : i % 3 === 1 ? WOOD.light : '#2f2a30');
    art.fillRect(x + 2, y + 2, 11, 8, '#f4d9b4');
    art.fillEllipse(x + 7, y + 7, 4, 2, plate);
    art.fillEllipse(x + 7, y + 6, 2.6, 1.4, food);
    art.set(x + 7, y, RED.base);
  });
  // The title board, and bulbs strung across the top.
  const text = lines[0] ?? '';
  art.fillRect(24, 0, 50, 10, DARK_WOOD.base);
  art.fillRect(25, 1, 48, 8, DARK_WOOD.dark);
  drawTextCentered(art, text, 49, 3, CREAM.light);
  for (let x = 7; x < 92; x++) {
    const sag = Math.round(Math.sin(((x - 7) / 85) * Math.PI) * 3);
    if (x < 24 || x > 73) art.set(x, 11 + sag - 3, STEEL.deep);
  }
  for (const x of [11, 17, 80, 86]) art.fillRect(x, 10, 2, 2, LIT.light);
  art.outline(OUTLINE);
  return art;
}

// ── The way on ──────────────────────────────────────────────────────────────

/**
 * The garden gate: an arbor of vines and little flowers over a path, fairy lights along
 * its arch, dark until the way on opens. Walked under. 3 tiles.
 */
export function paintGardenGate(lit: boolean): PixelBuffer {
  const art = new PixelBuffer(54, 62);
  const ground = 61;
  for (const x of [5, 46]) {
    art.fillRect(x, 16, 4, ground - 16 + 1, WOOD.base);
    art.fillRect(x, 16, 1, ground - 16 + 1, WOOD.light);
    art.fillRect(x + 3, 16, 1, ground - 16 + 1, WOOD.dark);
  }
  // The arch of greenery.
  for (let x = 2; x < 52; x++) {
    const t = (x - 27) / 25;
    const top = Math.round(4 + 12 * t * t);
    art.fillRect(x, top, 1, 8, LEAF.base);
    art.set(x, top, LEAF.light);
    art.set(x, top + 7, LEAF.dark);
  }
  // Vines down the posts.
  for (let y = 18; y < ground - 4; y += 3) {
    art.fillRect(3 + (y % 2), y, 3, 2, LEAF.base);
    art.fillRect(47 + (y % 2), y, 3, 2, LEAF.base);
  }
  // Flowers, and the fairy lights along the arch.
  for (const [x, color] of [
    [8, PINK.base],
    [16, CREAM.light],
    [27, PINK.light],
    [38, CREAM.light],
    [45, PINK.base],
  ] as const) {
    const t = (x - 27) / 25;
    art.fillRect(x, Math.round(5 + 12 * t * t), 2, 2, color);
  }
  for (const x of GATE_LIGHTS) {
    const t = (x - 27) / 25;
    art.fillRect(x, Math.round(9 + 12 * t * t), 1, 2, lit ? LIT.light : UNLIT.dark);
  }
  art.outline(OUTLINE);
  return art;
}

/** Where the gate's fairy lights are, across the art (they glow once it opens). */
export const GATE_LIGHTS = [5, 11, 18, 24, 30, 36, 43, 49] as const;
export const GATE_ART = { width: 54, height: 62 } as const;

/** A garden lantern on a short post: paper panels under a little roof, dark until lit. */
export function paintPathLantern(lit: boolean): PixelBuffer {
  const art = new PixelBuffer(12, 26);
  const ground = 25;
  post(art, 5, 12, ground);
  art.fillRect(3, ground - 1, 6, 2, WOOD.deep);
  // The roof, the lantern box.
  art.fillRect(1, 1, 10, 2, DARK_WOOD.base);
  art.fillRect(3, 0, 6, 1, DARK_WOOD.light);
  const paper = lit ? LIT : UNLIT;
  art.fillRect(2, 3, 8, 9, paper.base);
  art.fillRect(2, 3, 2, 9, paper.light);
  art.fillRect(8, 3, 2, 9, paper.dark);
  art.fillRect(2, 7, 8, 1, DARK_WOOD.base);
  art.fillRect(5, 3, 1, 9, DARK_WOOD.base);
  art.fillRect(2, 12, 8, 1, DARK_WOOD.dark);
  art.outline(OUTLINE);
  return art;
}
