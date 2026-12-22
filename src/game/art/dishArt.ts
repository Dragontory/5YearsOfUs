import type { DishKind } from '../minigames/meal/dishes';
import { PixelBuffer } from './pixelBuffer';

/**
 * Dishes, painted in code: 16 × 16 pictures of food seen from a little above, for the
 * meal game (and the food on the market's tables). Original pixel art; light from the
 * upper left, as everywhere.
 */

export const DISH_SIZE = 16;
const OUTLINE = '#2a1c22';

const CHINA = { light: '#fffaf2', base: '#f1eadf', dark: '#d3c8b8' };
const STONE = { light: '#6b6366', base: '#4d4649', dark: '#353033' };
const WOOD = { light: '#e2bd86', base: '#c99c62', dark: '#9e7444' };
const RICE = { light: '#ffffff', base: '#f5f1e8', dark: '#ddd6c8' };
const NORI = '#22362c';
const GREEN = { light: '#9fdc6a', base: '#6db446', dark: '#4a8a33' };
const RED = { light: '#f0614f', base: '#d23a2e', dark: '#a52820' };
const GOLD = { light: '#f7c96a', base: '#e0a23e', dark: '#b97a26' };
const PINK = { light: '#ffd1df', base: '#ffadc6', dark: '#e98aa8' };
const BROWN = { light: '#d39a66', base: '#b47a48', dark: '#8a5a34' };

type Painter = (art: PixelBuffer) => void;

/** A bowl seen from a little above: its body, rim and what is in it (`fill`). */
function bowl(
  art: PixelBuffer,
  colors: { light: string; base: string; dark: string },
  fill: string,
  rx = 6.5,
): void {
  const cx = 8;
  art.fillEllipse(cx, 9, rx, 5, (x, y) =>
    y >= 11 || x >= cx + rx - 2 ? colors.dark : colors.base,
  );
  art.fillRect(cx - 3, 13, 6, 1, colors.dark);
  art.fillEllipse(cx, 7, rx, 3, colors.light);
  art.fillEllipse(cx, 7, rx - 1, 2.2, fill);
}

/** A flat plate (an ellipse), its rim catching the light. */
function plate(art: PixelBuffer, rx = 6.5, ry = 3.4, cy = 10): void {
  art.fillEllipse(8, cy + 1, rx, ry, CHINA.dark);
  art.fillEllipse(8, cy, rx, ry, CHINA.light);
  art.fillEllipse(8, cy, rx - 1.5, ry - 1, CHINA.base);
}

function steamlessRamen(art: PixelBuffer): void {
  bowl(art, { light: '#fff6ea', base: '#d9484a', dark: '#a83337' }, '#ecb766');
  // Noodles, a soft egg, pork, nori and scallions.
  for (const [x, y] of [
    [3, 7],
    [5, 8],
    [7, 7],
    [9, 8],
    [11, 7],
  ] as const) {
    art.fillRect(x, y, 2, 1, '#f9e19a');
  }
  art.fillEllipse(5, 6, 1.8, 1.4, RICE.light);
  art.set(5, 6, '#f2a22b');
  art.fillRect(8, 5, 3, 2, BROWN.light);
  art.set(8, 6, BROWN.dark);
  art.fillRect(11, 3, 2, 4, NORI);
  art.set(7, 8, GREEN.base);
  art.set(10, 8, GREEN.light);
  art.set(4, 8, GREEN.base);
}

