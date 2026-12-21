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
};

export function decalTextureKey(kind: DecalKind): string {
  return `decal-${kind}`;
}
