import { GLOW, type GlowSpot } from './glow';

/**
 * Decals: art laid over the ground (court lines, loose balls) or into the air (light),
 * placed by their top-left tile. They never collide.
 */
export const DECAL_KINDS = [
  'court-lines',
  'loose-balls',
  'light-pool',
  'light-shaft',
  'rink-markings',
  'ice-glare',
  'footbridge',
  'fallen-leaves',
  'lily-pads',
  'wildflower-patch',
  'street-glow',
  'hopscotch',
  'manhole',
  'lantern-garland',
  'drawbridge',
  'bulb-garland',
  'beach-towel',
  'beach-towel-blue',
  'shells',
  'footprints',
  'heart-plaza',
  'star-stair',
] as const;

export type DecalKind = (typeof DECAL_KINDS)[number];

export interface DecalSpec {
  /** On the floor (under everything standing) or in the air (over everything). */
  readonly layer: 'ground' | 'air';
  /** Pixel offset from the top-left corner of its tile. */
  readonly offset?: { readonly x: number; readonly y: number };
  /** Light: brightens what is beneath it. */
  readonly additive?: boolean;
  /** Gentle ambient motion: a lamp's glow breathing, or daylight with dust drifting in it. */
  readonly ambience?: 'glow' | 'daylight';
  /** Where it glows at night (strings of lanterns). */
  readonly glow?: readonly GlowSpot[];
}

export const DECAL_SPECS: Readonly<Record<DecalKind, DecalSpec>> = {
  'court-lines': { layer: 'ground', offset: { x: -1, y: -1 } },
  'loose-balls': { layer: 'ground' },
  'light-pool': { layer: 'ground', additive: true, ambience: 'glow' },
  'light-shaft': { layer: 'air', additive: true, ambience: 'daylight' },
  'rink-markings': { layer: 'ground' },
  'ice-glare': { layer: 'ground', additive: true, ambience: 'glow' },
  // On the top-left tile of a 2 × 3 crossing: the deck reaches onto the banks.
  footbridge: { layer: 'ground', offset: { x: -4, y: -6 } },
  'fallen-leaves': { layer: 'ground' },
  'lily-pads': { layer: 'ground' },
  'wildflower-patch': { layer: 'ground' },
  'street-glow': { layer: 'ground', additive: true, ambience: 'glow' },
  hopscotch: { layer: 'ground' },
  manhole: { layer: 'ground' },
  // Strung overhead at the lantern festival.
  'lantern-garland': {
    layer: 'air',
    offset: { x: 0, y: -6 },
    glow: [6.5, 15.5, 24.5, 33.5, 42.5].map((x, i) => ({
      x,
      y: [7, 8.5, 9, 8.5, 7][i]!,
      rx: 9,
      ry: 8,
      color: i % 2 === 0 ? GLOW.red : GLOW.gold,
      strength: 0.7,
    })),
  },
  // On the top-left tile of a 2 × 2 crossing of the moat: the deck reaches onto the banks.
  drawbridge: { layer: 'ground', offset: { x: -4, y: -4 } },
  // Marquee bulbs strung across the main street, from the lamp on one side (placed on
  // its tile, two rows up) to the lamp 7 tiles across.
  'bulb-garland': {
    layer: 'air',
    offset: { x: 8, y: 8 },
    glow: Array.from({ length: 7 }, (_, i) => {
      const x = 12 + i * 16;
      return {
        x,
        y: 5 + Math.round(Math.sin((x / 111) * Math.PI) * 7),
        rx: 9,
        ry: 8,
        color: GLOW.gold,
        strength: 0.7,
      };
    }),
  },
  // On the sand at Newport Beach: a towel spread over two tiles, from its left tile.
  'beach-towel': { layer: 'ground' },
  'beach-towel-blue': { layer: 'ground' },
  shells: { layer: 'ground' },
  footprints: { layer: 'ground' },
  // The round plaza at the heart of the garden (9 × 9 tiles), with a heart in the middle.
  'heart-plaza': { layer: 'ground' },
  // The top of the stair of light, arriving at the secret place: 2 tiles wide and 4 deep,
  // from its top-left tile (the garden's own stair is drawn by its secret path).
  'star-stair': {
    layer: 'ground',
    glow: [8, 24, 40, 56].map((y, i) => ({
      x: 16,
      y,
      rx: 18,
      ry: 9,
      color: GLOW.blue,
      strength: 0.5 - i * 0.06,
    })),
  },
};

export function decalTextureKey(kind: DecalKind): string {
  return `decal-${kind}`;
}
