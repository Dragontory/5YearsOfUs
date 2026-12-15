import type { View } from '../types';

/**
 * Bare heads (hair is a separate layer on top). 16 columns wide, 12 rows tall.
 * Symbols: see palette.ts. E/e are the upper/lower eye pixels (E closes for blinks).
 */
export const HEAD_ROWS = 12;

export const HEADS: Readonly<Record<View, readonly string[]>> = {
  front: [
    '....oooooooo....',
    '...osssssssso...',
    '..osssssssssso..',
    '..osssssssssso..',
    '..osssssssssso..',
    '..osssssssssso..',
    '..osssssssssso..',
    '..ossEssssEsso..',
    '..ossessssesso..',
    '..osrssmmssrso..',
    '...osssssssso...',
    '....oooooooo....',
  ],
  // Facing right; the left view is this mirrored.
  side: [
    '....oooooooo....',
    '...osssssssso...',
    '..osssssssssso..',
    '..osssssssssso..',
    '..osssssssssso..',
    '..osssssssssso..',
    '..osssssssssso..',
    '..osssSssssEso..',
    '..osssSsssseso..',
    '..osssssssrsmo..',
    '...osssssssso...',
    '....oooooooo....',
  ],
  back: [
    '....oooooooo....',
    '...osssssssso...',
    '..osssssssssso..',
    '..osssssssssso..',
    '..osssssssssso..',
    '..osssssssssso..',
    '..osssssssssso..',
    '..osssssssssso..',
    '..osssssssssso..',
    '..osssssssssso..',
    '...osssssssso...',
    '....oooooooo....',
  ],
};
