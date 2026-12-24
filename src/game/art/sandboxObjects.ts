import { createRng, type Rng } from '../utils/random';
import { PixelBuffer } from './pixelBuffer';
import { parsePixelGrid } from './pixelGrid';

/**
 * Procedurally painted props for the development sandbox: they exist to test collision
 * and depth sorting. Chapter environments get their own art from Iteration 8.
 */

const OUTLINE = '#22161f';
const LEAVES = { highlight: '#a9d67a', light: '#7fbd5c', base: '#5d9a49', dark: '#3f7440' };
const BARK = { light: '#9a6b4b', base: '#7a5238', dark: '#583a2b' };
const STONE = { highlight: '#d9d4cf', light: '#b9b2ad', base: '#99908d', dark: '#756b6d' };
const WOOD = { light: '#d7a873', base: '#b98653', dark: '#8f6340' };
const CORK = { base: '#d4a26c', dark: '#b07e4f' };
const PHOTO = {
  paper: '#fff6ec',
  sky: '#9cc9e8',
  grass: '#7fbd5c',
  rose: '#e6a2b4',
  pin: '#d9577a',
  heart: '#d9577a',
};

/** Shading by position: light comes from the upper left. Slight noise reads as leaves. */
function foliageShade(
  x: number,
  y: number,
  cx: number,
  cy: number,
  radius: number,
  rng: Rng,
  palette: typeof LEAVES,
): string {
  const t = ((x - cx) * 0.55 + (y - cy)) / radius + (rng() - 0.5) * 0.35;
  if (t < -0.75) return palette.highlight;
  if (t < -0.2) return palette.light;
  if (t < 0.5) return palette.base;
  return palette.dark;
}

/** 32×48 round-canopy tree; its trunk base is at the bottom center. */
export function paintTree(seed = 11): PixelBuffer {
  const rng = createRng(seed);
  const tree = new PixelBuffer(32, 48);

  // Trunk with a little root flare.
  tree.fillRect(13, 31, 6, 16, BARK.base);
  tree.fillRect(13, 31, 1, 16, BARK.light);
  tree.fillRect(17, 31, 2, 16, BARK.dark);
  tree.fillRect(12, 45, 8, 2, BARK.base);
  tree.fillRect(17, 45, 3, 2, BARK.dark);

  // Canopy: overlapping blobs shaded as one volume.
  const shade = (x: number, y: number): string => foliageShade(x, y, 15, 17, 14, rng, LEAVES);
  tree.fillEllipse(16, 19, 14, 13, shade);
  tree.fillEllipse(9, 23, 8, 8, shade);
  tree.fillEllipse(23, 23, 8, 8, shade);
  tree.fillEllipse(15, 10, 10, 8, shade);

  // A few bright leaf clusters on the lit side.
  for (let i = 0; i < 7; i++) {
    const x = 6 + Math.floor(rng() * 14);
    const y = 6 + Math.floor(rng() * 12);
    if (tree.get(x, y) !== null && tree.get(x + 1, y) !== null) {
      tree.set(x, y, LEAVES.highlight);
      tree.set(x + 1, y, LEAVES.light);
    }
  }

  tree.outline(OUTLINE);
  return tree;
}

/** 16×14 flowering bush. */
export function paintBush(seed = 21): PixelBuffer {
  const rng = createRng(seed);
  const bush = new PixelBuffer(16, 14);
  const shade = (x: number, y: number): string => foliageShade(x, y, 7, 7, 7, rng, LEAVES);
  bush.fillEllipse(5.5, 8.5, 4.5, 4.5, shade);
  bush.fillEllipse(10.5, 8.5, 4.5, 4.5, shade);
  bush.fillEllipse(8, 5.5, 5, 4.5, shade);
  for (const [x, y] of [
    [5, 6],
    [10, 5],
    [8, 9],
    [12, 9],
  ] as const) {
    bush.set(x, y, '#f4a6c0');
  }
  bush.outline(OUTLINE);
  return bush;
}

/** 16×12 boulder. */
export function paintRock(seed = 31): PixelBuffer {
  const rng = createRng(seed);
  const rock = new PixelBuffer(16, 12);
  rock.fillEllipse(8, 6.5, 7, 4.5, (x, y) => {
    const t = ((x - 8) * 0.6 + (y - 6.5)) / 5 + (rng() - 0.5) * 0.2;
    if (t < -0.8) return STONE.highlight;
    if (t < -0.15) return STONE.light;
    if (t < 0.55) return STONE.base;
    return STONE.dark;
  });
  rock.set(9, 5, STONE.dark);
  rock.set(10, 6, STONE.dark);
  rock.outline(OUTLINE);
  return rock;
}

