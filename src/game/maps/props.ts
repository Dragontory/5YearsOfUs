import { GLOW, type GlowSpot } from './glow';
import { TextureKeys } from '../art/textureKeys';
import {
  CANDLES_ART,
  FLOATING_CANDLES,
  GAZEBO_ART,
  GAZEBO_LIGHTS,
  MEMORY_LINE_ART,
  ROSE_ARCH_ART,
  ROSE_ARCH_LIGHTS,
  fairyLightGlows,
} from '../art/gardenProps';
import { CARVED_TEXT_WIDTH } from '../art/secretArt';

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
  // The suburbs (chapter 4).
  'house-colonial',
  'house-ranch',
  'house-cape',
  'house-split',
  'shop-red',
  'shop-green',
  'shop-blue',
  'shop-gold',
  'car-red',
  'car-blue',
  'car-silver',
  'car-green',
  'mailbox',
  'hydrant',
  'stop-sign',
  'street-sign',
  'picket-fence',
  'hedge',
  'basketball-hoop',
  'garbage-bins',
  'town-sign',
  'neighborhood-sign',
  'zoo-fence',
  'zoo-sign',
  'info-board',
  'food-stall',
  'gift-shop',
  'zoo-arch',
  'acacia',
  'bamboo',
  'climbing-frame',
  'lantern-gate',
  'lion-lantern',
  'dragon-lantern',
  'panda-lantern',
  'lotus-lantern',
  'lantern-post',
  'lantern-tree',
  'lantern-tunnel',
  'festival-sign',
  // The Ohio State campus (chapter 6).
  'thompson-library',
  'ohio-stadium',
  'orton-hall',
  'university-hall',
  'campus-hall',
  'building-sign',
  'campus-gate',
  'direction-sign',
  'buckeye',
  'campus-lamp',
  'campus-bench',
  'bike-rack',
  'campus-map',
  'lawn-blanket',
  'lake-fountain',
  // UC San Diego and La Jolla (chapter 7).
  'geisel-library',
  'student-center',
  'campus-building',
  'trolley',
  'trolley-shelter',
  'cafe-coral',
  'cafe-teal',
  'cafe-yellow',
  'patio-table',
  'club-table',
  'eucalyptus',
  'fan-palm',
  'date-palm',
  'jacaranda',
  'lifeguard-tower',
  'coast-railing',
  'campus-sign',
  'coast-sign',
  'surfboards',
  // The theme park (chapter 8).
  'fairytale-castle',
  'storefront-pink',
  'storefront-mint',
  'storefront-blue',
  'storefront-yellow',
  'town-hall',
  'train-station',
  'berm-tunnel',
  'gas-lamp',
  'flagpole',
  'ticket-booth',
  'turnstile',
  'ride-sign',
  'topiary',
  'churro-cart',
  'popcorn-cart',
  'ice-cream-cart',
  'balloon-cart',
  'carousel',
  'teacups',
  'rocket-spinner',
  'snow-mountain',
  // The rest of the resort (chapter 8): the lands around the castle, and the second park.
  'space-mountain',
  'thunder-mountain',
  'haunted-mansion',
  'pirates-house',
  'jungle-temple',
  'jungle-boat',
  'river-raft',
  'park-gate',
  'carthay-theatre',
  'grizzly-peak',
  'pier-coaster',
  'ferris-wheel',
  'red-rocks',
  'drop-tower',
  // Newport Beach (chapter 9).
  'beach-umbrella',
  'beach-chairs',
  'sandcastle',
  'seashell',
  'dory',
  'fish-market',
  'volleyball-net',
  'beach-cruisers',
  'pier-shack',
  'cottage-blue',
  'cottage-yellow',
  'cottage-mint',
  'cottage-pink',
  'tower-viewer',
  // Chapter 10: the night market.
  'noren',
  'noren-red',
  'shop-sign',
  'neon-sign',
  'red-lantern',
  'shop-window',
  'menu-board',
  'wall-menu',
  'stock-pots',
  'ramen-counter',
  'stools',
  'ramen-table',
  'sushi-belt',
  'wall-scroll',
  'host-stand',
  'bbq-table',
  'kimchi-jars',
  'boba-stall',
  'sweets-stall',
  'coffee-stall',
  'dumpling-stall',
  'meal-counter',
  'skewer-grill',
  'market-table',
  'drinks-table',
  'market-arch',
  'gallery-wall',
  'garden-gate',
  'path-lantern',
  // Chapter 10's food places: a wide name sign, the dumpling house, the cheesecake
  // place, the kitchen, restaurant fronts and stalls along the street.
  'name-sign',
  'dumpling-window',
  'round-table',
  'cheesecake-case',
  'booth',
  'stove',
  'kitchen-counter',
  'kitchen-sink',
  'fridge',
  'pot-rack',
  'kitchen-table',
  'burrito-bar',
  'wing-shop',
  'burger-stand',
  'mezze-bar',
  'wok-house',
  'pho-house',
  'taco-stand',
  'korean-stall',
  'mango-stall',
  // Chapter 11: the anniversary garden.
  'gazebo',
  'rose-arch',
  'glowbells',
  'glow-roses',
  'moonflowers',
  'fairy-lights',
  'memory-line',
  'floating-candles',
  'blossom-tree',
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
  'stargazing-bench',
  'telescope',
  'book-stand',
  'carved-tree',
  'folded-note',
  'tucked-photo',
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
  /** Where it glows at night (lanterns). */
  readonly glow?: readonly GlowSpot[];
  /**
   * A light along the way on (chapter 10's garden lanterns and gate): dark until the
   * chapter is done, then lit (its texture `prop-<kind>-lit`, if it has one), its glow
   * too. In a garden that lights up as she arrives (chapter 11), the lights come on then.
   */
  readonly way?: boolean;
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

/** A house: several tiles wide and three deep, tall enough to walk behind. */
const house = (kind: PropKind, width: number): PropSpec =>
  club(kind, { width, depth: 3, body: { width: width * 16 - 2, height: 44 }, tall: true });

/** A shop front, 4 tiles wide and 2 deep, with its name on the sign. */
const shop = (kind: PropKind): PropSpec =>
  club(kind, {
    width: 4,
    depth: 2,
    body: { width: 62, height: 28 },
    tall: true,
    lettering: { lines: 1, width: 54, text: ['SHOP'] },
  });

