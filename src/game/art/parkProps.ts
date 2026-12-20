import { createRng, randomInt, type Rng } from '../utils/random';
import { dither } from './dither';
import { PixelBuffer } from './pixelBuffer';

/**
 * Trees, benches, signs and flowers for the park (chapter 3), painted in code in warm
 * afternoon colors. Each painter returns art whose bottom edge stands on the prop's
 * base; see maps/props.ts for footprints and collision. Light comes from the upper left.
 */

const OUTLINE = '#2b2118';

interface Foliage {
  readonly highlight: string;
  readonly light: string;
  readonly base: string;
  readonly dark: string;
  readonly deep: string;
}

/** Summer green (oaks and shrubs), autumn orange (maples) and a fresh yellow-green (birch). */
export const FOLIAGE = {
  oak: {
    highlight: '#a9d46c',
    light: '#80b851',
    base: '#5f9a40',
    dark: '#437a33',
    deep: '#2f5b2a',
  },
  maple: {
    highlight: '#ffd877',
    light: '#f6a843',
    base: '#e07d30',
    dark: '#b9552b',
    deep: '#873b22',
  },
  birch: {
    highlight: '#e1ee97',
    light: '#bcd96a',
    base: '#95bf4f',
    dark: '#6f9c3d',
    deep: '#4f7a30',
  },
  pine: {
    highlight: '#8fca7a',
    light: '#5fa05a',
    base: '#3f7f4a',
    dark: '#2c5e3b',
    deep: '#1f4530',
  },
} as const satisfies Record<string, Foliage>;

const BARK = { light: '#9c6d46', base: '#7b5337', dark: '#5b3c29', deep: '#3f2a1e' };
const BIRCH_BARK = { light: '#f6f3ea', base: '#e4dfd2', shade: '#c4beb0', mark: '#3e3832' };
const WOOD = { light: '#dcaa70', base: '#bd844f', dark: '#93623a', deep: '#6c472b' };
const IRON = { light: '#68727a', base: '#434a51', dark: '#2c3136', deep: '#1d2125' };
const GREEN_IRON = { light: '#5f8a6a', base: '#3f6a4c', dark: '#2c4d37' };
const STONE = { light: '#d9d3c7', base: '#b8b1a4', dark: '#958d80', deep: '#6f685d' };
const SOIL = { base: '#6b4a35', dark: '#523726', light: '#86603f' };
const PAPER = { light: '#f5ecd4', base: '#e6d8b5', dark: '#c8b68f' };
const FLOWERS = {
  white: '#f6f2e8',
  yellow: '#f4cf45',
  pink: '#f19ab4',
  red: '#e05a4f',
  purple: '#a786d6',
  coneflower: '#cf7fb5',
  centre: '#6a3f22',
};

/** Draws rows of symbols with a color per symbol ('.' is left empty). */
function grid(
  art: PixelBuffer,
  x: number,
  y: number,
  rows: readonly string[],
  colors: Readonly<Record<string, string>>,
): void {
  rows.forEach((row, dy) =>
    [...row].forEach((symbol, dx) => {
      const color = colors[symbol];
      if (color) art.set(x + dx, y + dy, color);
    }),
  );
}

/**
 * One clump of leaves: a rounded mass lit from the upper left, in bands softened with
 * dithering, with a darker rim on its shaded side and a few loose leaves for texture.
 */
