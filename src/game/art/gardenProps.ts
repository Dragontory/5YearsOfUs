import { PixelBuffer } from './pixelBuffer';
import { drawTextCentered } from './pixelFont';

/**
 * The anniversary garden (chapter 11), painted in code: a white gazebo strung with fairy
 * lights at its heart, rose arches over the path, flowers that glow at night, strings
 * of fairy lights, a line of photographs pegged between two posts, candles floating on
 * the pond, cherry trees in blossom, and ten keepsakes on stone pedestals, one for each
 * chapter before (a racket, a skate, a maple leaf, a little house, a giraffe, a buckeye,
 * a palm, a castle, a seashell and a cup of boba). Lights are dark until the garden
 * lights up (see PropSpec.way): each has an unlit and a lit picture. Original pixel art;
 * light from the upper left, as everywhere.
 */

const OUTLINE = '#22181f';
const WHITE = { light: '#ffffff', base: '#f1ece6', dark: '#d2c9c4', deep: '#a99fa6' };
const ROOF = { light: '#f4eefa', base: '#ded3ec', dark: '#bfb0d4', deep: '#9a8ab4' };
const STONE = { light: '#ece6dc', base: '#d3cbbf', dark: '#aaa194', deep: '#80786e' };
const LEAF = { light: '#6aaf62', base: '#468c4c', dark: '#2f6a3c', deep: '#21502e' };
const ROSE = { light: '#ffc0d4', base: '#ff7fa8', dark: '#d9507e' };
const BLOSSOM = { light: '#ffe4ee', base: '#ffbcd4', dark: '#f093b4', deep: '#cf6d96' };
const BARK = { light: '#6e5249', base: '#533c35', dark: '#3a2925' };
const WOOD = { light: '#c99a6a', base: '#a87a4e', dark: '#7d5634' };
const GOLD = { light: '#ffe6a0', base: '#f6c453', dark: '#c98f2a' };
/** Fairy light bulbs: dark until lit, then warm white and rose. */
const BULB = {
  off: '#6d6577',
  offDark: '#4d4757',
  warm: '#fff3c8',
  rose: '#ffc4dc',
  halo: '#ffe09a',
};
/** The inside of the gazebo, in shade (or lamplit, once the lights are on). */
const SHADE = { dark: '#5b5170', lit: '#c9a6a4', litLight: '#e9c7b4' };

