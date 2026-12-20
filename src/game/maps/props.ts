import { TextureKeys } from '../art/textureKeys';

/** Kinds of props a map can place. Each has art, a footprint and (usually) collision. */
export const PROP_KINDS = [
  // Sandbox (outdoors).
  'tree',
  'bush',
  'rock',
  'fence',
  'sign',
  'board',
  // Tennis club (chapter 1).
  'net',
  'bench',
  'bench-racket',
  'ball-basket',
  'ball-machine',
  'racket-bag',
  'reception-desk',
  'trophy-case',
  'vending-machine',
  'water-cooler',
  'plant',
  'chairs',
  'doorway',
  // Wall hangings: placed on the bottom row of a wall, drawn up on its face.
  'window',
  'banner',
  'scoreboard',
  'clock',
  'photo-frame',
  'court-sign',
  'notice-board',
  // Ice rink (chapter 2).
  'rental-counter',
  'skate-shelves',
  'bench-skates',
  'lockers',
  'winter-tree',
  'photo-spot',
  'cocoa-stand',
  'skate-aid',
  'resurfacer',
  'bleachers',
  'snowman',
  // Hung on the rink's walls (or, for the sign, on its boards).
  'rink-sign',
  'string-lights',
  'snowflake-banner',
  'wreath',
  'arena-sign',
  'hockey-banner',
  'skating-banner',
  'hockey-scoreboard',
  'skate-night-sign',
  // Park (chapter 3).
  'oak',
  'maple',
  'birch',
  'pine',
  'shrub',
  'park-bench',
  'picnic-table',
  'lamp-post',
  'trash-bin',
  'trail-sign',
  'viewer',
  'rail-fence',
  'flower-bed',
  'wildflowers',
  'log',
  'stump',
  'boulder',
  'birdhouse',
  'reeds',
  'photo-post',
] as const;

export type PropKind = (typeof PROP_KINDS)[number];

export interface PropSpec {
  readonly texture: string;
  /**
   * Footprint width in tiles (default 1). A prop at (x, y) covers tiles x … x + width − 1
   * of row y, and its art is centered on them.
   */
  readonly width?: number;
  /** Collision box at the prop's base, in pixels (also where it can be interacted with). */
  readonly body: { readonly width: number; readonly height: number };
  /** False for things nobody bumps into: wall hangings, door frames. Default true. */
  readonly solid?: boolean;
  /** Pixels the art is raised above its base, for things hanging on a wall. */
  readonly lift?: number;
  readonly shadow?: string;
  /** Tall enough to hide a character standing behind it (fades when that happens). */
  readonly tall?: boolean;
  /**
   * Rows of tiles it stands on, counting up from its base row (a house is several tiles
   * deep). Default 1. All of them are blocked when it is solid.
   */
  readonly depth?: number;
  /** Lettering the map can choose with `"text"` (signs, shop fronts), and its limits. */
  readonly lettering?: PropLettering;
}

/** What a lettered prop can say: up to `lines` lines, each at most `width` pixels. */
export interface PropLettering {
  readonly lines: number;
  readonly width: number;
  /** What it says when the map doesn't choose. */
  readonly text: readonly string[];
}

/** Texture key of a painted chapter prop (see art/clubProps.ts, rinkProps.ts, parkProps.ts). */
export function propTextureKey(kind: PropKind): string {
  return `prop-${kind}`;
}

const club = (kind: PropKind, spec: Omit<PropSpec, 'texture'>): PropSpec => ({
  texture: propTextureKey(kind),
  ...spec,
});

const hanging = (kind: PropKind, width: number, lift: number): PropSpec =>
  club(kind, { width, body: { width: width * 16 - 4, height: 4 }, solid: false, lift });