function clump(
  art: PixelBuffer,
  cx: number,
  cy: number,
  r: number,
  leaves: Foliage,
  rng: Rng,
): void {
  const ry = r * 0.88;
  art.fillEllipse(cx, cy, r, ry, (x, y) => {
    const nx = (x + 0.5 - cx) / r;
    const ny = (y + 0.5 - cy) / ry;
    const lit = -(nx * 0.65 + ny * 0.75);
    const edge = Math.hypot(nx, ny);
    if (edge > 0.82 && lit < -0.1) return leaves.deep;
    if (lit > 0.78) return leaves.highlight;
    if (lit > 0.55) return dither(x, y, (lit - 0.55) / 0.23) ? leaves.highlight : leaves.light;
    if (lit > 0.2) return leaves.light;
    if (lit > 0.02) return dither(x, y, (lit - 0.02) / 0.18) ? leaves.light : leaves.base;
    if (lit > -0.42) return leaves.base;
    if (lit > -0.58) return dither(x, y, (lit + 0.58) / 0.16) ? leaves.base : leaves.dark;
    return leaves.dark;
  });
  // Leaf texture: little two-pixel strokes, lighter on the lit side.
  const count = Math.round(r * r * 0.18);
  for (let i = 0; i < count; i++) {
    const angle = rng() * Math.PI * 2;
    const distance = Math.sqrt(rng()) * (r - 2);
    const x = Math.round(cx + Math.cos(angle) * distance);
    const y = Math.round(cy + Math.sin(angle) * distance * 0.88);
    const lit = -(Math.cos(angle) * 0.65 + Math.sin(angle) * 0.75) * (distance / r);
    const color = lit > 0.25 ? leaves.highlight : lit > -0.2 ? leaves.dark : leaves.deep;
    if (art.isOpaque(x, y) && art.isOpaque(x + 1, y)) {
      art.set(x, y, color);
      if (rng() < 0.5) art.set(x + 1, y, color);
    }
  }
}

/** A crown of overlapping clumps, drawn from the back (top) to the front (bottom). */
function crown(
  art: PixelBuffer,
  clumps: ReadonlyArray<readonly [number, number, number]>,
  leaves: Foliage,
  seed: number,
): void {
  const rng = createRng(seed);
  [...clumps]
    .sort((a, b) => a[1] - b[1])
    .forEach(([cx, cy, r]) => clump(art, cx, cy, r, leaves, rng));
}

/** A trunk from `top` down to the ground, flaring into roots, lit on the left. */
function trunk(art: PixelBuffer, cx: number, top: number, bottom: number, half: number): void {
  for (let y = top; y <= bottom; y++) {
    const flare = y >= bottom - 2 ? (bottom - y === 0 ? 2 : 1) : 0;
    const left = cx - half - flare;
    const right = cx + half + flare;
    art.fillRect(left, y, right - left, 1, BARK.base);
    art.set(left, y, BARK.light);
    art.set(left + 1, y, BARK.light);
    art.set(right - 1, y, BARK.dark);
    art.set(right - 2, y, BARK.dark);
  }
  // Bark lines.
  for (let y = top + 2; y < bottom - 1; y += 3) art.set(cx - 1 + ((y >> 1) % 2), y, BARK.dark);
  // Shade under the crown.
  art.fillRect(cx - half, top, half * 2, 2, BARK.deep);
}

/** A broad oak, 3 tiles of crown over a sturdy trunk. */
export function paintOak(): PixelBuffer {
  const art = new PixelBuffer(50, 64);
  trunk(art, 25, 40, 62, 4);
  crown(
    art,
    [
      [25, 18, 15],
      [13, 27, 11],
      [37, 27, 11],
      [17, 13, 10],
      [33, 12, 10],
      [25, 31, 12],
      [9, 33, 7],
      [41, 33, 7],
    ],
    FOLIAGE.oak,
    301,
  );
  art.outline(OUTLINE);
  return art;
}

/** A maple turning orange for autumn: a taller, rounder crown. */
export function paintMaple(): PixelBuffer {
  const art = new PixelBuffer(46, 66);
  trunk(art, 23, 44, 64, 3);
  crown(
    art,
    [
      [23, 16, 13],
      [13, 26, 10],
      [33, 25, 10],
      [23, 30, 12],
      [16, 10, 8],
      [30, 10, 8],
      [23, 37, 8],
    ],
    FOLIAGE.maple,
    302,
  );
  art.outline(OUTLINE);
  return art;
}

/** A slim birch: white bark with dark marks under a light, airy crown. */
export function paintBirch(): PixelBuffer {
  const art = new PixelBuffer(32, 62);
  const cx = 16;
  for (let y = 26; y <= 60; y++) {
    const half = y >= 59 ? 3 : 2;
    art.fillRect(cx - half, y, half * 2, 1, BIRCH_BARK.base);
    art.set(cx - half, y, BIRCH_BARK.light);
    art.set(cx + half - 1, y, BIRCH_BARK.shade);
  }
  for (const [y, x, w] of [
    [30, -2, 2],
    [35, 0, 2],
    [39, -1, 3],
    [44, 1, 1],
    [48, -2, 2],
    [52, 0, 2],
    [56, -1, 2],
  ] as const) {
    art.fillRect(cx + x, y, w, 1, BIRCH_BARK.mark);
  }
  crown(
    art,
    [
      [16, 13, 10],
      [9, 21, 7],
      [23, 20, 7],
      [16, 25, 7],
      [12, 8, 6],
      [21, 8, 6],
    ],
    FOLIAGE.birch,
    303,
  );
  art.outline(OUTLINE);
  return art;
}

