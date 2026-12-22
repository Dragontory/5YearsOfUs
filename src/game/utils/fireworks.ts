import type { Point } from './geometry';
import { createRng, type Rng } from './random';

/**
 * Fireworks as numbers: when each rocket goes up, where it bursts and in what shape, and
 * where each spark is a moment later. Pure functions, so the show is the same every time
 * and can be tested; scenes/location/Fireworks.ts draws it.
 *
 * Positions are pixels from the show's center (y down, as on screen); times are ms.
 */

export const FIREWORK_COLORS = {
  pink: 0xff7ac8,
  gold: 0xffd06a,
  blue: 0x7cc8ff,
  white: 0xfff4e6,
  green: 0x8cf0a6,
  red: 0xff6b6b,
  violet: 0xc6a0ff,
} as const;
export type FireworkColor = keyof typeof FIREWORK_COLORS;

/**
 * Burst shapes: a round `peony`, a tilted `ring`, a drooping gold `willow`, a `heart`,
 * and a `crackle` of twinkling white points.
 */
export const BURST_PATTERNS = ['peony', 'ring', 'willow', 'heart', 'crackle'] as const;
export type BurstPattern = (typeof BURST_PATTERNS)[number];

export const FIREWORKS = {
  /** Pulling sparks down (pixels per second²). */
  gravity: 30,
  /** Air slowing sparks (per second): a spark launched at v travels about v / drag. */
  drag: 1.9,
  /** A rocket's climb (ms). */
  rocketMs: 950,
  /** How far below its burst a rocket starts (pixels). */
  rise: 120,
} as const;

/** One rocket: when it goes up and how it bursts. */
export interface Launch {
  /** When it leaves the ground, from the start of the show (ms). */
  readonly at: number;
  /** Where it bursts, from the show's center (pixels). */
  readonly x: number;
  readonly y: number;
  readonly pattern: BurstPattern;
  readonly color: FireworkColor;
  /** A second color for some of the sparks. */
  readonly accent?: FireworkColor;
  /** How far the sparks spread (pixels). */
  readonly size: number;
}

/** One spark of a burst. */
export interface Spark {
  /** Launch speed (pixels per second). */
  readonly vx: number;
  readonly vy: number;
  readonly color: number;
  /** How long it shows (ms). */
  readonly life: number;
  /** How strongly gravity pulls it (1 normal; willows droop, hearts keep their shape). */
  readonly fall: number;
  /** Twinkles on and off (crackle). */
  readonly twinkle: boolean;
}

interface PatternSpec {
  readonly count: number;
  readonly life: number;
  readonly fall: number;
  /** Trail samples drawn behind each spark. */
  readonly trail: number;
}

export const PATTERNS: Readonly<Record<BurstPattern, PatternSpec>> = {
  peony: { count: 60, life: 1800, fall: 1, trail: 3 },
  ring: { count: 44, life: 1700, fall: 0.8, trail: 3 },
  willow: { count: 48, life: 2700, fall: 1.7, trail: 6 },
  heart: { count: 52, life: 2100, fall: 0.35, trail: 2 },
  crackle: { count: 36, life: 1200, fall: 0.6, trail: 0 },
};

/**
 * The show: a few single bursts, then pairs, a heart in the middle, and a quick finale.
 * About fourteen seconds from the first rocket to the last spark.
 */
export function showSchedule(seed = 1): Launch[] {
  const rng = createRng(seed);
  const wobble = (amount: number): number => Math.round((rng() * 2 - 1) * amount);
  const launches: Launch[] = [];
  const add = (
    at: number,
    x: number,
    y: number,
    pattern: BurstPattern,
    color: FireworkColor,
    size: number,
    accent?: FireworkColor,
  ): void => {
    launches.push({
      at,
      x: x + wobble(6),
      y: y + wobble(5),
      pattern,
      color,
      size,
      ...(accent ? { accent } : {}),
    });
  };
  add(0, 0, -10, 'peony', 'pink', 46, 'white');
  add(1300, -70, 4, 'ring', 'blue', 38);
  add(1800, 70, -2, 'peony', 'gold', 42, 'red');
  add(3200, 0, -18, 'willow', 'gold', 52);
  add(4600, -80, 0, 'peony', 'green', 40, 'gold');
  add(4900, 80, -6, 'peony', 'violet', 40, 'pink');
  add(6200, 0, -14, 'heart', 'pink', 46);
  add(7800, -50, 8, 'ring', 'white', 34);
  add(8000, 55, 4, 'crackle', 'white', 30);
  add(9000, -90, -4, 'willow', 'gold', 44);
  add(9200, 90, -8, 'willow', 'gold', 44);
  // The finale: one after another, then a last big heart.
  const finale: [number, BurstPattern, FireworkColor][] = [
    [-60, 'peony', 'red'],
    [50, 'ring', 'blue'],
    [-20, 'peony', 'gold'],
    [80, 'crackle', 'white'],
    [-90, 'peony', 'violet'],
    [20, 'ring', 'pink'],
    [70, 'peony', 'green'],
    [-40, 'crackle', 'white'],
  ];
  finale.forEach(([x, pattern, color], index) => {
    add(10300 + index * 260, x, -4 + (index % 3) * 8, pattern, color, 34 + (index % 2) * 6);
  });
  add(12700, 0, -16, 'heart', 'red', 54, 'pink');
  return launches;
}

