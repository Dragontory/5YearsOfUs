import { createRng } from '../utils/random';
import { dither } from './dither';
import { PixelBuffer } from './pixelBuffer';

/**
 * The sky over the sea at the top of a beach map (scenes/location/Horizon.ts), as pixel
 * art: bands of sunset color with a little dither between them, warmest around the sun,
 * long thin clouds lit from below, an island low on the horizon, and the same sky just
 * after the sun has gone, with the first stars. Also the sun, its glittering path on
 * the water, and gulls far off.
 */

/** Sunset colors, from the top of the sky down to the horizon. */
export const SUNDOWN_SKY = [
  '#33295a',
  '#4c3669',
  '#72437b',
  '#a0547f',
  '#cf6c7b',
  '#ec8e76',
  '#f8b476',
  '#fdd494',
] as const;

/** The same sky just after the sun has gone: deep blue above, the last pink below. */
export const DUSK_SKY = [
  '#1c1d44',
  '#272955',
  '#3b3464',
  '#58406f',
  '#7a4c76',
  '#9c5a79',
  '#bb6d7b',
  '#d68d84',
] as const;

const CLOUDS = {
  sundown: { lit: '#ffd3a0', warm: '#f6a08c', body: '#c47993', shade: '#9a5d88' },
  dusk: { lit: '#d98c8e', warm: '#b06d82', body: '#6f4b74', shade: '#4f3a64' },
} as const;

/** The island far out on the horizon, hazy at sunset, darker at dusk. */
const ISLAND = {
  sundown: { far: '#a7678a', near: '#8d5a84' },
  dusk: { far: '#5e436c', near: '#4b3a62' },
} as const;

const STAR = ['#fff3d6', '#dfe6ff', '#c9d2ff'] as const;

export const SUN = { core: '#fff7dc', mid: '#ffe7a4', rim: '#ffc46e', edge: '#ff9e5c' } as const;
/** The sun's size (pixels across). */
export const SUN_SIZE = 22;

/** Glints of sunlight on the water. */
const GLINT = ['#fff4cf', '#ffe2a0', '#ffc77c'] as const;

/** How the sky looks: with the sun going down, or just after it has gone. */
export type SkyTime = 'sundown' | 'dusk';

export interface SkyOptions {
  readonly time: SkyTime;
  /** Where the sun is (or was), across the sky: the sky is warmest there. */
  readonly sunX: number;
  /** The middle of the island on the horizon, if there is one. */
  readonly islandX?: number;
  readonly seed: number;
}

/**
 * The sky, `width` × `height` pixels, the horizon along its bottom row. The bands are
 * solid with a few rows of dither between them, and rise higher near the sun.
 */
export function paintBeachSky(width: number, height: number, options: SkyOptions): PixelBuffer {
  const sky = new PixelBuffer(width, height);
  const colors = options.time === 'sundown' ? SUNDOWN_SKY : DUSK_SKY;
  const last = colors.length - 1;
  for (let y = 0; y < height; y++) {
    const t = height <= 1 ? 1 : y / (height - 1);
    for (let x = 0; x < width; x++) {
      // Near the sun the warm colors climb higher up the sky.
      const near = Math.exp(-(((x - options.sunX) / 220) ** 2));
      const warmth = Math.min(1, t + 0.16 * near * (0.4 + t));
      const position = warmth * last;
      const band = Math.min(last - 1, Math.floor(position));
      // Solid for most of the band, dithering into the next over its last part.
      const blend = Math.max(0, (position - band - 0.62) / 0.38);
      sky.set(x, y, dither(x, y, blend) ? colors[band + 1]! : colors[band]!);
    }
  }
  if (options.time === 'dusk') paintStars(sky, options.seed);
  paintClouds(sky, options);
  if (options.islandX !== undefined) paintIsland(sky, options.islandX, options.time);
  return sky;
}

/** Faint stars in the top half of the dusk sky. */
function paintStars(sky: PixelBuffer, seed: number): void {
  const rng = createRng(seed + 7);
  const count = Math.round((sky.width * sky.height) / 900);
  for (let i = 0; i < count; i++) {
    const x = Math.floor(rng() * sky.width);
    const y = Math.floor(rng() * sky.height * 0.5);
    sky.set(x, y, STAR[Math.floor(rng() * STAR.length)]!);
  }
}

/**
 * Long thin clouds across the sky: lit gold and coral on their undersides (the sun is
 * below them), mauve above. None cross the sun's own patch of sky.
 */