const PAINTERS: Readonly<Record<DishKind, Painter>> = {
  ramen: steamlessRamen,
  sushi: (art) => {
    // Three pieces on a wooden board: salmon, tuna, egg.
    art.fillRect(1, 9, 14, 3, WOOD.base);
    art.fillRect(1, 9, 14, 1, WOOD.light);
    art.fillRect(2, 12, 2, 2, WOOD.dark);
    art.fillRect(12, 12, 2, 2, WOOD.dark);
    const toppings = [
      ['#f2895a', '#ffd0b0'],
      ['#d33a4c', '#ef7685'],
      ['#f5d24c', '#fbe58f'],
    ] as const;
    toppings.forEach(([base, stripe], i) => {
      const x = 3 + i * 4;
      art.fillRect(x, 7, 3, 2, RICE.base);
      art.fillRect(x - 1, 5, 4, 2, base);
      art.set(x, 5, stripe);
      art.set(x + 2, 6, stripe);
      if (i === 2) art.fillRect(x, 5, 1, 4, NORI);
    });
  },
  dumplings: (art) => {
    // A bamboo steamer with three plump, pleated dumplings.
    art.fillEllipse(8, 11, 7, 3.6, '#9e7a44');
    art.fillEllipse(8, 10, 7, 3.6, '#d8b67c');
    art.fillEllipse(8, 10, 5.8, 2.6, '#7a5a30');
    for (const [x, y] of [
      [5, 8],
      [11, 8],
      [8, 10],
    ] as const) {
      art.fillEllipse(x, y, 2.8, 2.2, '#fbf3e2');
      art.fillRect(x - 2, y + 1, 5, 1, '#e3d1b0');
      art.set(x - 1, y - 2, '#d9c6a2');
      art.set(x, y - 2, '#d9c6a2');
      art.set(x + 1, y - 2, '#d9c6a2');
      art.set(x - 1, y - 1, RICE.light);
    }
  },
  bibimbap: (art) => {
    bowl(art, STONE, RICE.base);
    // Toppings round the bowl, an egg in the middle.
    art.fillRect(3, 6, 2, 2, GREEN.base);
    art.fillRect(5, 5, 2, 1, '#f08a2c');
    art.fillRect(10, 5, 2, 2, BROWN.base);
    art.fillRect(11, 7, 2, 1, '#f3e7a6');
    art.fillRect(4, 8, 2, 1, RED.base);
    art.fillEllipse(8, 7, 1.6, 1.2, '#f6a224');
    art.set(7, 6, '#ffd36a');
  },
  tteokbokki: (art) => {
    plate(art);
    art.fillEllipse(8, 10, 5, 2.2, RED.base);
    for (const [x, y] of [
      [4, 9],
      [7, 10],
      [10, 9],
      [6, 8],
      [9, 11],
    ] as const) {
      art.fillRect(x, y, 3, 1, '#f9e2c9');
      art.set(x + 2, y, RED.light);
    }
    art.set(5, 11, GREEN.base);
    art.set(11, 10, GREEN.light);
    art.set(8, 8, RICE.light);
  },
  'fried-chicken': (art) => {
    // A basket lined with checked paper.
    art.fillRect(2, 9, 12, 5, RED.dark);
    for (let x = 2; x < 14; x += 2) art.fillRect(x, 9, 1, 5, RED.base);
    art.fillRect(2, 9, 12, 1, '#f7e6d8');
    for (const [x, y, rx] of [
      [5, 7, 2.6],
      [9, 6, 2.8],
      [11, 8, 2.2],
      [7, 8, 2.2],
    ] as const) {
      art.fillEllipse(x, y, rx, 2, GOLD.base);
      art.set(Math.round(x - 1), y - 1, GOLD.light);
      art.set(Math.round(x + 1), y + 1, GOLD.dark);
    }
    art.fillRect(12, 4, 1, 3, '#f8f0e0');
  },
  kimbap: (art) => {
    plate(art);
    for (const [x, y] of [
      [4, 9],
      [8, 10],
      [12, 9],
      [6, 7],
      [10, 7],
    ] as const) {
      art.fillEllipse(x, y, 2, 1.6, NORI);
      art.fillEllipse(x, y, 1.3, 1, RICE.base);
      art.set(x, y, ['#f5c542', '#f08a2c', GREEN.base, PINK.base][(x + y) % 4]!);
    }
  },
  onigiri: (art) => {
    plate(art, 6.5, 3, 11);
    // A rice triangle, its corners rounded, a band of nori round its base.
    for (let row = 0; row < 9; row++) {
      const half = Math.min(5, Math.floor(row * 0.7) + 1);
      art.fillRect(8 - half, 3 + row, half * 2, 1, row < 3 ? RICE.light : RICE.base);
    }
    art.fillRect(6, 8, 4, 4, NORI);
    art.set(6, 8, '#30483b');
    art.set(4, 10, RICE.dark);
    art.set(12, 10, RICE.dark);
  },
  curry: (art) => {
    plate(art, 6.5, 3.6, 10);
    art.fillEllipse(5, 9, 3.4, 2.4, RICE.base);
    art.set(4, 8, RICE.light);
    art.fillEllipse(10, 10, 4, 2.2, '#b9772c');
    art.fillRect(9, 9, 2, 1, '#f08a2c');
    art.fillRect(11, 10, 2, 1, '#f3d29a');
    art.set(8, 11, '#f08a2c');
  },
  boba: (art) => {
    // A tall cup of milk tea, pearls at the bottom, a fat striped straw.
    art.fillRect(5, 4, 6, 10, '#c99a6b');
    art.fillRect(5, 4, 1, 10, '#ddb48a');
    art.fillRect(10, 4, 1, 10, '#a97b4f');
    for (const [x, y] of [
      [6, 12],
      [8, 12],
      [9, 11],
      [7, 11],
      [6, 10],
      [9, 13],
    ] as const) {
      art.set(x, y, '#3a2420');
    }
    art.fillRect(4, 3, 8, 1, '#f4f0ea');
    art.fillRect(5, 2, 6, 1, '#fbfaf6');
    art.fillRect(9, 0, 2, 3, '#ff6f91');
    art.set(9, 1, '#ffd1df');
  },
  coffee: (art) => {
    cupAndSaucer(art, '#c4884f', '#f4dcbf');
  },
  matcha: (art) => {
    cupAndSaucer(art, '#7fb24a', '#dff0c0');
  },
  'fruit-tea': (art) => {
    // A tall glass, orange to pink, with ice and a slice on the rim.
    for (let y = 4; y < 14; y++) {
      art.fillRect(5, y, 6, 1, y < 8 ? '#ffb35a' : y < 11 ? '#ff8a6a' : '#ff6f91');
    }
    art.fillRect(5, 4, 1, 10, '#ffd3a0');
    art.fillRect(6, 5, 2, 2, '#fff5ea');
    art.fillRect(8, 8, 2, 2, '#ffe3d6');
    art.fillEllipse(11, 4, 2, 2, '#ffd34d');
    art.set(11, 4, '#fff1a8');
    art.fillRect(7, 1, 1, 4, '#5fb8ff');
  },
  cake: (art) => {
    plate(art, 6.5, 3, 11);
    // A slice: sponge and cream layers, a strawberry on top.
    for (let row = 0; row < 7; row++) {
      const width = 4 + row;
      const color = row % 3 === 2 ? '#f3c87a' : '#fff6ec';
      art.fillRect(3, 5 + row, width, 1, color);
    }
    art.fillRect(3, 5, 4, 1, PINK.light);
    art.fillEllipse(5, 4, 1.8, 1.6, RED.base);
    art.set(4, 3, RED.light);
    art.set(5, 2, GREEN.base);
  },
  mochi: (art) => {
    plate(art, 6.5, 3, 11);
    for (const [x, y, color] of [
      [5, 9, PINK.base],
      [11, 9, '#a9d88a'],
      [8, 7, RICE.light],
    ] as const) {
      art.fillEllipse(x, y, 2.8, 2.4, color);
      art.set(x - 1, y - 1, RICE.light);
      art.set(x + 1, y + 1, '#d9cfc4');
    }
  },
  'ice-cream': (art) => {
    // A cone with two scoops: strawberry and mint.
    for (let row = 0; row < 6; row++) {
      const half = 3 - Math.floor(row / 2);
      art.fillRect(8 - half, 8 + row, half * 2, 1, row % 2 === 0 ? GOLD.base : GOLD.dark);
    }
    art.fillEllipse(8, 7, 3.6, 2.6, '#a9e8c8');
    art.fillEllipse(8, 4, 3, 2.6, PINK.base);
    art.set(7, 3, PINK.light);
    art.set(6, 6, '#d6fbe8');
    art.set(9, 2, RED.base);
  },
  taiyaki: (art) => {
    // A fish-shaped pastry, golden, scales pressed into it.
    art.fillEllipse(7, 8, 5, 3.4, GOLD.base);
    art.fillRect(11, 6, 3, 5, GOLD.base);
    art.fillRect(13, 5, 1, 7, GOLD.dark);
    art.set(4, 7, OUTLINE);
    for (const [x, y] of [
      [6, 9],
      [8, 8],
      [9, 10],
      [7, 7],
    ] as const) {
      art.set(x, y, GOLD.dark);
    }
    art.fillRect(3, 6, 4, 1, GOLD.light);
  },
  bingsu: (art) => {
    bowl(art, CHINA, RICE.light, 6.5);
    // A heap of shaved ice with mango and strawberries.
    art.fillEllipse(8, 5, 5, 3.4, '#f8f6fb');
    art.fillEllipse(8, 4, 3.4, 2.2, RICE.light);
    for (const [x, y, color] of [
      [6, 4, '#ffc23a'],
      [9, 3, RED.base],
      [10, 5, '#ffc23a'],
      [7, 6, RED.base],
    ] as const) {
      art.set(x, y, color);
      art.set(x + 1, y, color);
    }
  },
};

