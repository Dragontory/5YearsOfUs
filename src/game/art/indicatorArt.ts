import type { IndicatorIcon } from '../interactions/types';
import { PixelBuffer } from './pixelBuffer';
import { parsePixelGrid, type Palette } from './pixelGrid';

const INK = '#5a3d55';
const HEART = '#d9577a';
const PAPER = '#fff6ec';
const OUTLINE = '#22161f';

/** 7×5 glyphs, drawn inside the speech bubble and on the touch button. */
export const GLYPHS: Readonly<Record<IndicatorIcon, readonly string[]>> = {
  talk: ['.......', '.......', '.i.i.i.', '.......', '.......'],
  read: ['.......', '.iiiii.', '.......', '.iiii..', '.......'],
  inspect: ['...i...', '...i...', '...i...', '.......', '...i...'],
  memory: ['.ii.ii.', 'iiiiiii', '.iiiii.', '..iii..', '...i...'],
};

/** Glyph color inside the bubble (memories get a rose heart). */
export function glyphInk(icon: IndicatorIcon): string {
  return icon === 'memory' ? HEART : INK;
}

/** 9×9 speech bubble with a little tail pointing down at the object. */
const BUBBLE = [
  '.ooooooo.',
  'owwwwwwwo',
  'owwwwwwwo',
  'owwwwwwwo',
  'owwwwwwwo',
  'owwwwwwwo',
  '.ooowooo.',
  '...owo...',
  '....o....',
];

const BUBBLE_PALETTE: Palette = { o: OUTLINE, w: PAPER };

/** Floating indicator: a bubble with the icon inside. Its tail tip is the bottom-center pixel. */
export function paintIndicator(icon: IndicatorIcon): PixelBuffer {
  const art = new PixelBuffer(9, 9);
  art.stamp(parsePixelGrid(BUBBLE, BUBBLE_PALETTE), 0, 0);
  art.stamp(parsePixelGrid(GLYPHS[icon], { i: glyphInk(icon) }), 1, 1);
  return art;
}

/** A glyph on its own, in a given color (used large on the touch button). */
export function paintGlyph(icon: IndicatorIcon, color: string): PixelBuffer {
  const grid = parsePixelGrid(GLYPHS[icon], { i: color });
  const art = new PixelBuffer(grid.width, grid.height);
  art.stamp(grid, 0, 0);
  return art;
}

/** 5×5 twinkle for the sparkle effect. */
export function paintSparkle(): PixelBuffer {
  const art = new PixelBuffer(5, 5);
  art.stamp(
    parsePixelGrid(['..y..', '..w..', 'ywwwy', '..w..', '..y..'], { w: '#ffffff', y: '#ffe9a8' }),
    0,
    0,
  );
  return art;
}

/** 9×9 arrow pointing right, shown at an open exit (rotated for other directions). */
export function paintExitArrow(): PixelBuffer {
  const art = new PixelBuffer(9, 9);
  art.stamp(
    parsePixelGrid(
      [
        '....o....',
        '....oo...',
        'ooooowo..',
        'owwwwwwo.',
        'owwwwwwwo',
        'owwwwwwo.',
        'ooooowo..',
        '....oo...',
        '....o....',
      ],
      { o: '#3b2c3e', w: '#fff3d6' },
    ),
    0,
    0,
  );
  return art;
}

/** Feelings shown in a bubble over whoever is speaking (from the line's expression). */
export const EMOTES = ['happy', 'blush', 'surprised', 'thinking', 'sad'] as const;
export type Emote = (typeof EMOTES)[number];

/** 7×5 glyphs for the emote bubbles, and their colors. */
export const EMOTE_GLYPHS: Readonly<Record<Emote, { grid: readonly string[]; ink: string }>> = {
  // A little musical note.
  happy: { grid: ['...ii..', '...i.i.', '...i...', '.iii...', '.ii....'], ink: INK },
  blush: { grid: GLYPHS.memory, ink: HEART },
  surprised: { grid: GLYPHS.inspect, ink: '#c2413f' },
  thinking: { grid: ['..iii..', '.....i.', '...ii..', '.......', '...i...'], ink: INK },
  // A teardrop.
  sad: { grid: ['...i...', '..iii..', '.iiiii.', '.iiiii.', '..iii..'], ink: '#5f8fc9' },
};

/** An emote bubble: the speech bubble with a feeling inside. */
export function paintEmote(emote: Emote): PixelBuffer {
  const { grid, ink } = EMOTE_GLYPHS[emote];
  const art = new PixelBuffer(9, 9);
  art.stamp(parsePixelGrid(BUBBLE, BUBBLE_PALETTE), 0, 0);
  art.stamp(parsePixelGrid(grid, { i: ink }), 1, 1);
  return art;
}

/** A glint of light on water: a short bright dash, brightest in the middle. */
export function paintWaterGlint(): PixelBuffer {
  const art = new PixelBuffer(5, 1);
  art.stamp(parsePixelGrid(['bwWwb'], { b: '#bfe6ef', w: '#e6f7fa', W: '#ffffff' }), 0, 0);
  return art;
}
