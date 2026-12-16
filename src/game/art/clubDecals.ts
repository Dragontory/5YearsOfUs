import { ball } from './clubProps';
import { dither } from './dither';
import { PixelBuffer } from './pixelBuffer';

/**
 * Things painted onto the floor or into the air of the tennis club: the court lines,
 * a few loose balls, and soft light from the ceiling lamps and the high windows.
 */

const LINE = '#f4f1ea';

/** Court size in pixels (doubles lines): 8 × 16 tiles, the net across the middle. */
export const COURT_LINES = { width: 128, length: 256 } as const;

/**
 * The lines of a tennis court seen from above, net running left to right. Lines are 2 px,
 * centered on tile edges, so the art is 2 px larger than the court and drawn 1 px up
 * and left of it.
 */
export function paintCourtLines(): PixelBuffer {
  const { width, length } = COURT_LINES;
  const art = new PixelBuffer(width + 2, length + 2);
  const vertical = (x: number, from: number, to: number): void =>
    art.fillRect(x, from, 2, to - from + 2, LINE);
  const horizontal = (y: number, from: number, to: number): void =>
    art.fillRect(from, y, to - from + 2, 2, LINE);
  // Real proportions: alleys are 1/8 of the width, service lines 54% of the way to the baseline.
  const alley = width / 8;
  const service = Math.round((length / 2) * 0.46);
  vertical(0, 0, length);
  vertical(width, 0, length);
  vertical(alley, 0, length);
  vertical(width - alley, 0, length);
  horizontal(0, 0, width);
  horizontal(length, 0, width);
  horizontal(service, alley, width - alley);
  horizontal(length - service, alley, width - alley);
  vertical(width / 2, service, length - service);
  // Center marks on the baselines.
  art.fillRect(width / 2, 2, 2, 4, LINE);
  art.fillRect(width / 2, length - 4, 2, 4, LINE);
  return art;
}

/** Three balls left lying about, each with a little shadow. */
export function paintLooseBalls(): PixelBuffer {
  const art = new PixelBuffer(24, 10);
  for (const [x, y] of [
    [1, 1],
    [11, 4],
    [18, 0],
  ] as const) {
    art.fillRect(x, y + 4, 4, 1, '#22161f40');
    ball(art, x, y);
  }
  return art;
}

/**
 * A pool of warm light on the floor under a ceiling lamp. Drawn additively, so it
 * brightens whatever is beneath; dithered bands keep it pixel-crisp.
 */
export function paintLightPool(): PixelBuffer {
  const art = new PixelBuffer(80, 44);
  const cx = 40;
  const cy = 22;
  for (let y = 0; y < art.height; y++) {
    for (let x = 0; x < art.width; x++) {
      const d = Math.hypot((x + 0.5 - cx) / 40, (y + 0.5 - cy) / 22);
      if (d > 1) continue;
      // Brightest in the middle; soft dithered steps toward the edge.
      const level = d < 0.45 ? 3 : d < 0.7 ? 2 : d < 0.88 ? 1 : dither(x, y, 0.5) ? 1 : 0;
      if (level > 0) art.set(x, y, ['', '#0e0c08', '#17140d', '#201b12'][level] ?? '');
    }
  }
  return art;
}

/**
 * A slanting shaft of daylight from a high window, fading toward the floor. Drawn
 * additively over everything; dust drifts in it (see the world's ambience).
 */
export function paintLightShaft(): PixelBuffer {
  const art = new PixelBuffer(64, 120);
  const top = 26;
  const slant = 0.32;
  for (let y = 0; y < art.height; y++) {
    const t = y / art.height;
    const left = Math.round(y * slant);
    const width = Math.round(top + y * 0.12);
    for (let x = left; x < Math.min(art.width, left + width); x++) {
      const edge = Math.min(x - left, left + width - 1 - x);
      const strength = (1 - t) * (edge < 2 ? 0.5 : 1);
      if (
        strength > 0.55 ||
        (strength > 0.25 && dither(x, y, 0.5)) ||
        (strength > 0.08 && dither(x, y, 0.25))
      ) {
        art.set(x, y, strength > 0.55 ? '#22221c' : '#181814');
      }
    }
  }
  return art;
}