function paintClouds(sky: PixelBuffer, options: SkyOptions): void {
  const colors = CLOUDS[options.time];
  const rng = createRng(options.seed + 3);
  const count = Math.max(2, Math.round(sky.width / 70));
  for (let i = 0; i < count; i++) {
    const length = 34 + Math.floor(rng() * 90);
    const thick = rng() < 0.4 ? 3 : 2;
    const left = Math.floor(rng() * (sky.width + length)) - length;
    const top = Math.floor(sky.height * (0.18 + rng() * 0.5));
    const middle = left + length / 2;
    if (Math.abs(middle - options.sunX) < length / 2 + 18 && top > sky.height * 0.45) continue;
    for (let dx = 0; dx < length; dx++) {
      const x = left + dx;
      // Tapered ends: thinner toward each tip.
      const edge = Math.min(dx, length - 1 - dx);
      const rows = edge < 3 ? 1 : edge < 8 ? Math.min(2, thick) : thick;
      for (let r = 0; r < rows; r++) {
        const y = top + (thick - rows) + r;
        const lit = r === rows - 1;
        const color = lit
          ? (x + top) % 5 === 0
            ? colors.warm
            : colors.lit
          : r === 0 && rows === 3
            ? colors.shade
            : colors.body;
        sky.set(x, y, color);
      }
    }
  }
}

/**
 * An island far out, sitting on the horizon: a long low ridge rising to two summits,
 * one higher than the other, with a nearer, darker shoulder in front.
 */
function paintIsland(sky: PixelBuffer, middle: number, time: SkyTime): void {
  const colors = ISLAND[time];
  const half = 150;
  const bottom = sky.height - 1;
  for (let x = Math.floor(middle - half); x <= middle + half; x++) {
    const u = (x - middle) / half;
    const ridge =
      Math.max(0, 1 - u * u) * 3.2 +
      6 * Math.exp(-(((u + 0.38) / 0.16) ** 2)) +
      4.2 * Math.exp(-(((u - 0.3) / 0.2) ** 2));
    const near = Math.max(0, 1 - ((u - 0.05) / 0.55) ** 2) * 2.4;
    const top = Math.round(ridge);
    for (let h = 0; h < top; h++) sky.set(x, bottom - h, h < near ? colors.near : colors.far);
  }
}

/** The sun: a warm disc, palest in the middle. */
export function paintSun(): PixelBuffer {
  const sun = new PixelBuffer(SUN_SIZE, SUN_SIZE);
  const r = SUN_SIZE / 2;
  for (let y = 0; y < SUN_SIZE; y++) {
    for (let x = 0; x < SUN_SIZE; x++) {
      const d = Math.hypot(x + 0.5 - r, y + 0.5 - r) / r;
      if (d > 1) continue;
      const color =
        d > 0.9
          ? SUN.edge
          : d > 0.74
            ? dither(x, y, (d - 0.74) / 0.16)
              ? SUN.edge
              : SUN.rim
            : d > 0.45
              ? dither(x, y, (d - 0.45) / 0.29)
                ? SUN.rim
                : SUN.mid
              : dither(x, y, d / 0.45)
                ? SUN.mid
                : SUN.core;
      sun.set(x, y, color);
    }
  }
  return sun;
}

/** How many sets of glints take turns glittering on the sun's path. */
export const GLINT_LAYERS = 3;

/**
 * One set of glints on the sun's path across the water: short dashes of light in a
 * band that starts as wide as the sun at the horizon (the top row) and widens toward
 * the shore, thinning out toward its edges and away from the horizon.
 */
export function paintSunPath(width: number, height: number, layer: number): PixelBuffer {
  const path = new PixelBuffer(width, height);
  const rng = createRng(4100 + layer * 31);
  const middle = width / 2;
  for (let y = 0; y < height; y += 2) {
    const t = y / Math.max(1, height - 1);
    const half = SUN_SIZE / 2 + t * (width / 2 - SUN_SIZE / 2);
    const dashes = Math.round(3 + 4 * (1 - t));
    for (let i = 0; i < dashes; i++) {
      // Most glints near the middle of the path.
      const spread = (rng() + rng() + rng()) / 1.5 - 1;
      const x = Math.round(middle + spread * half);
      const length = 1 + Math.floor(rng() * (5 - 3 * t));
      if (rng() < t * 0.55) continue;
      const color = GLINT[Math.min(GLINT.length - 1, Math.floor(t * 2 + rng() * 1.5))]!;
      for (let dx = 0; dx < length; dx++) path.set(x + dx, y + (layer % 2), color);
    }
  }
  return path;
}

/** A gull far off: wings raised, then level (a flat "m"). Each frame 7 × 3. */
export const FAR_GULL = { width: 7, height: 3, color: '#4a3552' } as const;

export function paintFarGulls(): PixelBuffer {
  const frames = [
    ['o.....o', '.o...o.', '..o.o..'],
    ['.......', '.oo.oo.', 'o..o..o'],
  ];
  const art = new PixelBuffer(FAR_GULL.width * frames.length, FAR_GULL.height);
  frames.forEach((rows, frame) =>
    rows.forEach((row, y) =>
      [...row].forEach((symbol, x) => {
        if (symbol === 'o') art.set(frame * FAR_GULL.width + x, y, FAR_GULL.color);
      }),
    ),
  );
  return art;
}
