import { createRng } from '../utils/random';
import { PixelBuffer } from './pixelBuffer';

/**
 * Pictures shown on a chapter's title card while travelling there, by location id. Only
 * a few chapters have one.
 */
export const TITLE_CARD_ART: Readonly<Partial<Record<string, () => PixelBuffer>>> = {
  cleveland: () => paintClevelandSkyline(),
};

const SKY = ['#3a2b56', '#5a3a6b', '#8a4f78', '#bd6a7c', '#e58c78', '#f7b27a'];
const SUN = { core: '#fff0c4', rim: '#ffd08a' };
const TOWER = { base: '#2c2140', edge: '#3d2d55' };
const NEAR = '#1d1529';
const WINDOW = ['#ffd27a', '#ffbf6b', '#ffe6a6'];

export const SKYLINE_SIZE = { width: 200, height: 64 } as const;

/**
 * Cleveland's skyline at dusk, seen from the east: a few of its best-known towers in
 * silhouette (the tallest with its pointed crown, the stepped tower with its spire),
 * lit windows, and the trees of the suburbs in front. Stylized, not to scale.
 */
export function paintClevelandSkyline(): PixelBuffer {
  const { width, height } = SKYLINE_SIZE;
  const art = new PixelBuffer(width, height);
  const rng = createRng(2160);

  // Sky in dithered bands, darkest at the top.
  const band = height / SKY.length;
  for (let y = 0; y < height; y++) {
    const t = y / band;
    const index = Math.floor(t);
    const next = Math.min(SKY.length - 1, index + 1);
    const mix = t - index;
    for (let x = 0; x < width; x++) {
      const dither = ((x + y * 2) % 4) / 4;
      art.set(x, y, SKY[mix > 0.5 + dither * 0.5 ? next : index] ?? SKY[0]!);
    }
  }
  // The low sun behind the towers.
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const d = Math.hypot(x - 52, y - 54);
      if (d < 9) art.set(x, y, SUN.core);
      else if (d < 11) art.set(x, y, SUN.rim);
    }
  }

  const tower = (x: number, w: number, h: number): void => {
    art.fillRect(x, height - h, w, h, TOWER.base);
    art.fillRect(x, height - h, 1, h, TOWER.edge);
    windows(x + 1, height - h + 3, w - 2, h - 6);
  };
  const windows = (x: number, y: number, w: number, h: number): void => {
    for (let wy = y; wy < y + h; wy += 3) {
      for (let wx = x + 1; wx < x + w - 1; wx += 2) {
        if (rng() < 0.22) art.set(wx, wy, WINDOW[Math.floor(rng() * WINDOW.length)]!);
      }
    }
  };

  // Lower towers, back to front.
  tower(30, 10, 20);
  tower(42, 8, 26);
  tower(62, 12, 22);
  tower(126, 10, 24);
  tower(138, 14, 18);
  tower(156, 9, 28);
  tower(168, 12, 16);

  // The stepped tower: a broad base, tiers narrowing upward, a cupola and a spire.
  tower(74, 20, 24);
  tower(78, 12, 34);
  tower(80, 8, 40);
  art.fillRect(81, height - 44, 6, 4, TOWER.base);
  art.fillRect(82, height - 47, 4, 3, TOWER.base);
  art.fillRect(83, height - 52, 2, 5, TOWER.base);
  art.set(83, height - 54, TOWER.base);
  art.set(83, height - 53, TOWER.base);

  // A tall glass tower with a notched, sloping top.
  tower(110, 13, 36);
  for (let i = 0; i < 5; i++) art.fillRect(110 + i * 2, height - 38 + i, 13 - i * 2, 1, TOWER.base);

  // The tallest: a slim tower with a pointed crown and a thin spire.
  tower(96, 11, 46);
  for (let i = 0; i < 6; i++) art.fillRect(96 + i, height - 47 - i, 11 - i * 2, 1, TOWER.base);
  art.fillRect(101, height - 60, 1, 8, TOWER.base);
  art.set(101, height - 61, '#ff7a6b');

  // The trees of the suburbs in front, in soft bumps.
  for (let x = 0; x < width; x++) {
    const bump =
      5 + 2.5 * Math.sin(x / 4.1) + 1.5 * Math.sin(x / 1.7 + 1.3) + 2 * Math.sin(x / 11 + 0.4);
    for (let y = height - Math.round(bump); y < height; y++) art.set(x, y, NEAR);
  }
  return art;
}
