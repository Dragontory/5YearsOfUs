import type { PropKind } from './props';

/** Texture of the part of a ride drawn over its riders (its column and canopy). */
export function rideTopTextureKey(kind: PropKind): string {
  return `prop-${kind}-top`;
}

/**
 * Rides that move: the carousel's horses, the teacups and the rockets go round on an
 * ellipse (a circle seen from above at an angle), and the Ferris wheel's gondolas round
 * its rim. The sushi belt (chapter 10) is one too: plates go slowly round its oval. The ride's prop is drawn as usual;
 * scenes/location/Rides.ts adds the riders, and the part of the ride in the middle
 * (its column and canopy) over the riders behind it.
 */

export const RIDERS = ['horse', 'teacup', 'rocket', 'gondola', 'plate'] as const;
export type RiderKind = (typeof RIDERS)[number];

export interface RideSpec {
  readonly rider: RiderKind;
  readonly riders: number;
  /** The ellipse they go round: its middle, from the middle of the prop's base (pixels). */
  readonly cx: number;
  readonly cy: number;
  readonly rx: number;
  readonly ry: number;
  /**
   * Turns per second. Positive: counterclockwise seen from above, as carousels turn, so
   * the riders nearest her move to the right.
   */
  readonly turns: number;
  /** Bobbing up and down (pixels), and how many bobs per turn. */
  readonly bob: number;
  readonly bobs: number;
  /** How high above the ellipse they fly (the rockets), casting a shadow on it. */
  readonly lift: number;
  /** Spinning on the spot (teacups): spins per second. */
  readonly spin: number;
  /** The carousel: each rider is on a pole up to the canopy, whose ring is this high. */
  readonly pole?: number;
  /** The rockets: each is on an arm from the column's top, at this height. */
  readonly arm?: number;
  /**
   * A wheel standing up, facing her (the Ferris wheel): the riders go round its rim (rx
   * and ry its radius), hanging below it, all behind the wheel's legs.
   */
  readonly upright?: boolean;
}

export const RIDE_SPECS: Readonly<Partial<Record<PropKind, RideSpec>>> = {
  carousel: {
    rider: 'horse',
    riders: 8,
    cx: 0,
    cy: -22,
    rx: 40,
    ry: 11,
    turns: 0.09,
    bob: 3,
    bobs: 3,
    lift: 0,
    spin: 0,
    pole: -64,
  },
  'ferris-wheel': {
    rider: 'gondola',
    riders: 12,
    cx: 0,
    cy: -76,
    rx: 48,
    ry: 48,
    turns: 0.025,
    bob: 0,
    bobs: 0,
    lift: 0,
    spin: 0,
    upright: true,
  },
  teacups: {
    rider: 'teacup',
    riders: 6,
    cx: 0,
    cy: -25,
    rx: 36,
    ry: 12,
    turns: 0.12,
    bob: 0,
    bobs: 0,
    lift: 0,
    spin: 0.8,
  },
  'rocket-spinner': {
    rider: 'rocket',
    riders: 6,
    cx: 0,
    cy: -15,
    rx: 33,
    ry: 10,
    turns: 0.14,
    bob: 4,
    bobs: 1,
    lift: 44,
    spin: 0,
    arm: -89,
  },
  // Plates going slowly round the belt, past the stools; the chef's island in the middle.
  'sushi-belt': {
    rider: 'plate',
    riders: 12,
    cx: 0,
    cy: -20,
    rx: 50,
    ry: 8,
    turns: 0.02,
    bob: 0,
    bobs: 0,
    lift: 0,
    spin: 0,
  },
};

/** Where a rider is at a moment, from the middle of the ride's base (pixels). */
export interface RiderPlace {
  readonly x: number;
  readonly y: number;
  /** Its shadow on the ground (the same as x, y when it doesn't fly). */
  readonly shadowY: number;
  /** In front of the ride's middle (drawn over its column), or behind it. */
  readonly front: boolean;
  /** Which way it is going along the screen: true when moving left. */
  readonly left: boolean;
  /** Spin (teacups): which of four turns it shows, 0–3. */
  readonly turn: number;
  /** The top of its pole (the carousel), right above it: on the canopy's ring. */
  readonly poleTop: number;
}

/** Where rider `index` of a ride is, `ms` into its turning. */
export function riderAt(spec: RideSpec, index: number, ms: number): RiderPlace {
  const seconds = ms / 1000;
  const angle = (index / spec.riders) * Math.PI * 2 - seconds * spec.turns * Math.PI * 2;
  const sin = Math.sin(angle);
  const cos = Math.cos(angle);
  const bob = spec.bob * Math.sin(angle * spec.bobs + index * 1.3);
  const ground = spec.cy + spec.ry * sin;
  // Going counterclockwise (seen from above), the front moves right and the back left.
  const left = spec.turns >= 0 ? sin < 0 : sin > 0;
  const spins = seconds * spec.spin + index * 0.37;
  if (spec.upright) {
    const y = spec.cy + spec.ry * sin;
    return {
      x: spec.cx + spec.rx * cos,
      y,
      shadowY: y,
      front: false,
      left: false,
      turn: 0,
      poleTop: y,
    };
  }
  return {
    x: spec.cx + spec.rx * cos,
    y: ground - spec.lift - Math.max(0, bob),
    shadowY: ground,
    front: sin > 0,
    left,
    turn: ((Math.floor(spins * 4) % 4) + 4) % 4,
    poleTop: spec.pole === undefined ? ground : spec.pole + spec.ry * sin,
  };
}