function line(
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

/** One fairy light: a dark bead, or lit with a tiny glow beside it. */
function bulb(art: PixelBuffer, x: number, y: number, lit: boolean, rose: boolean): void {
  if (!lit) {
    art.set(x, y, BULB.off);
    art.set(x, y + 1, BULB.offDark);
    return;
  }
  art.set(x, y, rose ? BULB.rose : BULB.warm);
  art.set(x, y + 1, rose ? ROSE.light : BULB.halo);
}

/**
 * A wire sagging between two points, with bulbs along it every `every` pixels. Returns
 * where the bulbs are (for glows).
 */
function sag(
  art: PixelBuffer,
  from: { x: number; y: number },
  to: { x: number; y: number },
  drop: number,
  lit: boolean,
  every = 5,
): { x: number; y: number }[] {
  const bulbs: { x: number; y: number }[] = [];
  const span = to.x - from.x;
  let count = 0;
  for (let x = from.x; x <= to.x; x++) {
    const t = (x - from.x) / span;
    const y = Math.round(from.y + (to.y - from.y) * t + drop * 4 * t * (1 - t));
    art.set(x, y, OUTLINE);
    if (x > from.x + 1 && x < to.x - 1 && (x - from.x) % every === 0) {
      bulb(art, x, y + 1, lit, count % 2 === 1);
      bulbs.push({ x, y: y + 1 });
      count++;
    }
  }
  return bulbs;
}

// ── The gazebo ──────────────────────────────────────────────────────────────

export const GAZEBO_ART = { width: 80, height: 92 } as const;
/** Where the gazebo's eave lights hang (x across the art), for their glows. */
export const GAZEBO_LIGHTS = [6, 14, 22, 30, 40, 50, 58, 66, 74] as const;
const GAZEBO_EAVE = 38;

/**
 * A white gazebo: a scalloped, lilac-shingled roof rising to a heart, white posts and
 * railings, two steps up at the front, fairy lights along the eave. Lit, its lights
 * glow and the inside is warm.
 */
export function paintGazebo(lit: boolean): PixelBuffer {
  const { width, height } = GAZEBO_ART;
  const art = new PixelBuffer(width, height);
  const floor = height - 12;
  // The inside, in shade (or lamplight).
  art.fillRect(6, GAZEBO_EAVE, width - 12, floor - GAZEBO_EAVE, lit ? SHADE.lit : SHADE.dark);
  if (lit) {
    art.fillEllipse(40, 56, 24, 16, SHADE.litLight);
    // A lantern hanging inside.
    line(art, 40, GAZEBO_EAVE, 40, 48, OUTLINE);
    art.fillRect(38, 48, 5, 6, GOLD.light);
    art.fillRect(38, 48, 1, 6, BULB.warm);
  } else {
    line(art, 40, GAZEBO_EAVE, 40, 48, OUTLINE);
    art.fillRect(38, 48, 5, 6, BULB.off);
  }
  // The back posts, in shade.
  for (const x of [20, 58]) art.fillRect(x, GAZEBO_EAVE, 2, floor - GAZEBO_EAVE, WHITE.deep);
  // The deck and its two steps.
  art.fillRect(2, floor, width - 4, 6, WHITE.base);
  art.fillRect(2, floor, width - 4, 1, WHITE.light);
  art.fillRect(2, floor + 5, width - 4, 1, WHITE.deep);
  art.fillRect(4, floor + 6, width - 8, 2, WHITE.dark);
  art.fillRect(26, floor + 6, 28, 3, WHITE.base);
  art.fillRect(26, floor + 6, 28, 1, WHITE.light);
  art.fillRect(22, floor + 9, 36, 3, WHITE.base);
  art.fillRect(22, floor + 9, 36, 1, WHITE.light);
  art.fillRect(22, floor + 11, 36, 1, WHITE.dark);
  // Railings either side of the open front: a top rail and balusters.
  for (const [left, right] of [
    [6, 28],
    [52, 74],
  ] as const) {
    art.fillRect(left, floor - 16, right - left, 2, WHITE.base);
    art.fillRect(left, floor - 16, right - left, 1, WHITE.light);
    for (let x = left + 2; x < right - 1; x += 4) {
      art.fillRect(x, floor - 14, 2, 14, WHITE.base);
      art.set(x + 1, floor - 14, WHITE.dark);
    }
  }
  // The front posts.
  for (const x of [4, 26, 52, 73]) {
    art.fillRect(x, GAZEBO_EAVE - 2, 3, floor - GAZEBO_EAVE + 2, WHITE.base);
    art.fillRect(x, GAZEBO_EAVE - 2, 1, floor - GAZEBO_EAVE + 2, WHITE.light);
    art.fillRect(x + 2, GAZEBO_EAVE - 2, 1, floor - GAZEBO_EAVE + 2, WHITE.dark);
    art.fillRect(x - 1, floor - 2, 5, 2, WHITE.dark);
  }
  // Brackets under the eave, curving into the posts.
  for (const [x, dir] of [
    [7, 1],
    [25, -1],
    [55, 1],
    [72, -1],
  ] as const) {
    for (let i = 0; i < 5; i++)
      art.set(x + dir * i, GAZEBO_EAVE + 4 - Math.round(i * 0.8), WHITE.base);
  }

  // The roof: an ogee dome of shingles, wider row by row, to the eave.
  const top = 6;
  for (let y = top; y < GAZEBO_EAVE; y++) {
    const t = (y - top) / (GAZEBO_EAVE - top);
    // Narrow at the top, swelling, then flaring out over the eave.
    const half = Math.round(
      3 + 30 * Math.sin((t * Math.PI) / 2) ** 1.4 + (t > 0.8 ? (t - 0.8) * 30 : 0),
    );
    const row = Math.floor((y - top) / 4);
    for (let x = 40 - half; x < 40 + half; x++) {
      const shingle = (x + (row % 2) * 3) % 6 === 0;
      const edge = (y - top) % 4 === 3;
      let color: string = ROOF.base;
      if (x < 40 - half * 0.45) color = ROOF.light;
      else if (x > 40 + half * 0.55) color = ROOF.dark;
      if (edge || shingle) color = color === ROOF.dark ? ROOF.deep : ROOF.dark;
      art.set(x, y, color);
    }
  }
  // The eave's trim: a white band with scallops below.
  art.fillRect(1, GAZEBO_EAVE - 2, width - 2, 3, WHITE.base);
  art.fillRect(1, GAZEBO_EAVE - 2, width - 2, 1, WHITE.light);
  for (let x = 2; x < width - 2; x += 4) {
    art.fillRect(x, GAZEBO_EAVE + 1, 3, 1, WHITE.base);
    art.set(x + 1, GAZEBO_EAVE + 2, WHITE.dark);
  }
  // The heart on top.
  heart(art, 40, 1, GOLD);
  line(art, 40, 5, 40, top, GOLD.dark);
  art.outline(OUTLINE);
  // Fairy lights hanging along the eave, in little swags.
  GAZEBO_LIGHTS.forEach((x, i) => {
    const swag = i % 2 === 0 ? 4 : 3;
    bulb(art, x, GAZEBO_EAVE + swag, lit, i % 2 === 1);
  });
  for (let x = 3; x < width - 3; x++) {
    const phase = ((x - 2) % 8) / 8;
    const y = GAZEBO_EAVE + 2 + Math.round(2 * Math.sin(phase * Math.PI));
    if (art.get(x, y) === null || art.get(x, y) === SHADE.dark || art.get(x, y) === SHADE.lit) {
      art.set(x, y, lit ? GOLD.dark : BULB.offDark);
    }
  }
  return art;
}

/** A small heart, 5 wide and 4 tall, its top-left at (x − 2, y). */
function heart(
  art: PixelBuffer,
  x: number,
  y: number,
  colors: { light: string; base: string; dark: string },
): void {
  art.fillRect(x - 2, y, 2, 1, colors.base);
  art.fillRect(x + 1, y, 2, 1, colors.base);
  art.fillRect(x - 2, y + 1, 5, 1, colors.base);
  art.fillRect(x - 1, y + 2, 3, 1, colors.base);
  art.set(x, y + 3, colors.dark);
  art.set(x - 2, y, colors.light);
  art.set(x + 2, y + 1, colors.dark);
}

// ── Over the path ───────────────────────────────────────────────────────────

export const ROSE_ARCH_ART = { width: 48, height: 58 } as const;
/** Where the arch's fairy lights are, for their glows (x, y in the art). */
export const ROSE_ARCH_LIGHTS = [
  [8, 22],
  [12, 13],
  [18, 8],
  [24, 7],
  [30, 8],
  [36, 13],
  [40, 22],
] as const;

/** A white trellis arch, climbing roses all over it, fairy lights along its curve. */
export function paintRoseArch(lit: boolean): PixelBuffer {
  const { width, height } = ROSE_ARCH_ART;
  const art = new PixelBuffer(width, height);
  // Posts: lattice, 4 wide.
  for (const x of [3, 41]) {
    art.fillRect(x, 20, 4, height - 20, WHITE.base);
    art.fillRect(x, 20, 1, height - 20, WHITE.light);
    for (let y = 22; y < height - 1; y += 4) {
      art.set(x + 1, y, WHITE.deep);
      art.set(x + 2, y + 2, WHITE.deep);
    }
  }
  // The arch: a half ring.
  art.fillEllipse(24, 24, 21, 20, (x, y) => {
    const nx = (x + 0.5 - 24) / 17;
    const ny = (y + 0.5 - 24) / 16;
    if (y > 24 || nx * nx + ny * ny < 1) return null;
    return y < 14 ? WHITE.light : WHITE.base;
  });
  // Foliage and roses, clustered along the arch and spilling down the posts.
  const clumps: readonly [number, number, number][] = [
    [6, 18, 5],
    [10, 10, 5],
    [17, 5, 5],
    [26, 4, 6],
    [34, 7, 5],
    [40, 13, 5],
    [43, 22, 4],
    [5, 30, 4],
    [43, 34, 4],
    [4, 44, 3],
    [44, 47, 3],
  ];
  for (const [cx, cy, r] of clumps) {
    art.fillEllipse(cx, cy, r, r * 0.8, (x, y) =>
      (x * 7 + y * 3) % 5 === 0 ? LEAF.light : (x + y) % 3 === 0 ? LEAF.dark : LEAF.base,
    );
  }
  const roses: readonly [number, number][] = [
    [6, 16],
    [10, 8],
    [15, 4],
    [21, 3],
    [28, 3],
    [33, 5],
    [39, 10],
    [43, 19],
    [4, 28],
    [44, 32],
    [3, 43],
    [45, 45],
    [24, 6],
  ];
  roses.forEach(([x, y], i) => {
    const color = i % 3 === 0 ? ROSE.light : ROSE.base;
    art.fillRect(x, y, 2, 2, color);
    art.set(x + 1, y + 1, ROSE.dark);
  });
  art.outline(OUTLINE);
  ROSE_ARCH_LIGHTS.forEach(([x, y], i) => bulb(art, x, y, lit, i % 2 === 0));
  return art;
}

// ── Flowers that glow ───────────────────────────────────────────────────────

/** The glowing flowers' colors: buds by day (or unlit), and lit. */
export const GLOW_FLOWER_COLORS = {
  glowbells: {
    bud: '#a9b8d2',
    budDark: '#8191b0',
    lit: '#8ff0ff',
    litDark: '#3fc4e8',
    heart: '#ffffff',
  },
  'glow-roses': {
    bud: '#d9a7bd',
    budDark: '#b47f98',
    lit: '#ff9cd2',
    litDark: '#ff5aa8',
    heart: '#fff0f7',
  },
  moonflowers: {
    bud: '#cfc8dc',
    budDark: '#a79fba',
    lit: '#f6f0ff',
    litDark: '#c3a8ff',
    heart: '#fff6c8',
  },
} as const;
export type GlowFlower = keyof typeof GLOW_FLOWER_COLORS;

/**
 * A clump of flowers that glow at night: bluebells nodding on arching stems, a little
 * rose bush, or white star-shaped moonflowers. Unlit, their buds are closed and pale.
 */
export function paintGlowFlowers(kind: GlowFlower, lit: boolean): PixelBuffer {
  const art = new PixelBuffer(16, 18);
  const colors = GLOW_FLOWER_COLORS[kind];
  const petal = lit ? colors.lit : colors.bud;
  const shade = lit ? colors.litDark : colors.budDark;
  if (kind === 'glowbells') {
    // Three arching stems, a bell hanging from each.
    const stems: readonly [number, number, number][] = [
      [4, 4, -1],
      [8, 2, 1],
      [12, 5, 1],
    ];
    art.fillEllipse(8, 15, 6, 3, (x, y) => ((x + y) % 3 === 0 ? LEAF.light : LEAF.base));
    for (const [x, top, lean] of stems) {
      line(art, x, 15, x, top + 2, LEAF.dark);
      art.set(x + lean, top + 1, LEAF.dark);
      const bx = x + lean * 2;
      art.fillRect(bx - 1, top + 2, 3, 3, petal);
      art.set(bx + 1, top + 4, shade);
      art.set(bx - 1, top + 2, lit ? colors.heart : petal);
      art.set(bx - 1, top + 5, shade);
      art.set(bx + 1, top + 5, shade);
    }
  } else if (kind === 'glow-roses') {
    art.fillEllipse(8, 11, 7, 6, (x, y) =>
      (x * 3 + y) % 4 === 0 ? LEAF.light : (x + y) % 3 === 0 ? LEAF.dark : LEAF.base,
    );
    for (const [x, y] of [
      [4, 7],
      [10, 6],
      [7, 11],
      [12, 11],
    ] as const) {
      art.fillRect(x, y, 3, 3, petal);
      art.set(x + 2, y + 2, shade);
      art.set(x + 1, y + 1, lit ? colors.heart : shade);
    }
  } else {
    art.fillEllipse(8, 13, 7, 4, (x, y) => ((x + y) % 3 === 0 ? LEAF.light : LEAF.dark));
    for (const [x, y] of [
      [4, 8],
      [11, 7],
      [8, 3],
    ] as const) {
      // Five petals round a golden heart.
      art.set(x, y - 2, petal);
      art.fillRect(x - 2, y - 1, 5, 1, petal);
      art.fillRect(x - 1, y, 3, 1, petal);
      art.set(x - 2, y + 1, shade);
      art.set(x + 2, y + 1, shade);
      art.set(x, y, lit ? colors.heart : shade);
    }
  }
  art.outline(OUTLINE);
  return art;
}

// ── Strings of lights, and the line of photographs ──────────────────────────

export const FAIRY_LIGHTS_ART = { width: 48, height: 30 } as const;

/** A string of fairy lights sagging between two slim posts. */
export function paintFairyLights(lit: boolean): PixelBuffer {
  const { width, height } = FAIRY_LIGHTS_ART;
  const art = new PixelBuffer(width, height);
  for (const x of [1, width - 3]) {
    art.fillRect(x, 4, 2, height - 4, BARK.base);
    art.set(x, 4, BARK.light);
    art.fillRect(x - 1, height - 2, 4, 2, BARK.dark);
  }
  art.outline(OUTLINE);
  sag(art, { x: 3, y: 5 }, { x: width - 4, y: 5 }, 9, lit, 4);
  return art;
}

/** Where a string of fairy lights glows (x, y from the middle of its base). */
export function fairyLightGlows(): { x: number; y: number }[] {
  const { width, height } = FAIRY_LIGHTS_ART;
  return [8, 16, 24, 32, 40].map((x) => {
    const t = (x - 3) / (width - 7);
    return { x: x - width / 2, y: Math.round(5 + 9 * 4 * t * (1 - t)) + 2 - height };
  });
}

export const MEMORY_LINE_ART = { width: 64, height: 34 } as const;
/** The photographs on the line: their left edges, and the color of each picture. */
const PEGGED_PHOTOS: readonly [number, string, string][] = [
  [8, '#f2b0a4', '#8fb8de'],
  [20, '#b9d8a6', '#f6d38a'],
  [34, '#c9b4ea', '#f29bb6'],
  [46, '#9fd4d0', '#f4c29a'],
];

/**
 * A line of photographs pegged between two posts, fairy lights between them: the
 * garden's photo gallery. The pictures are only colors here; the real photographs are
 * in the gallery it opens.
 */
export function paintMemoryLine(lit: boolean): PixelBuffer {
  const { width, height } = MEMORY_LINE_ART;
  const art = new PixelBuffer(width, height);
  for (const x of [1, width - 3]) {
    art.fillRect(x, 2, 2, height - 2, WOOD.base);
    art.set(x, 2, WOOD.light);
    art.fillRect(x - 1, height - 2, 4, 2, WOOD.dark);
  }
  art.outline(OUTLINE);
  sag(art, { x: 3, y: 4 }, { x: width - 4, y: 4 }, 5, lit, 6);
  for (const [left, sky, ground] of PEGGED_PHOTOS) {
    const t = (left + 4 - 3) / (width - 7);
    const y = Math.round(4 + 5 * 4 * t * (1 - t)) + 1;
    // A white print with a little picture: a sky, the ground and a heart.
    art.fillRect(left - 1, y + 1, 11, 13, OUTLINE);
    art.fillRect(left, y + 2, 9, 11, WHITE.light);
    art.fillRect(left + 1, y + 3, 7, 6, sky);
    art.fillRect(left + 1, y + 7, 7, 2, ground);
    art.set(left + 3, y + 5, ROSE.base);
    art.set(left + 5, y + 5, ROSE.base);
    art.set(left + 4, y + 6, ROSE.dark);
    art.fillRect(left, y + 11, 9, 1, WHITE.dark);
    // Its peg.
    art.fillRect(left + 4, y - 1, 2, 4, WOOD.light);
    art.set(left + 5, y + 2, WOOD.dark);
  }
  return art;
}

// ── On the pond ─────────────────────────────────────────────────────────────

export const CANDLES_ART = { width: 40, height: 18 } as const;
/** The floating candles: where each sits (its flame's x, the pad's middle y). */
export const FLOATING_CANDLES: readonly [number, number][] = [
  [6, 8],
  [17, 13],
  [24, 6],
  [34, 12],
];

/** Candles floating on lily pads. Unlit, only their white wax shows. */
export function paintFloatingCandles(lit: boolean): PixelBuffer {
  const { width, height } = CANDLES_ART;
  const art = new PixelBuffer(width, height);
  for (const [x, y] of FLOATING_CANDLES) {
    art.fillEllipse(x, y + 2, 5, 2.5, (_x, py) => (py <= y + 1 ? LEAF.light : LEAF.base));
    art.set(x + 3, y + 1, LEAF.dark);
    art.fillRect(x - 1, y - 2, 3, 3, WHITE.light);
    art.set(x + 1, y, WHITE.dark);
  }
  art.outline(OUTLINE);
  for (const [x, y] of FLOATING_CANDLES) {
    if (lit) {
      art.set(x, y - 4, BULB.warm);
      art.set(x, y - 3, GOLD.base);
    } else {
      art.set(x, y - 3, OUTLINE);
    }
  }
  return art;
}

// ── Cherry trees ────────────────────────────────────────────────────────────

/** A scattered, irregular pattern (the same every time): a hash of the pixel. */
function scatter(x: number, y: number): number {
  return Math.abs((x * 73856093) ^ (y * 19349663)) % 101;
}

export const BLOSSOM_TREE_ART = { width: 48, height: 64 } as const;

/** A cherry tree in full blossom, a few petals falling under it. */
export function paintBlossomTree(): PixelBuffer {
  const { width, height } = BLOSSOM_TREE_ART;
  const art = new PixelBuffer(width, height);
  // Trunk and branches.
  art.fillRect(21, 36, 6, height - 37, BARK.base);
  art.fillRect(21, 36, 2, height - 37, BARK.light);
  art.fillRect(25, 36, 2, height - 37, BARK.dark);
  art.fillRect(19, height - 3, 10, 2, BARK.dark);
  line(art, 23, 40, 12, 26, BARK.base);
  line(art, 24, 38, 36, 24, BARK.base);
  line(art, 24, 38, 24, 22, BARK.base);
  // The crown: overlapping puffs of blossom.
  const puffs: readonly [number, number, number][] = [
    [14, 22, 11],
    [34, 22, 11],
    [24, 14, 12],
    [24, 29, 11],
    [8, 31, 7],
    [40, 31, 7],
  ];
  for (const [cx, cy, r] of puffs) {
    art.fillEllipse(cx, cy, r, r * 0.85, (x, y) => {
      const lightSide = x - cx + (y - cy) < -r * 0.5;
      const darkSide = x - cx + (y - cy) > r * 0.6;
      if (scatter(x, y) % 9 === 0) return BLOSSOM.light;
      if (darkSide) return (x + y) % 4 === 0 ? BLOSSOM.deep : BLOSSOM.dark;
      return lightSide ? BLOSSOM.light : BLOSSOM.base;
    });
  }
  art.outline(OUTLINE);
  // Petals on the grass.
  for (const [x, y] of [
    [10, 60],
    [16, 62],
    [33, 61],
    [38, 59],
    [29, 63],
  ] as const) {
    art.set(x, y, BLOSSOM.base);
  }
  return art;
}

// ── Keepsakes from the chapters before ──────────────────────────────────────

export const KEEPSAKES = [
  'keepsake-racket',
  'keepsake-skate',
  'keepsake-leaf',
  'keepsake-house',
  'keepsake-giraffe',
  'keepsake-buckeye',
  'keepsake-palm',
  'keepsake-castle',
  'keepsake-shell',
  'keepsake-boba',
] as const;
export type Keepsake = (typeof KEEPSAKES)[number];

export const KEEPSAKE_ART = { width: 16, height: 32 } as const;
/** The top of the pedestal: keepsakes stand on this row. */
const PEDESTAL_TOP = 18;

/**
 * A keepsake on a stone pedestal, the number of its chapter on the plaque: a little
 * reminder of each place on the way here.
 */
export function paintKeepsake(kind: Keepsake): PixelBuffer {
  const { width, height } = KEEPSAKE_ART;
  const art = new PixelBuffer(width, height);
  // The pedestal: cap, shaft and base.
  art.fillRect(2, PEDESTAL_TOP, 12, 2, STONE.light);
  art.fillRect(2, PEDESTAL_TOP + 1, 12, 1, STONE.base);
  art.fillRect(4, PEDESTAL_TOP + 2, 8, height - PEDESTAL_TOP - 4, STONE.base);
  art.fillRect(4, PEDESTAL_TOP + 2, 2, height - PEDESTAL_TOP - 4, STONE.light);
  art.fillRect(10, PEDESTAL_TOP + 2, 2, height - PEDESTAL_TOP - 4, STONE.dark);
  art.fillRect(3, height - 2, 10, 2, STONE.dark);
  art.fillRect(3, height - 2, 10, 1, STONE.base);
  KEEPSAKE_PAINTERS[kind](art);
  art.outline(OUTLINE);
  // The plaque, with the chapter's number.
  const chapter = KEEPSAKES.indexOf(kind) + 1;
  art.fillRect(4, PEDESTAL_TOP + 3, 8, 7, GOLD.dark);
  art.fillRect(4, PEDESTAL_TOP + 3, 8, 1, GOLD.base);
  drawTextCentered(art, String(chapter), 8, PEDESTAL_TOP + 4, '#3a2a1a');
  return art;
}

const T = PEDESTAL_TOP;

const KEEPSAKE_PAINTERS: Readonly<Record<Keepsake, (art: PixelBuffer) => void>> = {
  // A tennis racket leaning on a ball.
  'keepsake-racket': (art) => {
    art.fillEllipse(6, T - 10, 4, 5, (x, y) => ((x + y) % 2 === 0 ? '#e9e3d2' : '#c8bfa9'));
    art.fillEllipse(6, T - 10, 2.6, 3.6, (x, y) => ((x + y) % 2 === 0 ? '#f6f2e6' : '#bcb39f'));
    art.fillRect(6, T - 5, 1, 4, '#c94c47');
    art.fillRect(5, T - 2, 3, 2, '#7a3532');
    art.fillEllipse(11, T - 3, 2.5, 2.5, (x) => (x < 11 ? '#eef56c' : '#c9d33a'));
  },
  // A white figure skate on its blade.
  'keepsake-skate': (art) => {
    art.fillRect(5, T - 12, 4, 8, '#f6f2ec');
    art.fillRect(5, T - 5, 8, 3, '#f6f2ec');
    art.fillRect(5, T - 12, 1, 9, '#ffffff');
    art.fillRect(8, T - 11, 1, 6, '#d8cfc8');
    art.set(6, T - 10, '#c94c6a');
    art.set(6, T - 8, '#c94c6a');
    art.fillRect(4, T - 1, 10, 1, '#aeb7c2');
    art.set(13, T - 2, '#aeb7c2');
    art.fillRect(6, T - 2, 1, 1, '#7d8896');
    art.fillRect(11, T - 2, 1, 1, '#7d8896');
  },
  // A maple leaf in autumn colors.
  'keepsake-leaf': (art) => {
    const leaf = [
      '..#....#..',
      '..##..##..',
      '#.######.#',
      '##########',
      '.########.',
      '..######..',
      '.#######..',
      '....##....',
      '....#.....',
      '....#.....',
    ];
    leaf.forEach((row, y) =>
      [...row].forEach((c, x) => {
        if (c === '#')
          art.set(3 + x, T - 11 + y, x + y < 8 ? '#f6a23e' : y > 6 ? '#b9502a' : '#e3712f');
      }),
    );
  },
  // A little house, its window lit.
  'keepsake-house': (art) => {
    art.fillRect(4, T - 6, 8, 6, '#efe3c8');
    art.fillRect(4, T - 6, 2, 6, '#fff4dc');
    for (let i = 0; i < 5; i++)
      art.fillRect(3 + i, T - 7 - i, 10 - 2 * i, 1, i % 2 ? '#b8574a' : '#9e463b');
    art.fillRect(10, T - 11, 2, 3, '#8a7a70');
    art.fillRect(5, T - 4, 2, 2, '#ffd98a');
    art.fillRect(8, T - 4, 2, 4, '#6f4a34');
  },
  // A giraffe, standing tall.
  'keepsake-giraffe': (art) => {
    const spot = (x: number, y: number) => ((x * 2 + y) % 4 === 0 ? '#a8642f' : '#f0c26a');
    art.fillRect(4, T - 6, 7, 3, '#f0c26a');
    for (let x = 4; x < 11; x++) for (let y = T - 6; y < T - 3; y++) art.set(x, y, spot(x, y));
    art.fillRect(4, T - 3, 1, 3, '#d9a453');
    art.fillRect(6, T - 3, 1, 3, '#d9a453');
    art.fillRect(9, T - 3, 1, 3, '#d9a453');
    art.fillRect(10, T - 3, 1, 3, '#d9a453');
    art.fillRect(9, T - 13, 2, 8, '#f0c26a');
    art.set(9, T - 11, '#a8642f');
    art.set(10, T - 8, '#a8642f');
    art.fillRect(9, T - 15, 4, 2, '#f0c26a');
    art.set(12, T - 14, '#7a4a2a');
    art.set(9, T - 16, '#7a4a2a');
    art.set(10, T - 16, '#7a4a2a');
  },
  // A buckeye: a glossy brown nut with its pale eye.
  'keepsake-buckeye': (art) => {
    art.fillEllipse(8, T - 4, 4.5, 4, (x, y) => (x + y < 8 + T - 6 ? '#8a4b2c' : '#5e2f1c'));
    art.fillEllipse(8.5, T - 2.5, 2.2, 1.6, '#d9b98a');
    art.set(6, T - 6, '#c27a4e');
    art.set(7, T - 7, '#c27a4e');
  },
  // A little palm tree on a mound of sand.
  'keepsake-palm': (art) => {
    art.fillEllipse(8, T - 1, 5, 1.6, '#ecd49a');
    for (let i = 0; i < 9; i++)
      art.set(8 + (i > 5 ? 1 : 0), T - 2 - i, i % 2 ? '#8a6040' : '#a87850');
    const fronds: readonly [number, number][] = [
      [-5, 2],
      [-4, -1],
      [0, -3],
      [4, -1],
      [5, 2],
    ];
    for (const [dx, dy] of fronds) line(art, 9, T - 11, 9 + dx, T - 11 + dy, '#4f9a45');
    art.set(8, T - 10, '#6b3e24');
    art.set(10, T - 10, '#6b3e24');
  },
  // A fairy-tale castle: towers with pointed roofs and a flag.
  'keepsake-castle': (art) => {
    art.fillRect(3, T - 6, 10, 6, '#f3dbe4');
    art.fillRect(3, T - 6, 2, 6, '#fff0f4');
    art.fillRect(7, T - 3, 2, 3, '#7a5a8a');
    for (const [x, h] of [
      [3, 9],
      [7, 12],
      [11, 9],
    ] as const) {
      art.fillRect(x, T - h, 2, h - 5, '#f3dbe4');
      art.set(x, T - h - 1, '#6c8fd8');
      art.set(x + 1, T - h - 1, '#4c6fc0');
      art.set(x, T - h - 2, '#6c8fd8');
    }
    art.set(8, T - 15, '#ff7fa8');
    art.set(9, T - 15, '#ff7fa8');
  },
  // A pink seashell.
  'keepsake-shell': (art) => {
    art.fillEllipse(8, T - 4, 5, 4, (_x, y) => (y < T - 5 ? '#ffd2dc' : '#f4a7b9'));
    for (const x of [5, 7, 9, 11]) line(art, x, T - 7, 8, T - 1, '#d9849c');
    art.fillRect(6, T - 1, 5, 1, '#e8a0b2');
  },
  // A cup of boba tea with a straw.
  'keepsake-boba': (art) => {
    art.fillRect(5, T - 9, 7, 9, '#f3e6cc');
    art.fillRect(5, T - 9, 7, 1, '#ffffff');
    art.fillRect(6, T - 8, 5, 5, '#d8b48a');
    for (const [x, y] of [
      [6, T - 3],
      [8, T - 2],
      [10, T - 3],
      [7, T - 1],
      [9, T - 1],
    ] as const) {
      art.set(x, y, '#3a2a26');
    }
    line(art, 9, T - 9, 11, T - 14, '#ff7fa8');
  },
};

// ── The plaza, and the lanterns let go into the sky ─────────────────────────

export const HEART_PLAZA_ART = { width: 144, height: 144 } as const;

/**
 * The round plaza at the heart of the garden, laid on the ground: rings of pale stone
 * inside a border, and a heart of rose-colored stone in the middle, edged with gold.
 */
export function paintHeartPlaza(): PixelBuffer {
  const { width, height } = HEART_PLAZA_ART;
  const art = new PixelBuffer(width, height);
  const cx = width / 2;
  const cy = height / 2;
  const outer = width / 2 - 1;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const dx = x + 0.5 - cx;
      const dy = y + 0.5 - cy;
      const r = Math.hypot(dx, dy);
      if (r > outer) continue;
      // The border: a dark edge, then a band of light stone.
      if (r > outer - 1.5) {
        art.set(x, y, STONE.deep);
        continue;
      }
      if (r > outer - 6) {
        art.set(x, y, r > outer - 2.5 ? STONE.dark : STONE.light);
        continue;
      }
      // Rings of stones, their joints running out from the middle.
      const ring = Math.floor((outer - 6 - r) / 11);
      const angle = Math.atan2(dy, dx) + ring * 0.37;
      const stones = 10 + ring * -1;
      const seam = Math.abs(((angle / (Math.PI * 2)) * Math.max(4, stones) + 10) % 1) < 0.045;
      const ringEdge = (outer - 6 - r) % 11 < 1;
      if (seam || ringEdge) {
        art.set(x, y, STONE.dark);
        continue;
      }
      art.set(x, y, STONE.base);
    }
  }
  // The heart, from its formula: (x² + y² − 1)³ − x²y³ ≤ 0.
  const size = 22;
  const inHeart = (x: number, y: number): boolean => {
    const hx = x / (size * 0.86);
    const hy = -(y - 3) / (size * 0.86);
    return (hx * hx + hy * hy - 1) ** 3 - hx * hx * hy ** 3 <= 0;
  };
  for (let y = -size - 1; y <= size + 1; y++) {
    for (let x = -size - 1; x <= size + 1; x++) {
      if (!inHeart(x, y)) continue;
      const px = Math.round(cx + x);
      const py = Math.round(cy + y);
      // Gold at the edge; the stone shaded darker toward the lower right, a sheen on the
      // upper left lobe.
      if (!inHeart(x - 1, y) || !inHeart(x + 1, y) || !inHeart(x, y - 1) || !inHeart(x, y + 1)) {
        art.set(px, py, y < 0 ? GOLD.base : GOLD.dark);
        continue;
      }
      const lowerRight = !inHeart(x + 2, y + 2) || !inHeart(x + 3, y + 1);
      const sheen = Math.hypot(x + 9, y + 6) < 4.5;
      art.set(px, py, sheen ? ROSE.light : lowerRight ? ROSE.dark : ROSE.base);
    }
  }
  return art;
}

export const SKY_LANTERN_ART = { width: 7, height: 10 } as const;

/** A paper sky lantern, glowing from the flame inside, let go to drift up into the night. */
export function paintSkyLantern(): PixelBuffer {
  const { width, height } = SKY_LANTERN_ART;
  const art = new PixelBuffer(width, height);
  art.fillRect(1, 0, 5, 1, '#ffe2a0');
  art.fillRect(0, 1, 7, 6, '#ffd78a');
  art.fillRect(0, 1, 2, 6, '#fff1c4');
  art.fillRect(5, 1, 2, 6, '#f0b060');
  art.fillRect(1, 7, 5, 1, '#e8a050');
  art.fillRect(2, 8, 3, 1, '#c98a5a');
  art.set(3, 9, '#fff1a8');
  return art;
}