/** 16×16 fence segment; rails run edge to edge so segments join seamlessly. */
export function paintFence(): PixelBuffer {
  const fence = new PixelBuffer(16, 16);
  const rails = parsePixelGrid(['l'.repeat(16), 'b'.repeat(16), 'd'.repeat(16)], {
    l: WOOD.light,
    b: WOOD.base,
    d: WOOD.dark,
  });
  fence.stamp(rails, 0, 6);
  fence.stamp(rails, 0, 11);
  const post = parsePixelGrid(
    [
      '.lb.',
      'llbd',
      'lbbd',
      'lbbd',
      'lbbd',
      'lbbd',
      'lbbd',
      'lbbd',
      'lbbd',
      'lbbd',
      'lbbd',
      'lbbd',
    ],
    { l: WOOD.light, b: WOOD.base, d: WOOD.dark },
  );
  fence.stamp(post, 6, 3);
  fence.outline(OUTLINE);
  return fence;
}

/** 16×16 wooden signpost: a board on a single post. */
export function paintSign(): PixelBuffer {
  const sign = new PixelBuffer(16, 16);
  sign.fillRect(7, 9, 2, 6, WOOD.base);
  sign.fillRect(8, 9, 1, 6, WOOD.dark);
  sign.fillRect(1, 2, 14, 8, WOOD.base);
  sign.fillRect(1, 2, 14, 1, WOOD.light);
  sign.fillRect(1, 2, 1, 8, WOOD.light);
  sign.fillRect(1, 9, 14, 1, WOOD.dark);
  sign.fillRect(14, 2, 1, 8, WOOD.dark);
  // Carved "writing".
  sign.fillRect(4, 4, 8, 1, WOOD.dark);
  sign.fillRect(4, 6, 6, 1, WOOD.dark);
  sign.outline(OUTLINE);
  return sign;
}

/** 16×20 cork board on two legs, with little photos pinned to it (memories live here). */
export function paintMemoryBoard(): PixelBuffer {
  const board = new PixelBuffer(16, 20);
  // Legs.
  board.fillRect(3, 12, 2, 7, WOOD.base);
  board.fillRect(11, 12, 2, 7, WOOD.base);
  board.fillRect(4, 12, 1, 7, WOOD.dark);
  board.fillRect(12, 12, 1, 7, WOOD.dark);
  // Frame and cork.
  board.fillRect(1, 1, 14, 12, WOOD.base);
  board.fillRect(1, 1, 14, 1, WOOD.light);
  board.fillRect(1, 1, 1, 12, WOOD.light);
  board.fillRect(1, 12, 14, 1, WOOD.dark);
  board.fillRect(14, 1, 1, 12, WOOD.dark);
  board.fillRect(2, 2, 12, 10, CORK.base);
  for (const [x, y] of [
    [3, 10],
    [7, 3],
    [12, 9],
    [9, 10],
    [12, 3],
  ] as const) {
    board.set(x, y, CORK.dark);
  }
  // Pinned photos: white borders around tiny pictures, each with a pin.
  board.fillRect(3, 3, 4, 5, PHOTO.paper);
  board.fillRect(4, 4, 2, 2, PHOTO.sky);
  board.set(4, 5, PHOTO.grass);
  board.set(5, 5, PHOTO.grass);
  board.set(5, 3, PHOTO.pin);
  board.fillRect(8, 5, 5, 4, PHOTO.paper);
  board.fillRect(9, 6, 3, 2, PHOTO.rose);
  board.set(10, 5, PHOTO.pin);
  // A little heart note.
  board.set(4, 9, PHOTO.heart);
  board.set(6, 9, PHOTO.heart);
  board.fillRect(4, 10, 3, 1, PHOTO.heart);
  board.set(5, 11, PHOTO.heart);
  board.outline(OUTLINE);
  return board;
}

/** Soft ground shadow ellipse. */
export function paintShadow(width: number, height: number): PixelBuffer {
  const shadow = new PixelBuffer(width, height);
  // rgba(24, 14, 30, 0.28), written in hex so the shadow is drawn in one copy.
  shadow.fillEllipse(width / 2, height / 2, width / 2, height / 2, '#180e1e47');
  return shadow;
}