/** A tall pine in tiers. */
export function paintPine(): PixelBuffer {
  const art = new PixelBuffer(32, 62);
  const cx = 16;
  const leaves = FOLIAGE.pine;
  art.fillRect(cx - 2, 50, 4, 11, BARK.base);
  art.fillRect(cx - 2, 50, 1, 11, BARK.light);
  art.fillRect(cx + 1, 50, 1, 11, BARK.dark);
  art.fillRect(cx - 3, 60, 6, 1, BARK.base);
  const tiers = [
    { top: 2, bottom: 18, half: 7 },
    { top: 12, bottom: 32, half: 11 },
    { top: 24, bottom: 46, half: 14 },
    { top: 36, bottom: 53, half: 15 },
  ];
  for (const tier of tiers) {
    for (let y = tier.top; y <= tier.bottom; y++) {
      const t = (y - tier.top + 1) / (tier.bottom - tier.top + 1);
      const half = Math.max(1, Math.round(t * tier.half));
      for (let x = cx - half; x < cx + half; x++) {
        const across = (x + 0.5 - cx) / half;
        const color =
          across < -0.45
            ? leaves.light
            : across < -0.25 && dither(x, y, 0.5)
              ? leaves.light
              : across > 0.55
                ? leaves.dark
                : leaves.base;
        art.set(x, y, color);
      }
    }
    // Needle tips along each tier's hem, in shadow beneath.
    for (let x = cx - tier.half; x < cx + tier.half; x++) {
      art.set(x, tier.bottom, leaves.deep);
      if ((x + tier.bottom) % 3 === 0) art.set(x, tier.bottom + 1, leaves.dark);
    }
  }
  for (const [x, y] of [
    [-2, 7],
    [-5, 19],
    [-8, 30],
    [-10, 41],
    [-4, 25],
  ] as const) {
    art.set(cx + x, y, leaves.highlight);
    art.set(cx + x + 1, y, leaves.highlight);
  }
  art.outline(OUTLINE);
  return art;
}

/** A round shrub. */
export function paintShrub(): PixelBuffer {
  const art = new PixelBuffer(20, 17);
  crown(
    art,
    [
      [10, 9, 8],
      [5, 11, 5],
      [15, 11, 5],
    ],
    FOLIAGE.oak,
    304,
  );
  art.outline(OUTLINE);
  return art;
}

/**
 * A park bench seen from the front, 2 tiles wide: two back slats, a seat with its front
 * edge, and iron ends with armrests.
 */
export function paintParkBench(): PixelBuffer {
  const art = new PixelBuffer(36, 24);
  // Back slats on their uprights.
  for (const x of [5, 30]) art.fillRect(x, 2, 2, 12, IRON.dark);
  for (const [y, color] of [
    [3, WOOD.light],
    [4, WOOD.base],
    [5, WOOD.dark],
    [7, WOOD.light],
    [8, WOOD.base],
    [9, WOOD.dark],
  ] as const) {
    art.fillRect(3, y, 30, 1, color);
  }
  // Seat: three slats seen from above, then the front edge.
  for (const [y, color] of [
    [12, WOOD.light],
    [13, WOOD.base],
    [14, WOOD.light],
    [15, WOOD.base],
    [16, WOOD.dark],
  ] as const) {
    art.fillRect(2, y, 32, 1, color);
  }
  art.fillRect(2, 17, 32, 1, WOOD.deep);
  // Iron ends: armrest scroll and legs.
  for (const x of [1, 32]) {
    art.fillRect(x, 10, 3, 2, IRON.base);
    art.set(x, 10, IRON.light);
    art.fillRect(x + 1, 12, 1, 10, IRON.dark);
    art.fillRect(x, 21, 3, 1, IRON.deep);
  }
  art.fillRect(5, 18, 1, 4, IRON.dark);
  art.fillRect(30, 18, 1, 4, IRON.dark);
  art.outline(OUTLINE);
  return art;
}

