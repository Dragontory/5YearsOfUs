import type { RiderKind } from '../maps/rides';
import { SUSHI_PLATES, paintSushiPlate } from './dishArt';
import { PixelBuffer } from './pixelBuffer';
import { GONDOLA_COLORS, paintGondola } from './resortProps';

/**
 * The riders on the rides (see maps/rides.ts): carousel horses, spinning teacups and
 * little rockets, and the balloons some visitors carry. Original art.
 */

const OUTLINE = '#2a1c26';
const GOLD = { light: '#ffe78f', base: '#f4c542', dark: '#c99a22' };

/** Horses' coats, and their saddles. */
export const HORSE_COATS = [
  { coat: '#fbf7f0', shade: '#d9d1c4', saddle: '#e2464c' },
  { coat: '#e9d2b0', shade: '#c9ad86', saddle: '#5288d8' },
  { coat: '#b9b4bd', shade: '#918b96', saddle: '#93d9b2' },
  { coat: '#5a4038', shade: '#3e2b26', saddle: '#f7b6ca' },
] as const;

/** A carousel horse mid-leap, facing right (flipped to face left), 18 × 14. */
export function paintHorse(coat: (typeof HORSE_COATS)[number]): PixelBuffer {
  const art = new PixelBuffer(18, 14);
  // Body, neck and head.
  art.fillEllipse(8, 7, 6, 3, coat.coat);
  art.fillRect(12, 2, 3, 6, coat.coat);
  art.fillRect(13, 1, 4, 3, coat.coat);
  art.set(16, 3, coat.shade);
  art.set(15, 2, OUTLINE);
  // Mane and tail in gold.
  art.fillRect(11, 1, 2, 5, GOLD.base);
  art.fillRect(1, 5, 2, 4, GOLD.base);
  // Legs: front ones tucked, back ones out, as carousel horses leap.
  art.fillRect(12, 9, 2, 3, coat.shade);
  art.fillRect(14, 10, 2, 1, coat.shade);
  art.fillRect(3, 9, 2, 4, coat.shade);
  art.fillRect(6, 9, 2, 4, coat.shade);
  // The saddle.
  art.fillRect(6, 4, 5, 3, coat.saddle);
  art.fillRect(6, 4, 5, 1, GOLD.light);
  art.outline(OUTLINE);
  return art;
}

/** The teacups' colors. */
export const TEACUP_COLORS = [
  { cup: '#f7b6ca', band: '#ffffff' },
  { cup: '#8cc1f0', band: '#ffe78f' },
  { cup: '#f8d877', band: '#e2464c' },
  { cup: '#93d9b2', band: '#ffffff' },
  { cup: '#c9a6f2', band: '#ffe78f' },
  { cup: '#ff9f6b', band: '#ffffff' },
] as const;

/**
 * A teacup big enough to ride in, 20 × 16, in four frames as it spins: its handle at
 * the left, front, right, then behind.
 */
export function paintTeacupSheet(color: (typeof TEACUP_COLORS)[number]): PixelBuffer {
  const art = new PixelBuffer(20 * 4, 16);
  for (let frame = 0; frame < 4; frame++) {
    const ox = frame * 20;
    const cup = new PixelBuffer(20, 16);
    if (frame === 3) handle(cup, 10, 2, color.cup);
    // The bowl, and the dark inside seen over its rim.
    cup.fillEllipse(10, 9, 7, 6, color.cup);
    cup.fillRect(3, 6, 15, 4, color.cup);
    cup.fillEllipse(10, 5, 7, 2.5, '#6b3d55');
    cup.fillRect(3, 9, 15, 2, color.band);
    cup.fillEllipse(10, 14, 4, 1.5, GOLD.dark);
    if (frame === 0) handle(cup, 1, 7, color.cup);
    if (frame === 1) cup.fillRect(9, 8, 3, 4, color.band);
    if (frame === 2) handle(cup, 17, 7, color.cup);
    cup.outline(OUTLINE);
    for (let y = 0; y < 16; y++) for (let x = 0; x < 20; x++) art.set(ox + x, y, cup.get(x, y));
  }
  return art;
}

function handle(art: PixelBuffer, x: number, y: number, color: string): void {
  art.fillRect(x, y, 2, 4, color);
  art.set(x, y, null);
  art.set(x + 1, y + 3, null);
}

/** The rockets' colors. */
export const ROCKET_COLORS = ['#e2464c', '#5288d8', '#f4c542'] as const;

/** A little rocket to ride, facing right, 20 × 11: silver, with fins and a window. */
export function paintRocket(fins: string): PixelBuffer {
  const art = new PixelBuffer(20, 11);
  art.fillEllipse(10, 5, 8, 3.5, '#d8dee6');
  art.fillRect(4, 3, 10, 4, '#d8dee6');
  art.fillRect(4, 7, 10, 1, '#9aa3ae');
  art.fillRect(16, 4, 3, 3, fins);
  art.fillRect(2, 1, 4, 3, fins);
  art.fillRect(2, 7, 4, 3, fins);
  art.fillEllipse(11, 4, 2, 1.5, '#5fb8ff');
  art.fillRect(0, 4, 2, 3, '#ffb347');
  art.outline(OUTLINE);
  return art;
}

/** Colors of the balloons visitors carry. */
export const BALLOON_COLORS = ['#ff5a6e', '#ffd34d', '#5fb8ff', '#c58cff', '#8ee07a'] as const;

/** A round balloon on a long string, 9 × 28: the string's end is at the bottom middle. */
export function paintBalloon(color: string): PixelBuffer {
  const art = new PixelBuffer(9, 28);
  for (let y = 9; y < 28; y++) art.set(4 + (y % 5 === 0 ? 1 : 0), y, '#e8e2d8');
  art.fillEllipse(4.5, 4.5, 4, 4.5, color);
  art.set(4, 9, color);
  art.set(2, 2, '#ffffff');
  art.set(3, 1, '#ffffffaa');
  art.outline(OUTLINE);
  return art;
}

/** How many looks each rider has (colors), and the size of one frame. */
export const RIDER_LOOKS: Readonly<Record<RiderKind, number>> = {
  horse: HORSE_COATS.length,
  teacup: TEACUP_COLORS.length,
  rocket: ROCKET_COLORS.length,
  gondola: GONDOLA_COLORS.length,
  plate: SUSHI_PLATES.length,
};
export const TEACUP_FRAME = { width: 20, height: 16 } as const;

/** Texture of a rider in one of its looks (teacups: a sheet of four spin frames). */
export function riderTextureKey(kind: RiderKind, look: number): string {
  return `ride-${kind}-${look % RIDER_LOOKS[kind]}`;
}

export function paintRider(kind: RiderKind, look: number): PixelBuffer {
  switch (kind) {
    case 'horse':
      return paintHorse(HORSE_COATS[look % HORSE_COATS.length]!);
    case 'teacup':
      return paintTeacupSheet(TEACUP_COLORS[look % TEACUP_COLORS.length]!);
    case 'rocket':
      return paintRocket(ROCKET_COLORS[look % ROCKET_COLORS.length]!);
    case 'gondola':
      return paintGondola(GONDOLA_COLORS[look % GONDOLA_COLORS.length]!);
    case 'plate':
      return paintSushiPlate(look);
  }
}

export function balloonTextureKey(index: number): string {
  return `balloon-${index % BALLOON_COLORS.length}`;
}
