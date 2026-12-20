import { createRng, randomInt } from '../utils/random';
import { FOLIAGE } from './parkProps';
import { PixelBuffer } from './pixelBuffer';

/**
 * Art laid over the park's ground (see maps/decals.ts): the footbridge, fallen leaves,
 * lily pads and little flowers.
 */

const WOOD = { light: '#d8a66d', base: '#b9804d', dark: '#8d5d37', deep: '#664228' };
const LEAF_COLORS = ['#e88a35', '#f2b844', '#c9532f', '#a86a36', '#d99a3e'] as const;

/** Width of the deck's walkway (2 tiles), and of each side rail. */
export const FOOTBRIDGE = { deck: 32, rail: 4, overhang: 6, span: 48 } as const;

/**
 * A wooden footbridge crossing water from top to bottom: a plank deck 2 tiles wide
 * between two side rails with posts, reaching a little onto each bank, with its shadow
 * on the water. Placed on the top-left bridge tile of a 2 × 3 crossing.
 */
export function paintFootbridge(): PixelBuffer {
  const { deck, rail, overhang, span } = FOOTBRIDGE;
  const width = deck + rail * 2 + 3;
  const height = span + overhang * 2;
  const art = new PixelBuffer(width, height);
  // Shadow on the water to the right and below (the sun is upper left).
  art.fillRect(rail * 2 + deck - 1, overhang + 2, 4, span - 2, '#123a5270');
  art.fillRect(rail + 2, overhang + span - 1, deck + rail, 2, '#123a5250');
  // Deck: planks across the way, with gaps.
  for (let y = 0; y < height; y++) {
    const plank = y % 4;
    const color = plank === 3 ? WOOD.deep : plank === 0 ? WOOD.light : WOOD.base;
    art.fillRect(rail, y, deck, 1, color);
  }
  // Worn middle and the odd darker plank.
  for (let y = 1; y < height; y += 4) {
    if ((y * 7) % 5 === 0) art.fillRect(rail, y, deck, 2, WOOD.dark);
  }
  // Rails: a beam along each side, with posts every so often.
  for (const x of [0, rail + deck]) {
    art.fillRect(x, 0, rail, height, WOOD.dark);
    art.fillRect(x, 0, 1, height, WOOD.base);
    art.fillRect(x + rail - 1, 0, 1, height, WOOD.deep);
    for (let y = 0; y < height; y += 14) {
      art.fillRect(x, y, rail, 4, WOOD.base);
      art.fillRect(x, y, rail, 1, WOOD.light);
      art.fillRect(x, y + 3, rail, 1, WOOD.deep);
    }
    art.fillRect(x, height - 4, rail, 4, WOOD.base);
    art.fillRect(x, height - 4, rail, 1, WOOD.light);
  }
  return art;
}

/** A scatter of fallen leaves on the grass. */
export function paintFallenLeaves(): PixelBuffer {
  const art = new PixelBuffer(34, 24);
  const rng = createRng(311);
  for (let i = 0; i < 16; i++) {
    const x = randomInt(rng, 1, 31);
    const y = randomInt(rng, 1, 22);
    const color = LEAF_COLORS[randomInt(rng, 0, LEAF_COLORS.length)] ?? '#e88a35';
    art.set(x, y, color);
    art.set(x + 1, y, color);
    if (rng() < 0.6) art.set(x, y + 1, color);
    if (rng() < 0.4) art.set(x + 1, y - 1, '#7a4a2a');
  }
  return art;
}

/** Lily pads on the water, one with a pink flower. */
export function paintLilyPads(): PixelBuffer {
  const art = new PixelBuffer(32, 20);
  const pads: ReadonlyArray<readonly [number, number, number]> = [
    [6, 6, 4.5],
    [19, 4, 3.5],
    [14, 13, 4],
    [26, 14, 3],
  ];
  for (const [cx, cy, r] of pads) {
    art.fillEllipse(cx, cy, r, r * 0.62, (x, y) => {
      // A notch toward the lower right.
      if (x + 0.5 > cx && y + 0.5 > cy && Math.abs(x + 0.5 - cx - (y + 0.5 - cy) * 1.6) < 1) {
        return null;
      }
      return y + 0.5 < cy - r * 0.25 ? '#86bf5e' : '#5d9a48';
    });
    art.set(Math.round(cx - r * 0.4), Math.round(cy - r * 0.3), '#a6d77a');
  }
  // The flower.
  art.fillRect(5, 4, 3, 2, '#f3a9c4');
  art.set(6, 3, '#fbd3e1');
  art.set(6, 5, '#f4e27a');
  return art;
}

/** Little flowers in the grass. */
export function paintWildflowerPatch(): PixelBuffer {
  const art = new PixelBuffer(32, 18);
  const rng = createRng(312);
  const colors = ['#f6f2e8', '#f4cf45', '#a786d6', '#f19ab4', '#f6f2e8'];
  for (let i = 0; i < 15; i++) {
    const x = randomInt(rng, 1, 31);
    const y = randomInt(rng, 1, 16);
    art.set(x, y + 1, FOLIAGE.oak.dark);
    art.set(x, y, colors[randomInt(rng, 0, colors.length)] ?? '#f6f2e8');
  }
  return art;
}
