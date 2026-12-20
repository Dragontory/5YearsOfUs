import type { PixelBuffer } from './pixelBuffer';

/**
 * A tiny 3 × 5 capital-letter font for lettering painted into the world: arena signs,
 * banners, street signs and shop fronts. Letters are 3 pixels wide (a few are 5) with
 * one pixel between them. Lowercase is drawn as capitals; characters it doesn't know
 * are drawn as a gap.
 */

const GLYPH_ROWS: Readonly<Record<string, readonly string[]>> = {
  A: ['.#.', '#.#', '###', '#.#', '#.#'],
  B: ['##.', '#.#', '##.', '#.#', '##.'],
  C: ['.##', '#..', '#..', '#..', '.##'],
  D: ['##.', '#.#', '#.#', '#.#', '##.'],
  E: ['###', '#..', '##.', '#..', '###'],
  F: ['###', '#..', '##.', '#..', '#..'],
  G: ['.##', '#..', '#.#', '#.#', '.##'],
  H: ['#.#', '#.#', '###', '#.#', '#.#'],
  I: ['###', '.#.', '.#.', '.#.', '###'],
  J: ['..#', '..#', '..#', '#.#', '.#.'],
  K: ['#.#', '#.#', '##.', '#.#', '#.#'],
  L: ['#..', '#..', '#..', '#..', '###'],
  M: ['#...#', '##.##', '#.#.#', '#...#', '#...#'],
  N: ['#..#', '##.#', '#.##', '#..#', '#..#'],
  O: ['.#.', '#.#', '#.#', '#.#', '.#.'],
  P: ['##.', '#.#', '##.', '#..', '#..'],
  Q: ['.#.', '#.#', '#.#', '#.#', '.##'],
  R: ['##.', '#.#', '##.', '#.#', '#.#'],
  S: ['.##', '#..', '.#.', '..#', '##.'],
  T: ['###', '.#.', '.#.', '.#.', '.#.'],
  U: ['#.#', '#.#', '#.#', '#.#', '###'],
  V: ['#.#', '#.#', '#.#', '#.#', '.#.'],
  W: ['#...#', '#...#', '#.#.#', '##.##', '#...#'],
  X: ['#.#', '#.#', '.#.', '#.#', '#.#'],
  Y: ['#.#', '#.#', '.#.', '.#.', '.#.'],
  Z: ['###', '..#', '.#.', '#..', '###'],
  '0': ['###', '#.#', '#.#', '#.#', '###'],
  '1': ['.#.', '##.', '.#.', '.#.', '###'],
  '2': ['##.', '..#', '.#.', '#..', '###'],
  '3': ['##.', '..#', '.#.', '..#', '##.'],
  '4': ['#.#', '#.#', '###', '..#', '..#'],
  '5': ['###', '#..', '##.', '..#', '##.'],
  '6': ['.##', '#..', '###', '#.#', '###'],
  '7': ['###', '..#', '.#.', '.#.', '.#.'],
  '8': ['###', '#.#', '###', '#.#', '###'],
  '9': ['###', '#.#', '###', '..#', '##.'],
  ':': ['.', '#', '.', '#', '.'],
  '.': ['.', '.', '.', '.', '#'],
  ',': ['.', '.', '.', '#', '#'],
  '!': ['#', '#', '#', '.', '#'],
  "'": ['#', '#', '.', '.', '.'],
  '-': ['..', '..', '##', '..', '..'],
  '&': ['.#.', '#.#', '.#.', '#.#', '.##'],
  '/': ['..#', '..#', '.#.', '#..', '#..'],
  '?': ['##.', '..#', '.#.', '...', '.#.'],
  '+': ['...', '.#.', '###', '.#.', '...'],
};

/** Height of a line of text, in pixels. */
export const FONT_HEIGHT = 5;
/** Width of a space, in pixels (plus the usual gap). */
const SPACE = 2;

function glyph(character: string): readonly string[] | undefined {
  return GLYPH_ROWS[character.toUpperCase()];
}

function advance(character: string): number {
  return glyph(character)?.[0]?.length ?? SPACE;
}

/** Width of a line of text in pixels, without a trailing gap. */
export function textWidth(text: string): number {
  if (text.length === 0) return 0;
  let width = 0;
  for (const character of text) width += advance(character) + 1;
  return width - 1;
}

/** Paints one line of text with its top-left corner at (x, y). */
export function drawText(
  art: PixelBuffer,
  text: string,
  x: number,
  y: number,
  color: string,
): void {
  let left = x;
  for (const character of text) {
    const rows = glyph(character);
    rows?.forEach((row, dy) =>
      [...row].forEach((symbol, dx) => {
        if (symbol === '#') art.set(left + dx, y + dy, color);
      }),
    );
    left += advance(character) + 1;
  }
}

/** Paints a line of text centered on x. */
export function drawTextCentered(
  art: PixelBuffer,
  text: string,
  centerX: number,
  y: number,
  color: string,
): void {
  drawText(art, text, Math.round(centerX - textWidth(text) / 2), y, color);
}

/** Every character the font can draw (for tests and checks). */
export const FONT_CHARACTERS: readonly string[] = Object.keys(GLYPH_ROWS);