export const PROP_SPECS: Readonly<Record<PropKind, PropSpec>> = {
  tree: {
    texture: TextureKeys.Tree,
    body: { width: 10, height: 6 },
    shadow: TextureKeys.ShadowLarge,
    tall: true,
  },
  bush: {
    texture: TextureKeys.Bush,
    body: { width: 14, height: 7 },
    shadow: TextureKeys.ShadowSmall,
  },
  rock: {
    texture: TextureKeys.Rock,
    body: { width: 14, height: 6 },
    shadow: TextureKeys.ShadowSmall,
  },
  fence: { texture: TextureKeys.Fence, body: { width: 16, height: 5 } },
  sign: {
    texture: TextureKeys.Sign,
    body: { width: 8, height: 4 },
    shadow: TextureKeys.ShadowSmall,
  },
  board: {
    texture: TextureKeys.MemoryBoard,
    body: { width: 12, height: 4 },
    shadow: TextureKeys.ShadowSmall,
  },
  net: club('net', { width: 10, body: { width: 160, height: 4 } }),
  bench: club('bench', { width: 2, body: { width: 30, height: 6 } }),
  'bench-racket': club('bench-racket', { width: 2, body: { width: 30, height: 6 } }),
  'ball-basket': club('ball-basket', {
    body: { width: 12, height: 5 },
    shadow: TextureKeys.ShadowSmall,
  }),
  'ball-machine': club('ball-machine', {
    body: { width: 16, height: 6 },
    shadow: TextureKeys.ShadowLarge,
  }),
  'racket-bag': club('racket-bag', { width: 2, body: { width: 24, height: 6 } }),
  'reception-desk': club('reception-desk', { width: 4, body: { width: 64, height: 10 } }),
  'trophy-case': club('trophy-case', { width: 2, body: { width: 30, height: 6 } }),
  'vending-machine': club('vending-machine', { body: { width: 16, height: 6 } }),
  'water-cooler': club('water-cooler', { body: { width: 10, height: 5 } }),
  plant: club('plant', {
    body: { width: 10, height: 5 },
    shadow: TextureKeys.ShadowSmall,
    tall: true,
  }),
  chairs: club('chairs', { width: 3, body: { width: 46, height: 6 } }),
  doorway: club('doorway', { width: 2, body: { width: 32, height: 4 }, solid: false }),
  window: hanging('window', 2, 6),
  banner: hanging('banner', 2, 4),
  scoreboard: hanging('scoreboard', 2, 8),
  clock: hanging('clock', 1, 12),
  'photo-frame': hanging('photo-frame', 1, 8),
  'court-sign': hanging('court-sign', 1, 12),
  'notice-board': hanging('notice-board', 2, 6),
  'rental-counter': club('rental-counter', { width: 4, body: { width: 64, height: 10 } }),
  'skate-shelves': club('skate-shelves', { width: 3, body: { width: 48, height: 6 }, tall: true }),
  'bench-skates': club('bench-skates', { width: 2, body: { width: 30, height: 6 } }),
  lockers: club('lockers', { width: 2, body: { width: 32, height: 6 }, tall: true }),
  'winter-tree': club('winter-tree', {
    width: 2,
    body: { width: 22, height: 6 },
    shadow: TextureKeys.ShadowLarge,
    tall: true,
  }),
  'photo-spot': club('photo-spot', { width: 2, body: { width: 30, height: 5 } }),
  'cocoa-stand': club('cocoa-stand', { width: 3, body: { width: 48, height: 8 }, tall: true }),
  'skate-aid': club('skate-aid', {
    body: { width: 12, height: 5 },
    shadow: TextureKeys.ShadowSmall,
  }),
  resurfacer: club('resurfacer', { width: 3, body: { width: 48, height: 8 } }),
  bleachers: club('bleachers', { width: 4, body: { width: 64, height: 10 } }),
  snowman: club('snowman', { body: { width: 12, height: 5 }, shadow: TextureKeys.ShadowSmall }),
  'rink-sign': hanging('rink-sign', 1, 5),
  'string-lights': hanging('string-lights', 3, 14),
  'snowflake-banner': hanging('snowflake-banner', 3, 16),
  wreath: hanging('wreath', 1, 14),
  'arena-sign': hanging('arena-sign', 4, 8),
  'hockey-banner': hanging('hockey-banner', 2, 6),
  'skating-banner': hanging('skating-banner', 2, 2),
  'hockey-scoreboard': hanging('hockey-scoreboard', 3, 4),
  'skate-night-sign': club('skate-night-sign', { width: 2, body: { width: 24, height: 4 } }),
  oak: club('oak', { body: { width: 10, height: 6 }, shadow: TextureKeys.ShadowLarge, tall: true }),
  maple: club('maple', {
    body: { width: 10, height: 6 },
    shadow: TextureKeys.ShadowLarge,
    tall: true,
  }),
  birch: club('birch', {
    body: { width: 8, height: 5 },
    shadow: TextureKeys.ShadowSmall,
    tall: true,
  }),
  pine: club('pine', {
    body: { width: 8, height: 5 },
    shadow: TextureKeys.ShadowLarge,
    tall: true,
  }),
  shrub: club('shrub', { body: { width: 14, height: 6 }, shadow: TextureKeys.ShadowSmall }),
  'park-bench': club('park-bench', { width: 2, body: { width: 30, height: 6 } }),
  'picnic-table': club('picnic-table', { width: 3, body: { width: 46, height: 10 } }),
  'lamp-post': club('lamp-post', { body: { width: 6, height: 4 } }),
  'trash-bin': club('trash-bin', {
    body: { width: 10, height: 5 },
    shadow: TextureKeys.ShadowSmall,
  }),
  'trail-sign': club('trail-sign', { width: 2, body: { width: 26, height: 4 } }),
  viewer: club('viewer', { body: { width: 8, height: 4 }, shadow: TextureKeys.ShadowSmall }),
  'rail-fence': club('rail-fence', { body: { width: 16, height: 5 } }),
  'flower-bed': club('flower-bed', { width: 3, body: { width: 44, height: 8 } }),
  wildflowers: club('wildflowers', { body: { width: 10, height: 4 } }),
  log: club('log', { width: 2, body: { width: 26, height: 6 } }),
  stump: club('stump', { body: { width: 10, height: 5 }, shadow: TextureKeys.ShadowSmall }),
  boulder: club('boulder', { body: { width: 14, height: 6 }, shadow: TextureKeys.ShadowSmall }),
  birdhouse: club('birdhouse', { body: { width: 4, height: 3 } }),
  reeds: club('reeds', { body: { width: 12, height: 4 }, solid: false }),
  'photo-post': club('photo-post', { body: { width: 6, height: 4 } }),
};

/** Footprint width in tiles. */
export function propWidth(kind: PropKind): number {
  return PROP_SPECS[kind].width ?? 1;
}

/** Footprint depth in tiles (rows, counting up from the base row). */
export function propDepth(kind: PropKind): number {
  return PROP_SPECS[kind].depth ?? 1;
}

/** Every tile a prop stands on: `width` tiles from x, `depth` rows up to y. */
export function propTiles(prop: {
  readonly kind: PropKind;
  readonly x: number;
  readonly y: number;
}): Array<{ x: number; y: number }> {
  const tiles: Array<{ x: number; y: number }> = [];
  for (let dy = propDepth(prop.kind) - 1; dy >= 0; dy--) {
    for (let dx = 0; dx < propWidth(prop.kind); dx++)
      tiles.push({ x: prop.x + dx, y: prop.y - dy });
  }
  return tiles;
}

/** Texture key of a lettered prop saying something other than its default. */
export function letteredTextureKey(kind: PropKind, lines: readonly string[]): string {
  return `${propTextureKey(kind)}:${lines.join('|')}`;
}

export function isSolidProp(kind: PropKind): boolean {
  return PROP_SPECS[kind].solid !== false;
}
