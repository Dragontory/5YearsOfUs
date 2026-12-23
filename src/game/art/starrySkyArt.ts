import { createRng } from '../utils/random';
import { dither } from './dither';
import { PixelBuffer } from './pixelBuffer';

/**
 * The night sky over the anniversary garden (scenes/location/StarrySky.ts), as pixel
 * art: deep blue at the top fading through violet to a last rose glow above far hills,
 * the milky way across it, a crescent moon, stars by the hundred, and the lights of a
 * town in the valley below. Also the little stars that twinkle over it, and a shooting
 * star. Original art.
 */

/** From the top of the sky down to the hills. */
export const NIGHT_SKY = [
  '#0a0d2a',
  '#0f1336',
  '#151a44',
  '#1d2152',
  '#2a275e',
  '#3c2d68',
  '#563670',
  '#774274',
] as const;

const HILLS = { far: '#1f1a3a', near: '#16122b', rim: '#2e2650' } as const;
const STAR_COLORS = ['#ffffff', '#e8ecff', '#fff3c4', '#ffd9ec', '#cfe0ff'] as const;
const TOWN_LIGHTS = ['#ffd27a', '#ffb45a', '#fff0b0'] as const;
const MOON = { light: '#fffbe6', base: '#f3ecc8', shade: '#cfc6a0' } as const;

/** Where the moon is, across the sky (0–1) and down from the top (pixels). */
export const MOON_AT = { x: 0.8, y: 22 } as const;

export function paintNightSky(width: number, height: number, seed: number): PixelBuffer {
  const art = new PixelBuffer(width, height);
  const rng = createRng(seed);
  const bands = NIGHT_SKY.length;
  // Bands of color, dithered into each other.
  for (let y = 0; y < height; y++) {
    const t = (y / height) * (bands - 1);
    const band = Math.floor(t);
    const mix = t - band;
    for (let x = 0; x < width; x++) {
      const color = dither(x, y, mix) ? NIGHT_SKY[Math.min(bands - 1, band + 1)] : NIGHT_SKY[band];
      art.set(x, y, color ?? NIGHT_SKY[0]);
    }
  }
  // The milky way: a faint, speckled band from the lower left up to the right.
  for (let i = 0; i < width * 3; i++) {
    const along = rng();
    const across = (rng() + rng() + rng() - 1.5) * 16;
    const x = Math.round(along * width);
    const y = Math.round(height * 0.75 - along * height * 0.62 + across);
    if (y < 0 || y >= height - 26) continue;
    art.set(x, y, rng() < 0.3 ? '#4a4a86' : '#34346e');
  }
  // Stars: many faint, some bright, a few with little crosses.
  const stars = Math.round((width * height) / 70);
  for (let i = 0; i < stars; i++) {
    const x = Math.floor(rng() * width);
    const y = Math.floor(rng() * (height - 24));
    const bright = rng();
    const color = STAR_COLORS[Math.floor(rng() * STAR_COLORS.length)] ?? '#ffffff';
    if (bright > 0.97) {
      art.set(x, y, color);
      art.set(x - 1, y, '#8a8ac8');
      art.set(x + 1, y, '#8a8ac8');
      art.set(x, y - 1, '#8a8ac8');
      art.set(x, y + 1, '#8a8ac8');
    } else if (bright > 0.75) {
      art.set(x, y, color);
    } else {
      art.set(x, y, '#6a6aa8');
    }
  }
  // The moon: a crescent with a soft halo.
  const mx = Math.round(width * MOON_AT.x);
  const my = MOON_AT.y;
  for (let y = my - 14; y <= my + 14; y++) {
    for (let x = mx - 14; x <= mx + 14; x++) {
      const d = Math.hypot(x - mx, y - my);
      if (d > 7 && d < 14 && dither(x, y, ((14 - d) / 7) * 0.35)) art.set(x, y, '#3a3f7a');
    }
  }
  for (let y = my - 7; y <= my + 7; y++) {
    for (let x = mx - 7; x <= mx + 7; x++) {
      const inMoon = Math.hypot(x - mx, y - my) <= 6.5;
      const inShadow = Math.hypot(x - mx - 3.5, y - my + 2) <= 5.8;
      if (!inMoon || inShadow) continue;
      art.set(x, y, x < mx - 3 ? MOON.light : y > my + 3 ? MOON.shade : MOON.base);
    }
  }
  // Far hills along the bottom, the town's lights twinkling among them.
  const far = (x: number): number =>
    height - 18 - Math.round(5 * Math.sin(x / 37) + 3 * Math.sin(x / 13 + 1));
  const near = (x: number): number =>
    height - 9 - Math.round(4 * Math.sin(x / 29 + 2) + 2 * Math.sin(x / 9));
  for (let x = 0; x < width; x++) {
    for (let y = far(x); y < height; y++) art.set(x, y, y === far(x) ? HILLS.rim : HILLS.far);
    for (let y = near(x); y < height; y++) art.set(x, y, HILLS.near);
  }
  for (let i = 0; i < Math.round(width / 9); i++) {
    const x = Math.floor(rng() * width);
    const y = far(x) + 2 + Math.floor(rng() * 6);
    if (y >= near(x)) continue;
    art.set(x, y, TOWN_LIGHTS[Math.floor(rng() * TOWN_LIGHTS.length)] ?? '#ffd27a');
  }
  return art;
}

/** A twinkling star: a bright middle and a little cross of light. */
export function paintTwinkle(): PixelBuffer {
  const art = new PixelBuffer(5, 5);
  art.set(2, 2, '#ffffff');
  for (const [x, y] of [
    [1, 2],
    [3, 2],
    [2, 1],
    [2, 3],
  ] as const) {
    art.set(x, y, '#c9d4ff');
  }
  art.set(0, 2, '#5a64a8');
  art.set(4, 2, '#5a64a8');
  art.set(2, 0, '#5a64a8');
  art.set(2, 4, '#5a64a8');
  return art;
}

export const SHOOTING_STAR_ART = { width: 24, height: 9 } as const;

/** A shooting star falling down to the left: a bright head, its trail up to the right. */
export function paintShootingStar(): PixelBuffer {
  const { width, height } = SHOOTING_STAR_ART;
  const art = new PixelBuffer(width, height);
  for (let i = 0; i < width; i++) {
    const y = Math.round((i * (height - 1)) / (width - 1));
    const t = i / (width - 1);
    const color = t > 0.9 ? '#ffffff' : t > 0.6 ? '#d9e2ff' : t > 0.3 ? '#8f9ad8' : '#4a5296';
    art.set(width - 1 - i, y, color);
  }
  art.set(1, height - 1, '#ffffff');
  art.set(0, height - 2, '#d9e2ff');
  return art;
}

/** A mote of light drifting up from the flowers: a soft dot. */
export function paintMote(): PixelBuffer {
  const art = new PixelBuffer(3, 3);
  art.set(1, 1, '#ffffff');
  art.set(0, 1, '#9a9a9a');
  art.set(2, 1, '#9a9a9a');
  art.set(1, 0, '#9a9a9a');
  art.set(1, 2, '#9a9a9a');
  return art;
}