/** When the last spark of the show has faded (ms from the start). */
export function showLength(launches: readonly Launch[]): number {
  return launches.reduce(
    (end, launch) => Math.max(end, launch.at + FIREWORKS.rocketMs + PATTERNS[launch.pattern].life),
    0,
  );
}

/** The sparks of one burst, each flying off in its own direction. */
export function burstSparks(launch: Launch, rng: Rng = createRng(1)): Spark[] {
  const spec = PATTERNS[launch.pattern];
  // A spark launched at v drifts about v / drag before the air stops it.
  const speed = launch.size * FIREWORKS.drag;
  const color = FIREWORK_COLORS[launch.color];
  const accent = launch.accent ? FIREWORK_COLORS[launch.accent] : color;
  const sparks: Spark[] = [];
  for (let i = 0; i < spec.count; i++) {
    const turn = (i / spec.count) * Math.PI * 2;
    let dx: number;
    let dy: number;
    let scale = 1;
    switch (launch.pattern) {
      case 'heart': {
        // The classic heart curve, about 1 across, point down.
        dx = (16 * Math.sin(turn) ** 3) / 17;
        dy =
          -(
            13 * Math.cos(turn) -
            5 * Math.cos(2 * turn) -
            2 * Math.cos(3 * turn) -
            Math.cos(4 * turn)
          ) / 17;
        break;
      }
      case 'ring':
        // A ring seen a little from below: an ellipse.
        dx = Math.cos(turn);
        dy = Math.sin(turn) * 0.55;
        break;
      case 'crackle':
        dx = Math.cos(turn + rng() * 0.6);
        dy = Math.sin(turn + rng() * 0.6);
        scale = 0.4 + rng() * 0.6;
        break;
      case 'willow':
        dx = Math.cos(turn);
        dy = Math.sin(turn);
        scale = 0.75 + rng() * 0.15;
        break;
      case 'peony':
        dx = Math.cos(turn);
        dy = Math.sin(turn);
        scale = 0.82 + rng() * 0.22;
        break;
    }
    sparks.push({
      vx: dx * speed * scale,
      vy: dy * speed * scale,
      color: i % 3 === 2 ? accent : color,
      life: Math.round(spec.life * (0.85 + rng() * 0.15)),
      fall: spec.fall,
      twinkle: launch.pattern === 'crackle',
    });
  }
  return sparks;
}

/**
 * Where a spark is `ms` after its burst, from the burst point: it flies out, slowed by
 * the air, and gravity pulls it down (the exact solution for linear drag).
 */
export function sparkAt(spark: Spark, ms: number): Point {
  const t = Math.max(0, ms) / 1000;
  const k = FIREWORKS.drag;
  const spread = (1 - Math.exp(-k * t)) / k;
  const g = FIREWORKS.gravity * spark.fall;
  return {
    x: spark.vx * spread,
    y: spark.vy * spread + (g / k) * (t - spread),
  };
}

/** How bright a spark is `ms` after its burst: full, then fading over its last half. */
export function sparkAlpha(spark: Spark, ms: number): number {
  if (ms < 0 || ms >= spark.life) return 0;
  const fade = ms < spark.life * 0.5 ? 1 : 1 - (ms - spark.life * 0.5) / (spark.life * 0.5);
  if (!spark.twinkle) return fade;
  // Crackle: flickering, each spark at its own rhythm.
  const flicker = Math.sin(ms / 37 + spark.vx * 0.7 + spark.vy * 1.3);
  return flicker > -0.2 ? fade : fade * 0.25;
}

/** Where a rocket is on its climb (0 at the ground, 1 at the burst), from the burst point. */
export function rocketAt(progress: number): Point {
  const p = Math.max(0, Math.min(1, progress));
  // Fast off the ground, slowing as it nears the top.
  const eased = 1 - (1 - p) ** 2;
  return { x: 0, y: FIREWORKS.rise * (1 - eased) };
}

/** How many trail samples to draw behind each spark of a pattern. */
export function trailLength(pattern: BurstPattern): number {
  return PATTERNS[pattern].trail;
}