/** A cup on a saucer from a little above: a latte, with a heart drawn in its foam. */
function cupAndSaucer(art: PixelBuffer, drink: string, foam: string): void {
  art.fillEllipse(8, 12, 7, 2.4, CHINA.dark);
  art.fillEllipse(8, 11.5, 6.5, 2, CHINA.base);
  art.fillEllipse(8, 8, 4.6, 4, (x, y) => (x >= 10 || y >= 10 ? CHINA.dark : CHINA.base));
  art.fillRect(12, 7, 2, 3, CHINA.base);
  art.set(13, 8, CHINA.dark);
  art.fillEllipse(8, 6, 4.6, 2, CHINA.light);
  art.fillEllipse(8, 6, 3.6, 1.4, drink);
  art.set(7, 6, foam);
  art.set(9, 6, foam);
  art.set(8, 7, foam);
}

/** A dish, 16 × 16, outlined. */
export function paintDish(kind: DishKind): PixelBuffer {
  const art = new PixelBuffer(DISH_SIZE, DISH_SIZE);
  PAINTERS[kind](art);
  art.outline(OUTLINE);
  return art;
}

// ── On the sushi belt ───────────────────────────────────────────────────────

/** The plates going round the sushi belt: their colors, and what is on them. */
export const SUSHI_PLATES = [
  { plate: '#e8543e', topping: '#f2895a', stripe: '#ffd0b0' },
  { plate: '#3d7fd0', topping: '#d33a4c', stripe: '#ef7685' },
  { plate: '#f0c43c', topping: '#f5d24c', stripe: NORI },
  { plate: '#5bb98a', topping: '#f2895a', stripe: '#ffd0b0' },
  { plate: '#f4f0ea', topping: '#d33a4c', stripe: '#ef7685' },
] as const;