/** A picnic table with its benches, 3 tiles wide. */
export function paintPicnicTable(): PixelBuffer {
  const art = new PixelBuffer(50, 30);
  // The far bench, mostly hidden behind the table.
  art.fillRect(4, 3, 42, 3, WOOD.dark);
  art.fillRect(4, 3, 42, 1, WOOD.base);
  // Table top: planks running along it, seen from above.
  for (let row = 0; row < 3; row++) {
    const y = 6 + row * 4;
    art.fillRect(2, y, 46, 3, WOOD.base);
    art.fillRect(2, y, 46, 1, WOOD.light);
    art.fillRect(2, y + 3, 46, 1, WOOD.dark);
  }
  art.fillRect(2, 18, 46, 2, WOOD.deep);
  // Crossed legs.
  for (const x of [8, 40]) {
    art.fillRect(x, 20, 2, 5, WOOD.dark);
    art.set(x - 1, 24, WOOD.dark);
    art.set(x + 2, 24, WOOD.dark);
  }
  // The near bench.
  art.fillRect(0, 22, 50, 3, WOOD.base);
  art.fillRect(0, 22, 50, 1, WOOD.light);
  art.fillRect(0, 25, 50, 1, WOOD.deep);
  for (const x of [5, 43]) art.fillRect(x, 26, 2, 3, WOOD.dark);
  art.outline(OUTLINE);
  return art;
}

/** An iron lamp post with a lantern. */
export function paintLampPost(): PixelBuffer {
  const art = new PixelBuffer(12, 46);
  const cx = 6;
  // Lantern: cap, glass and base.
  grid(art, cx - 4, 0, ['...##...', '..####..', '.######.'], { '#': IRON.base });
  art.fillRect(cx - 3, 3, 6, 7, '#f7e2a3');
  art.fillRect(cx - 3, 3, 2, 7, '#fff3cf');
  art.fillRect(cx - 4, 3, 1, 7, IRON.dark);
  art.fillRect(cx + 3, 3, 1, 7, IRON.dark);
  art.fillRect(cx - 1, 3, 1, 7, IRON.dark);
  art.fillRect(cx - 4, 10, 8, 2, IRON.base);
  // The post, wider at the foot.
  art.fillRect(cx - 1, 12, 2, 30, IRON.base);
  art.fillRect(cx - 1, 12, 1, 30, IRON.light);
  art.fillRect(cx - 2, 38, 4, 2, IRON.base);
  art.fillRect(cx - 3, 40, 6, 4, IRON.dark);
  art.fillRect(cx - 3, 40, 2, 4, IRON.base);
  art.outline(OUTLINE);
  return art;
}

/** A slatted green litter bin with a lid. */
export function paintTrashBin(): PixelBuffer {
  const art = new PixelBuffer(14, 17);
  art.fillRect(2, 0, 10, 2, IRON.base);
  art.fillRect(1, 2, 12, 1, IRON.dark);
  for (let x = 2; x < 12; x++) {
    const color = x < 4 ? GREEN_IRON.light : x > 9 ? GREEN_IRON.dark : GREEN_IRON.base;
    art.fillRect(x, 3, 1, 12, x % 2 === 0 ? color : GREEN_IRON.dark);
  }
  art.fillRect(2, 15, 10, 1, IRON.deep);
  art.outline(OUTLINE);
  return art;
}

/**
 * The trail sign: a wooden board on two posts under a little roof, with a map of the
 * trail burned into it and a red dot for "you are here". 2 tiles wide.
 */