/** A beach cottage, 5 tiles wide and 3 deep, its windows lit in the evening. */
const cottage = (kind: PropKind): PropSpec =>
  club(kind, {
    width: 5,
    depth: 3,
    body: { width: 76, height: 44 },
    tall: true,
    glow: [
      [-20, -36],
      [0, -36],
      [20, -36],
      [-20, -13],
      [21, -13],
    ].map(([x, y]) => ({ x: x!, y: y!, rx: 10, ry: 8, color: GLOW.warm, strength: 0.45 })),
  });

/** A cafe on the coast, 5 tiles wide and 2 deep, with its name on the sign. */
const cafe = (kind: PropKind): PropSpec =>
  club(kind, {
    width: 5,
    depth: 2,
    body: { width: 78, height: 28 },
    tall: true,
    lettering: { lines: 1, width: 52, text: ['CAFE'] },
  });

/**
 * A shop on the main street, 5 tiles wide and 3 deep, with its name on the sign and
 * marquee lights along the cornice.
 */
const storefront = (kind: PropKind): PropSpec =>
  club(kind, {
    width: 5,
    depth: 3,
    body: { width: 78, height: 44 },
    tall: true,
    lettering: { lines: 1, width: 60, text: ['SHOP'] },
    glow: [
      { x: 0, y: -78, rx: 42, ry: 8, color: GLOW.gold, strength: 0.6 },
      { x: 0, y: -46, rx: 34, ry: 10, color: GLOW.warm, strength: 0.35 },
      { x: -22, y: -14, rx: 14, ry: 10, color: GLOW.warm, strength: 0.55 },
      { x: 22, y: -14, rx: 14, ry: 10, color: GLOW.warm, strength: 0.55 },
    ],
  });

/** A food cart, 2 tiles, glowing under its canopy at night. */
const cart = (kind: PropKind, glow: boolean): PropSpec =>
  club(kind, {
    width: 2,
    body: { width: 28, height: 8 },
    tall: true,
    ...(glow ? { glow: [{ x: 0, y: -24, rx: 18, ry: 12, color: GLOW.warm, strength: 0.55 }] } : {}),
  });

/** A parked car, side on, 2 tiles long. */
const car = (kind: PropKind): PropSpec =>
  club(kind, { width: 2, body: { width: 30, height: 8 }, shadow: TextureKeys.ShadowLarge });

const hanging = (kind: PropKind, width: number, lift: number): PropSpec =>
  club(kind, { width, body: { width: width * 16 - 4, height: 4 }, solid: false, lift });

/** Flowers that glow at night (dark until the garden lights up). */
const glowFlowers = (kind: PropKind, color: number): PropSpec =>
  club(kind, {
    body: { width: 10, height: 4 },
    solid: false,
    way: true,
    glow: [{ x: 0, y: -8, rx: 13, ry: 10, color, strength: 0.75 }],
  });

/** A keepsake on a stone pedestal, glowing softly once the garden lights up. */
const keepsake = (kind: PropKind): PropSpec =>
  club(kind, {
    body: { width: 12, height: 6 },
    way: true,
    glow: [{ x: 0, y: -24, rx: 10, ry: 9, color: GLOW.gold, strength: 0.5 }],
  });

/**
 * A restaurant front on the street, 5 tiles wide and 2 deep: its name on the sign along
 * the roof, a lit window showing its food, a door. Glows at night.
 */
const eatery = (kind: PropKind, text: string): PropSpec =>
  club(kind, {
    width: 5,
    depth: 2,
    body: { width: 78, height: 28 },
    tall: true,
    lettering: { lines: 1, width: 62, text: [text] },
    glow: [
      { x: 0, y: -59, rx: 34, ry: 7, color: GLOW.warm, strength: 0.45 },
      { x: -12, y: -24, rx: 24, ry: 12, color: GLOW.warm, strength: 0.5 },
      { x: 26, y: -28, rx: 8, ry: 10, color: GLOW.warm, strength: 0.45 },
    ],
  });