/** A little plate of two pieces, seen from above at an angle. 12 × 7. */
export function paintSushiPlate(look: number): PixelBuffer {
  const { plate: rim, topping, stripe } = SUSHI_PLATES[look % SUSHI_PLATES.length]!;
  const art = new PixelBuffer(12, 7);
  art.fillEllipse(6, 4.5, 5.5, 2.5, rim);
  art.fillEllipse(6, 4, 4.4, 1.6, CHINA.light);
  for (const x of [3, 7]) {
    art.fillRect(x, 3, 3, 2, RICE.base);
    art.fillRect(x, 2, 3, 1, topping);
    art.set(x + 1, 2, stripe);
  }
  art.outline(OUTLINE);
  return art;
}

// ── Steam and smoke ─────────────────────────────────────────────────────────

/** A soft round puff, see-through toward its edge. */
function puff(radius: number, color: string, opacity: number): PixelBuffer {
  const size = radius * 2 + 1;
  const art = new PixelBuffer(size, size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const d = Math.hypot(x - radius, y - radius) / (radius + 0.5);
      if (d >= 1) continue;
      const alpha = Math.round(255 * opacity * (1 - d * d));
      art.set(x, y, `${color}${alpha.toString(16).padStart(2, '0')}`);
    }
  }
  return art;
}

/** A wisp of steam: small and white. */
export function paintSteamPuff(): PixelBuffer {
  return puff(2, '#ffffff', 0.85);
}

/** A puff of smoke from a grill: bigger, grey. */
export function paintSmokePuff(): PixelBuffer {
  return puff(3, '#d8d2d0', 0.7);
}