export function paintTrailSign(): PixelBuffer {
  const art = new PixelBuffer(32, 34);
  // Roof.
  art.fillRect(1, 2, 30, 2, WOOD.dark);
  art.fillRect(3, 0, 26, 2, WOOD.base);
  art.fillRect(3, 0, 26, 1, WOOD.light);
  // Posts.
  for (const x of [4, 26]) {
    art.fillRect(x, 4, 2, 28, WOOD.dark);
    art.set(x, 4, WOOD.base);
  }
  // The board and its map.
  art.fillRect(3, 6, 26, 17, WOOD.base);
  art.fillRect(3, 6, 26, 1, WOOD.light);
  art.fillRect(3, 22, 26, 1, WOOD.deep);
  art.fillRect(5, 8, 22, 13, PAPER.base);
  art.fillRect(5, 8, 22, 1, PAPER.light);
  // Pond (blue), woods (green) and the trail (dashed brown).
  art.fillEllipse(17, 13.5, 4.5, 3, '#7fb6d3');
  for (const [x, y] of [
    [7, 9],
    [9, 10],
    [24, 9],
    [22, 19],
    [7, 18],
  ] as const) {
    art.fillRect(x, y, 2, 2, '#7ea862');
  }
  for (const [x, y] of [
    [7, 15],
    [9, 13],
    [10, 11],
    [12, 10],
    [21, 10],
    [23, 12],
    [24, 15],
    [22, 17],
    [19, 18],
    [16, 18],
    [13, 18],
    [10, 17],
  ] as const) {
    art.set(x, y, WOOD.dark);
  }
  art.fillRect(9, 16, 2, 2, '#d8453c');
  // Ground: a little grass at the posts' feet.
  art.fillRect(2, 32, 6, 1, '#4f8a3a');
  art.fillRect(24, 32, 6, 1, '#4f8a3a');
  art.outline(OUTLINE);
  return art;
}

/**
 * A coin-operated viewer on a post, looking out over the water (away from the camera):
 * we see its eyepieces, for her to look through from in front of it.
 */
export function paintViewer(): PixelBuffer {
  const art = new PixelBuffer(18, 28);
  const cx = 9;
  // Head: a rounded box with a visor, and two eyepieces facing us.
  art.fillRect(cx - 7, 2, 14, 9, GREEN_IRON.base);
  art.fillRect(cx - 7, 2, 14, 2, GREEN_IRON.light);
  art.fillRect(cx - 7, 10, 14, 1, GREEN_IRON.dark);
  art.fillRect(cx - 6, 0, 12, 2, GREEN_IRON.dark);
  for (const x of [cx - 5, cx + 1]) {
    art.fillRect(x, 5, 4, 4, IRON.deep);
    art.fillRect(x + 1, 6, 2, 2, '#6c8ca6');
    art.set(x + 1, 6, '#b9d6ea');
  }
  // Neck, post and foot.
  art.fillRect(cx - 2, 11, 4, 2, IRON.base);
  art.fillRect(cx - 1, 13, 3, 11, GREEN_IRON.base);
  art.fillRect(cx - 1, 13, 1, 11, GREEN_IRON.light);
  art.fillRect(cx + 1, 13, 1, 11, GREEN_IRON.dark);
  art.fillRect(cx - 4, 24, 8, 3, IRON.base);
  art.fillRect(cx - 4, 24, 8, 1, IRON.light);
  art.outline(OUTLINE);
  return art;
}

/** A split-rail fence section, 1 tile wide: rows of them join into a fence. */
export function paintRailFence(): PixelBuffer {
  const art = new PixelBuffer(16, 16);
  for (const y of [5, 10]) {
    art.fillRect(0, y, 16, 2, WOOD.base);
    art.fillRect(0, y, 16, 1, WOOD.light);
    art.fillRect(0, y + 2, 16, 1, WOOD.dark);
  }
  art.fillRect(1, 2, 3, 13, WOOD.dark);
  art.fillRect(1, 2, 1, 13, WOOD.base);
  art.fillRect(1, 1, 3, 1, WOOD.light);
  art.fillRect(0, 15, 5, 1, '#4f8a3a');
  return art;
}

/**
 * A raised flower bed edged with stones, 3 tiles wide: rows of tulips and daisies in
 * dark soil.
 */
