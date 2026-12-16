/** 4×4 ordered-dither thresholds (0–15), for soft pixel-art color blends. */
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];

/** True when (x, y) should take the second color of a blend `t` (0–1) of the way across. */
export function dither(x: number, y: number, t: number): boolean {
  return t * 16 > (BAYER[(y % 4) * 4 + (x % 4)] ?? 0) + 0.5;
}
