import type { PropKind } from './props';

/**
 * Steam rising from hot food, and smoke from grills: where it comes from on each prop
 * that has some. scenes/location/Steam.ts sends the wisps up.
 */

export const VAPORS = ['steam', 'smoke'] as const;
export type Vapor = (typeof VAPORS)[number];

export interface SteamVent {
  /** Where the wisps start: from the middle of the prop's base (pixels), like a glow. */
  readonly x: number;
  readonly y: number;
  readonly vapor: Vapor;
  /** How far apart (pixels, side to side) wisps may start; default 2. */
  readonly spread?: number;
}

/** How a wisp of each kind rises: how far (pixels), how long (ms), how often a new one. */
export const VAPOR_MOTION: Readonly<
  Record<Vapor, { readonly rise: number; readonly lifeMs: number; readonly everyMs: number }>
> = {
  steam: { rise: 13, lifeMs: 1500, everyMs: 520 },
  smoke: { rise: 20, lifeMs: 2200, everyMs: 420 },
};

/** Wisps each vent keeps, taking turns: enough that none sets off again while still in the air. */
export function wispsPerVent(vapor: Vapor): number {
  const motion = VAPOR_MOTION[vapor];
  return Math.ceil(motion.lifeMs / motion.everyMs);
}

const steam = (x: number, y: number, spread?: number): SteamVent => ({
  x,
  y,
  vapor: 'steam',
  ...(spread !== undefined ? { spread } : {}),
});
const smoke = (x: number, y: number, spread?: number): SteamVent => ({
  x,
  y,
  vapor: 'smoke',
  ...(spread !== undefined ? { spread } : {}),
});

export const STEAM_SPECS: Readonly<Partial<Record<PropKind, readonly SteamVent[]>>> = {
  'stock-pots': [steam(-7, -25, 4), steam(8, -25, 4)],
  'ramen-counter': [steam(-28, -19), steam(-1, -19), steam(26, -19)],
  'ramen-table': [steam(-6, -15), steam(5, -15)],
  // Under the hood, which draws most of it away.
  'bbq-table': [smoke(0, -16, 4)],
  'skewer-grill': [smoke(0, -16, 10)],
  'dumpling-stall': [steam(-20, -35, 4), steam(-6, -35, 4), steam(21, -35, 4)],
  'coffee-stall': [steam(-20, -26)],
  'meal-counter': [steam(-29, -33), steam(-10, -33)],
  'round-table': [steam(-4, -21), steam(5, -22)],
  stove: [steam(-10, -35, 3), steam(7, -28)],
  // From the kitchen vents on the roofs.
  'pho-house': [steam(26, -71)],
  'wok-house': [smoke(26, -71, 2)],
  'taco-stand': [smoke(26, -28, 5)],
  'korean-stall': [steam(-24, -27, 6), steam(30, -34, 3)],
};