export function paintFlowerBed(): PixelBuffer {
  const art = new PixelBuffer(48, 22);
  // Soil.
  art.fillEllipse(24, 12, 22, 8, SOIL.base);
  const rng = createRng(305);
  for (let i = 0; i < 70; i++) {
    const x = randomInt(rng, 4, 44);
    const y = randomInt(rng, 6, 19);
    if (art.isOpaque(x, y)) art.set(x, y, rng() < 0.6 ? SOIL.dark : SOIL.light);
  }
  // Flowers: leaves, a stem and a bloom, back rows first.
  const colors = [FLOWERS.red, FLOWERS.yellow, FLOWERS.pink, FLOWERS.white, FLOWERS.purple];
  let index = 0;
  for (let row = 0; row < 3; row++) {
    const y = 8 + row * 4;
    const half = row === 1 ? 18 : 15;
    for (let x = 24 - half; x <= 24 + half; x += 4) {
      const fx = x + (row % 2) * 2;
      const bloom = colors[(index++ + row) % colors.length] ?? FLOWERS.red;
      art.set(fx - 1, y + 1, FOLIAGE.oak.base);
      art.set(fx + 1, y + 1, FOLIAGE.oak.dark);
      art.set(fx, y + 1, FOLIAGE.oak.dark);
      art.fillRect(fx - 1, y - 1, 3, 2, bloom);
      art.set(fx - 1, y - 1, FLOWERS.white);
    }
  }
  // Stone edging around the front and sides.
  for (let i = 0; i <= 26; i++) {
    const angle = Math.PI * (i / 26);
    const x = Math.round(24 + Math.cos(angle) * 22);
    const y = Math.round(12 + Math.sin(angle) * 8);
    art.fillRect(x - 1, y, 3, 2, i % 2 === 0 ? STONE.base : STONE.light);
    art.set(x + 1, y + 1, STONE.dark);
  }
  art.outline(OUTLINE);
  return art;
}

/**
 * A clump of tall meadow flowers: purple coneflowers and black-eyed Susans, with a white
 * daisy. Something to stop and look at.
 */
export function paintWildflowers(): PixelBuffer {
  const art = new PixelBuffer(18, 22);
  const stem = FOLIAGE.oak.dark;
  const leaf = FOLIAGE.oak.base;
  const blooms: ReadonlyArray<readonly [number, number, string]> = [
    [4, 6, FLOWERS.coneflower],
    [9, 2, FLOWERS.yellow],
    [14, 7, FLOWERS.coneflower],
    [7, 10, FLOWERS.yellow],
    [12, 12, FLOWERS.white],
  ];
  for (const [x, y] of blooms) {
    art.fillRect(x, y + 2, 1, 20 - y - 2, stem);
    art.set(x - 1, y + 8, leaf);
    art.set(x + 1, y + 11, leaf);
  }
  // Leaves at the base.
  art.fillEllipse(9, 19.5, 7, 2.5, FOLIAGE.oak.base);
  art.fillEllipse(8, 19, 4, 1.5, FOLIAGE.oak.light);
  for (const [x, y, color] of blooms) {
    // Petals around a dark centre.
    art.fillRect(x - 2, y, 5, 3, color);
    art.fillRect(x - 1, y - 1, 3, 5, color);
    art.set(x - 2, y, FLOWERS.white);
    art.fillRect(x, y + 1, 1, 1, FLOWERS.centre);
  }
  art.outline(OUTLINE);
  return art;
}

/** A fallen log with a shelf mushroom, 2 tiles wide. */
export function paintLog(): PixelBuffer {
  const art = new PixelBuffer(32, 13);
  art.fillRect(4, 2, 24, 9, BARK.base);
  art.fillRect(4, 2, 24, 2, BARK.light);
  art.fillRect(4, 9, 24, 2, BARK.dark);
  for (let x = 7; x < 26; x += 5) art.fillRect(x, 5, 3, 1, BARK.dark);
  // The cut end, with rings.
  art.fillEllipse(27.5, 6.5, 3.5, 4.5, '#d7b07a');
  art.fillEllipse(27.5, 6.5, 2, 2.6, '#b88b56');
  art.set(27, 6, '#d7b07a');
  art.fillEllipse(4.5, 6.5, 2.5, 4.5, BARK.dark);
  // Moss and a mushroom.
  art.fillRect(10, 1, 6, 2, FOLIAGE.oak.base);
  art.fillRect(11, 1, 3, 1, FOLIAGE.oak.light);
  grid(art, 18, 7, ['.ooo.', 'ooooo', '..s..'], { o: '#e7b56c', s: '#f1e3c4' });
  art.outline(OUTLINE);
  return art;
}

/** A tree stump with rings on top. */
export function paintStump(): PixelBuffer {
  const art = new PixelBuffer(16, 14);
  art.fillRect(3, 4, 10, 8, BARK.base);
  art.fillRect(3, 4, 2, 8, BARK.light);
  art.fillRect(11, 4, 2, 8, BARK.dark);
  art.fillRect(2, 11, 12, 2, BARK.dark);
  art.fillEllipse(8, 4, 5, 2.5, '#d7b07a');
  art.fillEllipse(8, 4, 3, 1.4, '#b88b56');
  art.set(8, 4, '#d7b07a');
  art.outline(OUTLINE);
  return art;
}