/** A market stall, 4 or 5 tiles wide and 2 deep, its name on the board on top. */
const stall = (kind: PropKind, tiles: 4 | 5, text: string): PropSpec =>
  club(kind, {
    width: tiles,
    depth: 2,
    body: { width: tiles * 16 - 2, height: 24 },
    tall: true,
    lettering: { lines: 1, width: tiles === 4 ? 50 : 66, text: [text] },
    glow: [
      { x: 0, y: -35, rx: tiles * 8, ry: 7, color: GLOW.gold, strength: 0.55 },
      { x: 0, y: -24, rx: tiles * 7, ry: 12, color: GLOW.warm, strength: 0.45 },
    ],
  });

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
  'house-colonial': house('house-colonial', 5),
  'house-ranch': house('house-ranch', 6),
  'house-cape': house('house-cape', 5),
  'house-split': house('house-split', 6),
  'shop-red': shop('shop-red'),
  'shop-green': shop('shop-green'),
  'shop-blue': shop('shop-blue'),
  'shop-gold': shop('shop-gold'),
  'car-red': car('car-red'),
  'car-blue': car('car-blue'),
  'car-silver': car('car-silver'),
  'car-green': car('car-green'),
  mailbox: club('mailbox', { body: { width: 6, height: 4 } }),
  hydrant: club('hydrant', { body: { width: 10, height: 5 }, shadow: TextureKeys.ShadowSmall }),
  'stop-sign': club('stop-sign', { body: { width: 4, height: 4 } }),
  'street-sign': club('street-sign', { body: { width: 4, height: 4 } }),
  'picket-fence': club('picket-fence', { body: { width: 16, height: 5 } }),
  hedge: club('hedge', { body: { width: 16, height: 8 } }),
  'basketball-hoop': club('basketball-hoop', { body: { width: 4, height: 4 }, tall: true }),
  'garbage-bins': club('garbage-bins', { body: { width: 14, height: 5 } }),
  'town-sign': club('town-sign', {
    width: 3,
    body: { width: 46, height: 6 },
    lettering: { lines: 2, width: 42, text: ['WELCOME'] },
  }),
  'neighborhood-sign': club('neighborhood-sign', {
    width: 3,
    body: { width: 46, height: 6 },
    lettering: { lines: 2, width: 32, text: ['WELCOME', 'HOME'] },
  }),
  // The zoo (chapter 5). An exhibit's fence stands on the front row of its ground, which
  // is solid already, so the fence itself isn't.
  'zoo-fence': club('zoo-fence', { body: { width: 16, height: 4 }, solid: false }),
  'zoo-sign': club('zoo-sign', {
    width: 3,
    body: { width: 44, height: 5 },
    lettering: { lines: 2, width: 44, text: ['EXHIBIT'] },
  }),
  'info-board': club('info-board', { body: { width: 8, height: 4 } }),
  'food-stall': club('food-stall', {
    width: 3,
    body: { width: 46, height: 10 },
    tall: true,
    lettering: { lines: 1, width: 44, text: ['SNACKS'] },
    glow: [{ x: 0, y: -20, rx: 28, ry: 14, color: GLOW.warm, strength: 0.6 }],
  }),
  'gift-shop': club('gift-shop', {
    width: 5,
    depth: 2,
    body: { width: 76, height: 26 },
    tall: true,
    lettering: { lines: 1, width: 56, text: ['GIFT SHOP'] },
  }),
  // Walked under: the paths go through it.
  'zoo-arch': club('zoo-arch', {
    width: 6,
    body: { width: 92, height: 4 },
    solid: false,
    tall: true,
    lettering: { lines: 2, width: 84, text: ['WELCOME TO', 'THE ZOO'] },
  }),
  acacia: club('acacia', {
    body: { width: 8, height: 5 },
    shadow: TextureKeys.ShadowLarge,
    tall: true,
  }),
  bamboo: club('bamboo', { body: { width: 12, height: 5 }, tall: true }),
  'climbing-frame': club('climbing-frame', {
    width: 2,
    body: { width: 28, height: 5 },
    tall: true,
  }),
  // The lantern festival. Walked under, like the arch.
  'lantern-gate': club('lantern-gate', {
    width: 6,
    body: { width: 92, height: 4 },
    solid: false,
    tall: true,
    lettering: { lines: 2, width: 64, text: ['LANTERN', 'FESTIVAL'] },
    glow: [
      { x: 0, y: -45, rx: 40, ry: 14, color: GLOW.red, strength: 0.5 },
      ...[-38, -26, -12, 12, 26, 38].map((x) => ({
        x,
        y: -28,
        rx: 12,
        ry: 12,
        color: GLOW.red,
      })),
    ],
  }),
  'lion-lantern': club('lion-lantern', {
    width: 2,
    body: { width: 26, height: 7 },
    tall: true,
    glow: [{ x: 0, y: -18, rx: 24, ry: 22, color: GLOW.gold, strength: 0.75 }],
  }),
  'dragon-lantern': club('dragon-lantern', {
    width: 8,
    depth: 2,
    body: { width: 120, height: 20 },
    tall: true,
    glow: [
      { x: -44, y: -39, rx: 22, ry: 16, color: GLOW.green, strength: 0.6 },
      { x: -19, y: -35, rx: 22, ry: 16, color: GLOW.green, strength: 0.6 },
      { x: 6, y: -22, rx: 22, ry: 16, color: GLOW.green, strength: 0.6 },
      { x: 31, y: -20, rx: 22, ry: 16, color: GLOW.green, strength: 0.6 },
      { x: 51, y: -28, rx: 20, ry: 16, color: GLOW.gold, strength: 0.8 },
    ],
  }),
  'panda-lantern': club('panda-lantern', {
    width: 2,
    body: { width: 22, height: 7 },
    glow: [{ x: 0, y: -14, rx: 20, ry: 18, color: GLOW.blue, strength: 0.55 }],
  }),
  // Floats on the water.
  'lotus-lantern': club('lotus-lantern', {
    body: { width: 14, height: 4 },
    solid: false,
    glow: [{ x: 0, y: -6, rx: 13, ry: 9, color: GLOW.pink, strength: 0.8 }],
  }),
  'lantern-post': club('lantern-post', {
    body: { width: 4, height: 3 },
    tall: true,
    glow: [{ x: 3, y: -29, rx: 15, ry: 15, color: GLOW.red, strength: 0.85 }],
  }),
  'lantern-tree': club('lantern-tree', {
    width: 3,
    body: { width: 12, height: 6 },
    tall: true,
    glow: [
      { x: -12, y: -42, rx: 18, ry: 16, color: GLOW.blue, strength: 0.6 },
      { x: 12, y: -42, rx: 18, ry: 16, color: GLOW.pink, strength: 0.6 },
      { x: 0, y: -54, rx: 18, ry: 14, color: GLOW.pink, strength: 0.5 },
    ],
  }),
  // Walked through.
  'lantern-tunnel': club('lantern-tunnel', {
    width: 3,
    body: { width: 44, height: 4 },
    solid: false,
    tall: true,
    glow: [
      { x: -18, y: -20, rx: 14, ry: 16, color: GLOW.pink, strength: 0.6 },
      { x: 0, y: -38, rx: 18, ry: 12, color: GLOW.gold, strength: 0.6 },
      { x: 18, y: -20, rx: 14, ry: 16, color: GLOW.blue, strength: 0.6 },
    ],
  }),
  'festival-sign': club('festival-sign', {
    width: 3,
    body: { width: 44, height: 5 },
    lettering: { lines: 2, width: 44, text: ['LANTERNS'] },
    glow: [
      { x: 0, y: -26, rx: 28, ry: 12, color: GLOW.red, strength: 0.45 },
      { x: -25, y: -9, rx: 10, ry: 10, color: GLOW.red },
      { x: 24, y: -9, rx: 10, ry: 10, color: GLOW.red },
    ],
  }),
  // The Ohio State campus (chapter 6). Buildings are deep and tall: she walks behind them
  // and they fade.
  'thompson-library': club('thompson-library', {
    width: 18,
    depth: 4,
    body: { width: 284, height: 60 },
    tall: true,
    lettering: { lines: 1, width: 120, text: ['LIBRARY'] },
  }),
  'ohio-stadium': club('ohio-stadium', {
    width: 16,
    depth: 3,
    body: { width: 252, height: 44 },
    tall: true,
    lettering: { lines: 1, width: 64, text: ['STADIUM'] },
  }),
  'orton-hall': club('orton-hall', {
    width: 8,
    depth: 3,
    body: { width: 124, height: 44 },
    tall: true,
  }),
  'university-hall': club('university-hall', {
    width: 10,
    depth: 3,
    body: { width: 156, height: 44 },
    tall: true,
  }),
  'campus-hall': club('campus-hall', {
    width: 8,
    depth: 3,
    body: { width: 124, height: 44 },
    tall: true,
    lettering: { lines: 1, width: 72, text: ['HALL'] },
  }),
  'building-sign': club('building-sign', {
    width: 3,
    body: { width: 46, height: 5 },
    lettering: { lines: 2, width: 40, text: ['HALL'] },
  }),
  // Walked through, like the zoo's arch.
  'campus-gate': club('campus-gate', {
    width: 6,
    body: { width: 92, height: 4 },
    solid: false,
    tall: true,
    lettering: { lines: 2, width: 72, text: ['UNIVERSITY'] },
  }),
  'direction-sign': club('direction-sign', {
    width: 3,
    body: { width: 6, height: 4 },
    lettering: { lines: 2, width: 40, text: ['THIS WAY'] },
  }),
  buckeye: club('buckeye', {
    body: { width: 10, height: 6 },
    shadow: TextureKeys.ShadowLarge,
    tall: true,
  }),
  'campus-lamp': club('campus-lamp', { body: { width: 6, height: 4 }, tall: true }),
  'campus-bench': club('campus-bench', { width: 2, body: { width: 30, height: 6 } }),
  'bike-rack': club('bike-rack', { width: 2, body: { width: 30, height: 6 } }),
  'campus-map': club('campus-map', { width: 2, body: { width: 26, height: 4 } }),
  'lawn-blanket': club('lawn-blanket', { width: 2, body: { width: 32, height: 10 } }),
  // Rises from the water, which is solid already.
  'lake-fountain': club('lake-fountain', { body: { width: 14, height: 4 }, solid: false }),
  // UC San Diego and La Jolla (chapter 7). The library's top floors reach out over the
  // tiles either side of its footprint.
  'geisel-library': club('geisel-library', {
    width: 12,
    depth: 4,
    body: { width: 164, height: 58 },
    tall: true,
  }),
  'student-center': club('student-center', {
    width: 12,
    depth: 3,
    body: { width: 188, height: 44 },
    tall: true,
    lettering: { lines: 1, width: 96, text: ['STUDENT CENTER'] },
  }),
  'campus-building': club('campus-building', {
    width: 9,
    depth: 3,
    body: { width: 140, height: 44 },
    tall: true,
    lettering: { lines: 1, width: 64, text: ['HALL'] },
  }),
  // On the track, which is solid ground.
  trolley: club('trolley', { width: 8, body: { width: 124, height: 10 }, tall: true }),
  'trolley-shelter': club('trolley-shelter', {
    width: 3,
    body: { width: 44, height: 6 },
    tall: true,
    lettering: { lines: 1, width: 36, text: ['TROLLEY'] },
  }),
  'cafe-coral': cafe('cafe-coral'),
  'cafe-teal': cafe('cafe-teal'),
  'cafe-yellow': cafe('cafe-yellow'),
  'patio-table': club('patio-table', { width: 2, body: { width: 28, height: 6 }, tall: true }),
  'club-table': club('club-table', { width: 2, body: { width: 30, height: 6 } }),
  eucalyptus: club('eucalyptus', {
    body: { width: 8, height: 6 },
    shadow: TextureKeys.ShadowLarge,
    tall: true,
  }),
  'fan-palm': club('fan-palm', {
    body: { width: 6, height: 5 },
    shadow: TextureKeys.ShadowSmall,
    tall: true,
  }),
  'date-palm': club('date-palm', {
    body: { width: 10, height: 6 },
    shadow: TextureKeys.ShadowLarge,
    tall: true,
  }),
  jacaranda: club('jacaranda', {
    body: { width: 10, height: 6 },
    shadow: TextureKeys.ShadowLarge,
    tall: true,
  }),
  'lifeguard-tower': club('lifeguard-tower', {
    width: 2,
    body: { width: 30, height: 8 },
    tall: true,
  }),
  'coast-railing': club('coast-railing', { body: { width: 16, height: 4 } }),
  'campus-sign': club('campus-sign', {
    width: 3,
    body: { width: 46, height: 5 },
    lettering: { lines: 2, width: 40, text: ['CAMPUS'] },
  }),
  'coast-sign': club('coast-sign', {
    width: 3,
    body: { width: 46, height: 5 },
    lettering: { lines: 2, width: 42, text: ['LA JOLLA'] },
  }),
  surfboards: club('surfboards', { width: 2, body: { width: 30, height: 6 }, tall: true }),
  // The theme park (chapter 8). The castle is walked through: the granite under its
  // wings is solid, its gate in the middle isn't.
  'fairytale-castle': club('fairytale-castle', {
    width: 16,
    depth: 5,
    body: { width: 252, height: 76 },
    solid: false,
    tall: true,
    glow: [
      { x: 0, y: -84, rx: 112, ry: 64, color: GLOW.pink, strength: 0.4 },
      { x: 0, y: -150, rx: 26, ry: 30, color: GLOW.blue, strength: 0.3 },
      { x: 0, y: -78, rx: 12, ry: 12, color: GLOW.warm, strength: 0.8 },
      { x: 0, y: -14, rx: 24, ry: 14, color: GLOW.warm, strength: 0.55 },
      ...[-7, 8, -36, 36].map((x) => ({
        x,
        y: Math.abs(x) > 10 ? -104 : -112,
        rx: 6,
        ry: 7,
        color: GLOW.warm,
        strength: 0.7,
      })),
      ...[-66, 66, -94, 94].map((x) => ({
        x,
        y: Math.abs(x) > 80 ? -67 : -85,
        rx: 7,
        ry: 8,
        color: GLOW.warm,
        strength: 0.7,
      })),
    ],
  }),
  'storefront-pink': storefront('storefront-pink'),
  'storefront-mint': storefront('storefront-mint'),
  'storefront-blue': storefront('storefront-blue'),
  'storefront-yellow': storefront('storefront-yellow'),
  'town-hall': club('town-hall', {
    width: 7,
    depth: 3,
    body: { width: 110, height: 44 },
    tall: true,
    lettering: { lines: 1, width: 56, text: ['CITY HALL'] },
    glow: [
      { x: 0, y: -58, rx: 34, ry: 10, color: GLOW.gold, strength: 0.45 },
      { x: 0, y: -80, rx: 10, ry: 10, color: GLOW.warm, strength: 0.7 },
      ...[-40, -22, 22, 40].map((x) => ({
        x,
        y: -40,
        rx: 8,
        ry: 10,
        color: GLOW.warm,
        strength: 0.55,
      })),
    ],
  }),
  // On the railroad's embankment, which is solid ground, in front of the track.
  'train-station': club('train-station', {
    width: 9,
    depth: 2,
    body: { width: 140, height: 28 },
    tall: true,
    lettering: { lines: 1, width: 100, text: ['STATION'] },
    glow: [
      { x: 0, y: -79, rx: 12, ry: 12, color: GLOW.warm, strength: 0.75 },
      { x: 0, y: -41, rx: 54, ry: 10, color: GLOW.gold, strength: 0.4 },
      ...[-46, -26, 32, 52].map((x) => ({
        x,
        y: -24,
        rx: 9,
        ry: 10,
        color: GLOW.warm,
        strength: 0.55,
      })),
    ],
  }),
  // Walked through, under the track.
  'berm-tunnel': club('berm-tunnel', {
    width: 3,
    depth: 4,
    body: { width: 44, height: 60 },
    solid: false,
    tall: true,
  }),
  'gas-lamp': club('gas-lamp', {
    body: { width: 6, height: 4 },
    tall: true,
    glow: [{ x: 0, y: -38, rx: 14, ry: 14, color: GLOW.warm, strength: 0.85 }],
  }),
  flagpole: club('flagpole', { body: { width: 14, height: 6 }, tall: true }),
  'ticket-booth': club('ticket-booth', {
    width: 3,
    body: { width: 40, height: 10 },
    tall: true,
    lettering: { lines: 1, width: 36, text: ['TICKETS'] },
    glow: [{ x: 0, y: -14, rx: 20, ry: 12, color: GLOW.warm, strength: 0.6 }],
  }),
  turnstile: club('turnstile', { body: { width: 10, height: 6 } }),
  'ride-sign': club('ride-sign', {
    width: 3,
    body: { width: 34, height: 4 },
    lettering: { lines: 2, width: 40, text: ['RIDE'] },
    glow: [{ x: 0, y: -27, rx: 28, ry: 14, color: GLOW.gold, strength: 0.6 }],
  }),
  topiary: club('topiary', { body: { width: 10, height: 6 }, tall: true }),
  'churro-cart': cart('churro-cart', true),
  'popcorn-cart': cart('popcorn-cart', true),
  'ice-cream-cart': cart('ice-cream-cart', false),
  'balloon-cart': cart('balloon-cart', false),
  // Rides: their riders go round on top (see maps/rides.ts). They block everything they
  // stand on, so nobody walks behind the riders.
  carousel: club('carousel', {
    width: 7,
    depth: 5,
    body: { width: 108, height: 76 },
    glow: [
      { x: 0, y: -66, rx: 58, ry: 14, color: GLOW.gold, strength: 0.7 },
      { x: 0, y: -40, rx: 42, ry: 22, color: GLOW.warm, strength: 0.4 },
    ],
  }),
  teacups: club('teacups', {
    width: 6,
    depth: 4,
    body: { width: 92, height: 58 },
    glow: [
      { x: 0, y: -56, rx: 16, ry: 14, color: GLOW.warm, strength: 0.7 },
      { x: 0, y: -26, rx: 44, ry: 18, color: GLOW.pink, strength: 0.3 },
    ],
  }),
  'rocket-spinner': club('rocket-spinner', {
    width: 5,
    depth: 5,
    body: { width: 76, height: 72 },
    glow: [
      { x: 0, y: -97, rx: 18, ry: 14, color: GLOW.warm, strength: 0.5 },
      { x: 0, y: -16, rx: 38, ry: 12, color: GLOW.blue, strength: 0.4 },
    ],
  }),
  // A mountain beyond the park, at its edge.
  'snow-mountain': club('snow-mountain', {
    width: 10,
    depth: 4,
    body: { width: 156, height: 56 },
    tall: true,
  }),
  // The lands around the castle.
  'space-mountain': club('space-mountain', {
    width: 9,
    depth: 4,
    body: { width: 140, height: 60 },
    tall: true,
    glow: [
      { x: 0, y: -14, rx: 16, ry: 9, color: GLOW.blue, strength: 0.75 },
      { x: 0, y: -86, rx: 12, ry: 10, color: GLOW.blue, strength: 0.45 },
      { x: -44, y: -10, rx: 10, ry: 6, color: GLOW.blue, strength: 0.4 },
      { x: 44, y: -10, rx: 10, ry: 6, color: GLOW.blue, strength: 0.4 },
    ],
  }),
  'thunder-mountain': club('thunder-mountain', {
    width: 9,
    depth: 4,
    body: { width: 140, height: 58 },
    tall: true,
    glow: [-48, -8, 32].map((x) => ({
      x,
      y: -42,
      rx: 8,
      ry: 6,
      color: GLOW.warm,
      strength: 0.55,
    })),
  }),
  'haunted-mansion': club('haunted-mansion', {
    width: 7,
    depth: 3,
    body: { width: 108, height: 44 },
    tall: true,
    glow: [
      { x: -34, y: -54, rx: 7, ry: 8, color: GLOW.green, strength: 0.4 },
      { x: 34, y: -54, rx: 7, ry: 8, color: GLOW.green, strength: 0.4 },
      { x: 0, y: -22, rx: 9, ry: 9, color: GLOW.warm, strength: 0.5 },
    ],
  }),
  'pirates-house': club('pirates-house', {
    width: 6,
    depth: 3,
    body: { width: 92, height: 44 },
    tall: true,
    lettering: { lines: 1, width: 52, text: ['PIRATES'] },
    glow: [
      ...[-36, 0, 36].map((x) => ({ x, y: -16, rx: 9, ry: 9, color: GLOW.warm, strength: 0.55 })),
      { x: 0, y: -34, rx: 26, ry: 8, color: GLOW.gold, strength: 0.45 },
    ],
  }),
  'jungle-temple': club('jungle-temple', {
    width: 6,
    depth: 3,
    body: { width: 92, height: 44 },
    tall: true,
    glow: [-19, 19].map((x) => ({ x, y: -40, rx: 10, ry: 12, color: GLOW.red, strength: 0.8 })),
  }),
  // On the jungle river: nobody walks on the water, so it needn't block anyone.
  'jungle-boat': club('jungle-boat', { width: 3, body: { width: 40, height: 10 }, solid: false }),
  'river-raft': club('river-raft', { width: 2, body: { width: 26, height: 8 }, solid: false }),
  // The second park. Its gate is walked under.
  'park-gate': club('park-gate', {
    width: 7,
    body: { width: 108, height: 8 },
    solid: false,
    tall: true,
    lettering: { lines: 2, width: 72, text: ['THE PARK'] },
    glow: [{ x: 0, y: -55, rx: 42, ry: 14, color: GLOW.gold, strength: 0.6 }],
  }),
  'carthay-theatre': club('carthay-theatre', {
    width: 8,
    depth: 3,
    body: { width: 124, height: 44 },
    tall: true,
    lettering: { lines: 1, width: 72, text: ['THEATRE'] },
    glow: [
      { x: 0, y: -45, rx: 42, ry: 10, color: GLOW.gold, strength: 0.75 },
      { x: 0, y: -85, rx: 11, ry: 14, color: GLOW.warm, strength: 0.6 },
      ...[-22, 0, 22].map((x) => ({ x, y: -18, rx: 9, ry: 9, color: GLOW.warm, strength: 0.5 })),
    ],
  }),
  'grizzly-peak': club('grizzly-peak', {
    width: 10,
    depth: 4,
    body: { width: 156, height: 56 },
    tall: true,
  }),
  'pier-coaster': club('pier-coaster', {
    width: 12,
    depth: 3,
    body: { width: 188, height: 40 },
    tall: true,
    glow: [-60, -10, 40, 80].map((x) => ({
      x,
      y: -40,
      rx: 12,
      ry: 8,
      color: GLOW.pink,
      strength: 0.45,
    })),
  }),
  // Its gondolas go round on top (see maps/rides.ts).
  'ferris-wheel': club('ferris-wheel', {
    width: 7,
    depth: 2,
    body: { width: 80, height: 24 },
    tall: true,
    glow: [
      ...Array.from({ length: 8 }, (_, i) => ({
        x: Math.round(Math.cos((i / 8) * Math.PI * 2) * 46),
        y: Math.round(-76 + Math.sin((i / 8) * Math.PI * 2) * 46),
        rx: 9,
        ry: 9,
        color: i % 2 ? GLOW.pink : GLOW.gold,
        strength: 0.6,
      })),
      { x: 0, y: -8, rx: 22, ry: 8, color: GLOW.warm, strength: 0.5 },
    ],
  }),
  'red-rocks': club('red-rocks', {
    width: 12,
    depth: 3,
    body: { width: 188, height: 40 },
    tall: true,
  }),
  'drop-tower': club('drop-tower', {
    width: 5,
    depth: 3,
    body: { width: 76, height: 44 },
    tall: true,
    glow: [
      ...[
        [-17, -126],
        [11, -118],
        [-3, -102],
        [17, -66],
        [-15, -50],
      ].map(([x, y]) => ({ x: x!, y: y!, rx: 6, ry: 6, color: GLOW.warm, strength: 0.55 })),
      { x: -18, y: -170, rx: 5, ry: 5, color: GLOW.red, strength: 0.8 },
      { x: 18, y: -174, rx: 5, ry: 5, color: GLOW.red, strength: 0.8 },
    ],
  }),
  // Newport Beach (chapter 9). The umbrella's pole is all there is to bump into.
  'beach-umbrella': club('beach-umbrella', {
    width: 2,
    body: { width: 6, height: 4 },
    shadow: TextureKeys.ShadowLarge,
    tall: true,
  }),
  'beach-chairs': club('beach-chairs', { width: 2, body: { width: 30, height: 6 } }),
  sandcastle: club('sandcastle', { body: { width: 16, height: 6 } }),
  seashell: club('seashell', { body: { width: 10, height: 4 }, shadow: TextureKeys.ShadowSmall }),
  dory: club('dory', { width: 3, body: { width: 46, height: 8 } }),
  'fish-market': club('fish-market', { width: 3, body: { width: 46, height: 10 }, tall: true }),
  'volleyball-net': club('volleyball-net', {
    width: 5,
    body: { width: 78, height: 4 },
    tall: true,
  }),
  'beach-cruisers': club('beach-cruisers', { width: 3, body: { width: 46, height: 6 } }),
  'pier-shack': club('pier-shack', {
    width: 5,
    depth: 2,
    body: { width: 72, height: 28 },
    tall: true,
    lettering: { lines: 1, width: 44, text: ['CAFE'] },
    glow: [
      { x: -23, y: -18, rx: 11, ry: 9, color: GLOW.warm, strength: 0.55 },
      { x: 23, y: -18, rx: 11, ry: 9, color: GLOW.warm, strength: 0.55 },
      { x: 0, y: -12, rx: 9, ry: 10, color: GLOW.warm, strength: 0.45 },
    ],
  }),
  'cottage-blue': cottage('cottage-blue'),
  'cottage-yellow': cottage('cottage-yellow'),
  'cottage-mint': cottage('cottage-mint'),
  'cottage-pink': cottage('cottage-pink'),
  'tower-viewer': club('tower-viewer', {
    body: { width: 8, height: 4 },
    shadow: TextureKeys.ShadowSmall,
    tall: true,
  }),
  // The night market. Curtains, signs, lanterns and menus hang on the walls.
  noren: hanging('noren', 2, 14),
  'noren-red': hanging('noren-red', 2, 14),
  'shop-sign': club('shop-sign', {
    width: 3,
    body: { width: 44, height: 4 },
    solid: false,
    lift: 18,
    lettering: { lines: 1, width: 36, text: ['RAMEN'] },
    glow: [{ x: 0, y: -13, rx: 14, ry: 8, color: GLOW.warm, strength: 0.5 }],
  }),
  'neon-sign': club('neon-sign', {
    width: 3,
    body: { width: 44, height: 4 },
    solid: false,
    lift: 18,
    lettering: { lines: 2, width: 30, text: ['BBQ'] },
    glow: [{ x: 0, y: -7, rx: 26, ry: 11, color: GLOW.pink, strength: 0.65 }],
  }),
  'red-lantern': club('red-lantern', {
    body: { width: 8, height: 4 },
    solid: false,
    lift: 14,
    glow: [{ x: 0, y: -8, rx: 13, ry: 13, color: GLOW.red, strength: 0.75 }],
  }),
  'shop-window': club('shop-window', {
    width: 2,
    body: { width: 28, height: 4 },
    solid: false,
    lift: 6,
    glow: [{ x: 0, y: -9, rx: 17, ry: 11, color: GLOW.warm, strength: 0.55 }],
  }),
  'menu-board': club('menu-board', { body: { width: 10, height: 4 } }),
  'wall-menu': hanging('wall-menu', 2, 10),
  'stock-pots': club('stock-pots', { width: 2, body: { width: 32, height: 10 }, tall: true }),
  'ramen-counter': club('ramen-counter', { width: 5, body: { width: 80, height: 12 } }),
  stools: club('stools', { width: 5, body: { width: 76, height: 4 }, solid: false }),
  'ramen-table': club('ramen-table', { width: 2, body: { width: 30, height: 8 } }),
  // The plates go round it (maps/rides.ts).
  'sushi-belt': club('sushi-belt', { width: 8, depth: 2, body: { width: 120, height: 24 } }),
  'wall-scroll': hanging('wall-scroll', 1, 8),
  'host-stand': club('host-stand', { body: { width: 12, height: 6 } }),
  'bbq-table': club('bbq-table', {
    width: 2,
    body: { width: 30, height: 8 },
    tall: true,
    glow: [{ x: 0, y: -15, rx: 14, ry: 10, color: GLOW.red, strength: 0.6 }],
  }),
  'kimchi-jars': club('kimchi-jars', { width: 2, body: { width: 30, height: 8 } }),
  'boba-stall': stall('boba-stall', 4, 'BOBA'),
  'sweets-stall': stall('sweets-stall', 4, 'SWEETS'),
  'coffee-stall': stall('coffee-stall', 4, 'CAFE'),
  'dumpling-stall': stall('dumpling-stall', 4, 'DUMPLINGS'),
  'meal-counter': stall('meal-counter', 5, 'MAKE A MEAL'),
  'skewer-grill': club('skewer-grill', {
    width: 2,
    body: { width: 28, height: 8 },
    tall: true,
    glow: [{ x: 0, y: -12, rx: 18, ry: 10, color: GLOW.red, strength: 0.6 }],
  }),
  'market-table': club('market-table', { width: 2, body: { width: 26, height: 8 } }),
  'drinks-table': club('drinks-table', { width: 2, body: { width: 26, height: 8 } }),
  // Walked under.
  'market-arch': club('market-arch', {
    width: 6,
    body: { width: 92, height: 4 },
    solid: false,
    tall: true,
    lettering: { lines: 2, width: 40, text: ['NIGHT', 'MARKET'] },
    glow: [-30, 30].map((x) => ({
      x,
      y: -43,
      rx: 12,
      ry: 12,
      color: GLOW.red,
      strength: 0.7,
    })),
  }),
  'gallery-wall': club('gallery-wall', {
    width: 6,
    body: { width: 94, height: 8 },
    tall: true,
    lettering: { lines: 1, width: 60, text: ['FOOD MEMORIES'] },
    glow: [
      ...[-37, -31, 32, 38].map((x) => ({
        x,
        y: -49,
        rx: 8,
        ry: 8,
        color: GLOW.gold,
        strength: 0.6,
      })),
      { x: 0, y: -28, rx: 46, ry: 18, color: GLOW.warm, strength: 0.3 },
    ],
  }),
  // The way on: dark until the chapter is done. The gate is walked under.
  'garden-gate': club('garden-gate', {
    width: 3,
    body: { width: 44, height: 4 },
    solid: false,
    tall: true,
    way: true,
    glow: [5, 11, 18, 24, 30, 36, 43, 49].map((x) => {
      const t = (x - 27) / 25;
      return {
        x: x - 27,
        y: Math.round(10 + 12 * t * t) - 62,
        rx: 7,
        ry: 7,
        color: GLOW.gold,
        strength: 0.75,
      };
    }),
  }),
  // The food places (art/eateryProps.ts).
  'name-sign': club('name-sign', {
    width: 4,
    body: { width: 60, height: 4 },
    solid: false,
    lift: 18,
    lettering: { lines: 2, width: 56, text: ['RESTAURANT'] },
    glow: [{ x: 0, y: -10, rx: 26, ry: 9, color: GLOW.warm, strength: 0.5 }],
  }),
  'dumpling-window': club('dumpling-window', {
    width: 6,
    body: { width: 92, height: 4 },
    solid: false,
    lift: 3,
    glow: [{ x: 0, y: -18, rx: 44, ry: 12, color: GLOW.warm, strength: 0.35 }],
  }),
  'round-table': club('round-table', { width: 2, body: { width: 30, height: 8 } }),
  'cheesecake-case': club('cheesecake-case', {
    width: 4,
    body: { width: 62, height: 10 },
    glow: [{ x: 0, y: -26, rx: 30, ry: 10, color: GLOW.warm, strength: 0.45 }],
  }),
  booth: club('booth', { width: 3, body: { width: 46, height: 12 } }),
  stove: club('stove', { width: 2, body: { width: 30, height: 10 } }),
  'kitchen-counter': club('kitchen-counter', { width: 3, body: { width: 46, height: 10 } }),
  'kitchen-sink': club('kitchen-sink', { width: 2, body: { width: 30, height: 10 } }),
  fridge: club('fridge', { body: { width: 14, height: 10 }, tall: true }),
  'pot-rack': hanging('pot-rack', 3, 10),
  'kitchen-table': club('kitchen-table', { width: 2, body: { width: 30, height: 8 } }),
  'burrito-bar': eatery('burrito-bar', 'BURRITOS'),
  'wing-shop': eatery('wing-shop', 'WINGS'),
  'burger-stand': eatery('burger-stand', 'BURGERS'),
  'mezze-bar': eatery('mezze-bar', 'MEZZE'),
  'wok-house': eatery('wok-house', 'WOK'),
  'pho-house': eatery('pho-house', 'PHO'),
  'taco-stand': stall('taco-stand', 5, 'TACOS'),
  'korean-stall': stall('korean-stall', 5, 'KOREAN FOOD'),
  'mango-stall': stall('mango-stall', 5, 'MANGO'),
  'path-lantern': club('path-lantern', {
    body: { width: 6, height: 4 },
    tall: true,
    way: true,
    glow: [{ x: 0, y: -19, rx: 15, ry: 13, color: GLOW.gold, strength: 0.85 }],
  }),
  // Chapter 11: the anniversary garden. Its lights are dark until the garden lights up.
  gazebo: club('gazebo', {
    width: 5,
    depth: 3,
    body: { width: 78, height: 40 },
    tall: true,
    way: true,
    glow: [
      ...GAZEBO_LIGHTS.map((x, i) => ({
        x: x - GAZEBO_ART.width / 2,
        y: 38 + (i % 2 === 0 ? 4 : 3) - GAZEBO_ART.height,
        rx: 8,
        ry: 7,
        color: i % 2 === 0 ? GLOW.gold : GLOW.pink,
        strength: 0.7,
      })),
      { x: 0, y: -36, rx: 30, ry: 22, color: GLOW.warm, strength: 0.5 },
    ],
  }),
  'rose-arch': club('rose-arch', {
    width: 3,
    body: { width: 44, height: 4 },
    solid: false,
    tall: true,
    way: true,
    glow: ROSE_ARCH_LIGHTS.map(([x, y], i) => ({
      x: x - ROSE_ARCH_ART.width / 2,
      y: y - ROSE_ARCH_ART.height,
      rx: 7,
      ry: 7,
      color: i % 2 === 0 ? GLOW.pink : GLOW.gold,
      strength: 0.7,
    })),
  }),
  glowbells: glowFlowers('glowbells', GLOW.blue),
  'glow-roses': glowFlowers('glow-roses', GLOW.pink),
  moonflowers: glowFlowers('moonflowers', GLOW.violet),
  'fairy-lights': club('fairy-lights', {
    width: 3,
    body: { width: 44, height: 4 },
    solid: false,
    way: true,
    glow: fairyLightGlows().map(({ x, y }, i) => ({
      x,
      y,
      rx: 7,
      ry: 7,
      color: i % 2 === 0 ? GLOW.gold : GLOW.pink,
      strength: 0.7,
    })),
  }),
  'memory-line': club('memory-line', {
    width: 4,
    body: { width: 60, height: 4 },
    way: true,
    glow: [10, 22, 34, 46, 58].map((x, i) => ({
      x: x - MEMORY_LINE_ART.width / 2,
      y: 8 - MEMORY_LINE_ART.height,
      rx: 8,
      ry: 7,
      color: i % 2 === 0 ? GLOW.gold : GLOW.pink,
      strength: 0.6,
    })),
  }),
  'floating-candles': club('floating-candles', {
    width: 3,
    body: { width: 36, height: 4 },
    solid: false,
    way: true,
    glow: FLOATING_CANDLES.map(([x, y]) => ({
      x: x - CANDLES_ART.width / 2,
      y: y - 3 - CANDLES_ART.height,
      rx: 8,
      ry: 7,
      color: GLOW.warm,
      strength: 0.8,
    })),
  }),
  'blossom-tree': club('blossom-tree', {
    width: 3,
    body: { width: 10, height: 6 },
    shadow: TextureKeys.ShadowLarge,
    tall: true,
  }),
  'keepsake-racket': keepsake('keepsake-racket'),
  'keepsake-skate': keepsake('keepsake-skate'),
  'keepsake-leaf': keepsake('keepsake-leaf'),
  'keepsake-house': keepsake('keepsake-house'),
  'keepsake-giraffe': keepsake('keepsake-giraffe'),
  'keepsake-buckeye': keepsake('keepsake-buckeye'),
  'keepsake-palm': keepsake('keepsake-palm'),
  'keepsake-castle': keepsake('keepsake-castle'),
  'keepsake-shell': keepsake('keepsake-shell'),
  'keepsake-boba': keepsake('keepsake-boba'),
  // The secret place, and the little secrets.
  // Seen from behind, facing the sky: whoever sits on it (one row up) is behind its back.
  'stargazing-bench': club('stargazing-bench', { width: 2, body: { width: 30, height: 5 } }),
  telescope: club('telescope', { body: { width: 8, height: 4 }, tall: true }),
  'book-stand': club('book-stand', {
    body: { width: 12, height: 4 },
    tall: true,
    glow: [{ x: 0, y: -21, rx: 12, ry: 9, color: GLOW.warm, strength: 0.6 }],
  }),
  'carved-tree': club('carved-tree', {
    width: 3,
    body: { width: 16, height: 6 },
    shadow: TextureKeys.ShadowLarge,
    tall: true,
    lettering: { lines: 1, width: CARVED_TEXT_WIDTH, text: ['?+?'] },
  }),
  'folded-note': club('folded-note', { body: { width: 8, height: 4 }, solid: false }),
  'tucked-photo': club('tucked-photo', { body: { width: 8, height: 4 }, solid: false }),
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

/** Texture key of a way light once it is lit (see PropSpec.way). */
export function litTextureKey(kind: PropKind): string {
  return `${propTextureKey(kind)}-lit`;
}

export function isSolidProp(kind: PropKind): boolean {
  return PROP_SPECS[kind].solid !== false;
}