/** A mossy boulder. */
export function paintBoulder(): PixelBuffer {
  const art = new PixelBuffer(20, 15);
  art.fillEllipse(10, 8, 9, 6.5, (x, y) => {
    const lit = -((x + 0.5 - 10) / 9) * 0.6 - ((y + 0.5 - 8) / 6.5) * 0.8;
    return lit > 0.45
      ? STONE.light
      : lit > -0.3
        ? STONE.base
        : lit > -0.7
          ? STONE.dark
          : STONE.deep;
  });
  art.fillRect(5, 2, 7, 2, FOLIAGE.oak.base);
  art.fillRect(6, 2, 3, 1, FOLIAGE.oak.light);
  art.set(13, 6, STONE.dark);
  art.set(14, 7, STONE.dark);
  art.outline(OUTLINE);
  return art;
}

/** A little wooden birdhouse on a pole, with a red roof. */
export function paintBirdhouse(): PixelBuffer {
  const art = new PixelBuffer(14, 34);
  const cx = 7;
  grid(
    art,
    cx - 6,
    0,
    ['.....rr.....', '....rrrr....', '...rrrrrr...', '..rrrrrrrr..', '.rrrrrrrrrr.'],
    {
      r: '#c9493f',
    },
  );
  art.fillRect(cx - 5, 0 + 4, 5, 1, '#e06a5a');
  art.fillRect(cx - 4, 5, 8, 8, WOOD.base);
  art.fillRect(cx - 4, 5, 2, 8, WOOD.light);
  art.fillRect(cx + 2, 5, 2, 8, WOOD.dark);
  art.fillEllipse(cx, 8.5, 1.5, 1.5, WOOD.deep);
  art.fillRect(cx - 1, 11, 2, 1, WOOD.dark);
  art.fillRect(cx - 1, 13, 2, 20, WOOD.dark);
  art.fillRect(cx - 1, 13, 1, 20, WOOD.base);
  art.outline(OUTLINE);
  return art;
}

/** Cattails and reeds at the water's edge. */
export function paintReeds(): PixelBuffer {
  const art = new PixelBuffer(16, 22);
  const blades: ReadonlyArray<readonly [number, number, number]> = [
    [3, 8, -1],
    [6, 3, 0],
    [9, 6, 1],
    [12, 9, 1],
    [5, 10, -1],
    [10, 12, 0],
  ];
  for (const [x, top, lean] of blades) {
    for (let y = top; y < 21; y++) {
      const dx = Math.round(((21 - y) / 21) * lean * 2);
      art.set(x + dx, y, y < top + 4 ? FOLIAGE.birch.light : FOLIAGE.oak.base);
    }
  }
  // Cattail heads.
  for (const [x, y] of [
    [6, 3],
    [9, 6],
    [3, 8],
  ] as const) {
    art.fillRect(x, y + 1, 2, 4, '#7a4f2e');
    art.set(x, y + 1, '#9a6a40');
    art.set(x, y, FOLIAGE.oak.dark);
  }
  art.outline(OUTLINE);
  return art;
}

/**
 * A "photo point" post: a wooden post with a camera sign and a little ledge on top to
 * rest a phone on, the kind parks put where the view is best.
 */
export function paintPhotoPost(): PixelBuffer {
  const art = new PixelBuffer(16, 30);
  const cx = 8;
  // The ledge.
  art.fillRect(cx - 5, 0, 10, 2, WOOD.light);
  art.fillRect(cx - 5, 2, 10, 1, WOOD.deep);
  // Post.
  art.fillRect(cx - 2, 3, 4, 25, WOOD.base);
  art.fillRect(cx - 2, 3, 1, 25, WOOD.light);
  art.fillRect(cx + 1, 3, 1, 25, WOOD.dark);
  // Sign with a camera.
  art.fillRect(cx - 5, 7, 10, 9, '#2f5d8a');
  art.fillRect(cx - 5, 7, 10, 1, '#4f82b3');
  grid(art, cx - 3, 9, ['..##..', '######', '##..##', '######'], { '#': PAPER.light });
  art.set(cx, 11, '#2f5d8a');
  art.fillRect(cx - 3, 28, 6, 1, '#4f8a3a');
  art.outline(OUTLINE);
  return art;
}
