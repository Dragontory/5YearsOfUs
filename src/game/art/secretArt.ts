import { drawTextCentered } from './pixelFont';
import { PixelBuffer } from './pixelBuffer';

/**
 * The hidden stars and the secret: a star waiting to be found, the old gate in the
 * garden's balustrade and the stair of light behind it, and the secret place's telescope,
 * open book and bright stars; also the little extras (a tree with carved initials, a
 * folded note, a tucked-away photo, a kitten). Drawn in code; original art.
 */

const OUTLINE = '#3a2a2e';
const GOLD = { dark: '#c98a1c', base: '#f2c84b', light: '#ffe58a', shine: '#fffbe0' } as const;
const IRON = { dark: '#2c2a36', base: '#46435a', light: '#6c6886' } as const;
const STONE = { dark: '#8c857c', base: '#b6aea2', light: '#d6cfc4' } as const;
const BRASS = { dark: '#8a5a1e', base: '#c8933a', light: '#efc26a' } as const;
const WOOD = { dark: '#4c3424', base: '#6e4c34', light: '#916848' } as const;
const PAPER = { base: '#f6efdf', shade: '#ddd2bb', light: '#fffaf0' } as const;
const BARK = { dark: '#3e2c22', base: '#5b4232', light: '#7a5a44', carve: '#c9a77e' } as const;
const LEAF = { dark: '#24452f', base: '#336240', light: '#4b8256', sun: '#6aa46c' } as const;

type Rows = readonly string[];

function fromRows(rows: Rows, colors: Readonly<Record<string, string>>): PixelBuffer {
  const art = new PixelBuffer(rows[0]?.length ?? 0, rows.length);
  rows.forEach((row, y) => {
    [...row].forEach((ch, x) => {
      const color = colors[ch];
      if (color) art.set(x, y, color);
    });
  });
  return art;
}

/** A hidden star, 11 × 11: gold, five points, a bright middle. */
export function paintHiddenStar(): PixelBuffer {
  return fromRows(
    [
      '.....o.....',
      '....oSo....',
      '...oLSLo...',
      'ooooLSLoooo',
      'oLLLSSSLLLo',
      '.oLLLSLLLo.',
      '..oLLLLLo..',
      '..oLLoLLo..',
      '.oLLo.oLLo.',
      '.oLo...oLo.',
      '.oo.....oo.',
    ],
    { o: GOLD.dark, L: GOLD.base, S: GOLD.shine },
  );
}

/** A small lit star, 5 × 5, for the gate's hollows. */
export function paintSocketStar(): PixelBuffer {
  return fromRows(['..S..', '.SLS.', 'SLWLS', '.SLS.', '..S..'], {
    S: GOLD.base,
    L: GOLD.light,
    W: GOLD.shine,
  });
}

/** A bright star of the secret place's constellation, 13 × 13: a four-pointed sparkle. */
export function paintBrightStar(): PixelBuffer {
  const art = new PixelBuffer(13, 13);
  for (let i = 0; i < 13; i++) {
    const d = Math.abs(i - 6);
    const color = d === 0 ? '#ffffff' : d < 3 ? '#fff6d0' : d < 5 ? '#ffe7a0' : '#e8c46a';
    art.set(i, 6, color);
    art.set(6, i, color);
  }
  for (const [x, y] of [
    [5, 5],
    [7, 5],
    [5, 7],
    [7, 7],
  ] as const) {
    art.set(x, y, '#fff6d0');
  }
  return art;
}

/** Where the gate's five star hollows are, on its art (centres). */
export const GATE_SOCKETS: readonly (readonly [number, number])[] = [
  [6, 13],
  [10, 7],
  [16, 5],
  [22, 7],
  [26, 13],
];
export const GATE_ART = { width: 32, height: 46 } as const;

/**
 * The old gate in the balustrade, 32 × 46: a stone arch with five star-shaped hollows
 * round it, and iron gates, shut (or swung open, back against the pillars).
 */
export function paintSecretGate(open: boolean): PixelBuffer {
  const { width, height } = GATE_ART;
  const art = new PixelBuffer(width, height);
  // Pillars.
  for (const x of [0, width - 5]) {
    art.fillRect(x, 12, 5, height - 12, STONE.base);
    art.fillRect(x, 12, 1, height - 12, STONE.light);
    art.fillRect(x + 4, 12, 1, height - 12, STONE.dark);
    art.fillRect(x - (x === 0 ? 0 : 1), height - 4, 6, 4, STONE.dark);
  }
  // The arch.
  for (let x = 0; x < width; x++) {
    const t = (x - (width - 1) / 2) / ((width - 1) / 2);
    const top = Math.round(3 + 10 * t * t);
    for (let y = top; y < top + 5; y++) {
      art.set(x, y, y === top ? STONE.light : y === top + 4 ? STONE.dark : STONE.base);
    }
  }
  // The hollows, dark until a star sits in one.
  for (const [cx, cy] of GATE_SOCKETS) {
    for (const [dx, dy] of [
      [0, -1],
      [-1, 0],
      [0, 0],
      [1, 0],
      [0, 1],
    ] as const) {
      art.set(cx + dx, cy + dy, IRON.dark);
    }
  }
  // The gates.
  const bars = open ? [6, 8, width - 9, width - 7] : [7, 10, 13, 16, 19, 22, 25];
  for (const x of bars) {
    art.fillRect(x, 17, 1, height - 19, IRON.base);
    art.set(x, 16, IRON.light);
  }
  if (!open) {
    art.fillRect(6, 20, width - 12, 1, IRON.base);
    art.fillRect(6, height - 8, width - 12, 1, IRON.base);
    // Scrolls of ironwork, and the lock.
    for (const x of [9, 21]) {
      art.set(x, 22, IRON.light);
      art.set(x + 1, 23, IRON.light);
      art.set(x, 24, IRON.light);
    }
    art.fillRect(15, 28, 3, 4, BRASS.base);
    art.set(16, 30, BRASS.dark);
  } else {
    art.fillRect(5, 20, 5, 1, IRON.base);
    art.fillRect(width - 10, 20, 5, 1, IRON.base);
  }
  art.outline(OUTLINE);
  return art;
}

/** A step of the stair of light, 32 × 16: a pale, glowing tread with a few sparkles. */
export function paintStarStep(): PixelBuffer {
  const art = new PixelBuffer(32, 16);
  art.fillRect(2, 5, 28, 7, '#9fb4e8');
  art.fillRect(3, 5, 26, 2, '#e9f0ff');
  art.fillRect(2, 11, 28, 1, '#6f86c4');
  art.fillRect(1, 6, 1, 5, '#7d93cf');
  art.fillRect(30, 6, 1, 5, '#7d93cf');
  for (const [x, y] of [
    [6, 8],
    [14, 9],
    [21, 7],
    [26, 9],
  ] as const) {
    art.set(x, y, '#ffffff');
  }
  return art;
}

/** Four steps of the stair of light, 32 × 64 (the secret place's decal). */
export function paintStarStair(): PixelBuffer {
  const art = new PixelBuffer(32, 64);
  const step = paintStarStep();
  for (let i = 0; i < 4; i++) {
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 32; x++) {
        const color = step.get(x, y);
        if (color) art.set(x, i * 16 + y, color);
      }
    }
  }
  return art;
}

/**
 * A wooden bench seen from behind, 32 × 26: its back in front, slats and a rail, the
 * seat's edge behind it, and legs. Whoever sits on it shows from the waist up.
 */
export function paintStargazingBench(): PixelBuffer {
  const art = new PixelBuffer(32, 26);
  // Legs, and the seat's frame between them.
  for (const x of [2, 28]) {
    art.fillRect(x, 8, 2, 18, WOOD.dark);
    art.set(x, 8, WOOD.base);
  }
  art.fillRect(2, 17, 28, 2, WOOD.dark);
  for (const x of [6, 24]) art.fillRect(x, 19, 2, 7, WOOD.dark);
  // The back: a rail on top and three slats.
  art.fillRect(1, 2, 30, 3, WOOD.base);
  art.fillRect(1, 2, 30, 1, WOOD.light);
  for (const y of [7, 11]) {
    art.fillRect(2, y, 28, 2, WOOD.base);
    art.fillRect(2, y, 28, 1, WOOD.light);
  }
  art.fillRect(3, 14, 26, 2, WOOD.base);
  art.outline(OUTLINE);
  return art;
}

/** A brass telescope on a wooden tripod, pointing up at the sky. 16 × 30. */
export function paintTelescope(): PixelBuffer {
  const art = new PixelBuffer(16, 30);
  // Tripod.
  for (let i = 0; i < 13; i++) {
    art.set(8 - Math.round(i * 0.45), 17 + i, WOOD.base);
    art.set(8 + Math.round(i * 0.45), 17 + i, WOOD.dark);
    art.set(8, 17 + i, i % 2 === 0 ? WOOD.light : WOOD.base);
  }
  art.fillRect(6, 15, 5, 3, BRASS.dark);
  // The tube, angled up to the right.
  for (let i = 0; i < 14; i++) {
    const x = 2 + i;
    const y = 18 - Math.round(i * 0.95);
    art.fillRect(x - 1, y - 2, 2, 4, i < 4 ? BRASS.dark : BRASS.base);
    art.set(x, y - 2, BRASS.light);
  }
  art.fillRect(12, 2, 4, 5, BRASS.base);
  art.fillRect(13, 2, 2, 1, BRASS.light);
  art.set(15, 3, '#cfe3ff');
  art.outline(OUTLINE);
  return art;
}

/** A wooden stand with an open book on it, its pages softly lit. 18 × 26. */
export function paintBookStand(): PixelBuffer {
  const art = new PixelBuffer(18, 26);
  // Post and foot.
  art.fillRect(8, 10, 3, 13, WOOD.base);
  art.fillRect(8, 10, 1, 13, WOOD.light);
  art.fillRect(4, 23, 11, 3, WOOD.dark);
  art.fillRect(5, 23, 9, 1, WOOD.base);
  // The slanted top.
  art.fillRect(1, 6, 16, 5, WOOD.dark);
  art.fillRect(1, 6, 16, 1, WOOD.light);
  // The open book.
  art.fillRect(2, 2, 7, 6, PAPER.base);
  art.fillRect(10, 2, 7, 6, PAPER.base);
  art.fillRect(9, 2, 1, 6, PAPER.shade);
  art.fillRect(2, 1, 6, 1, PAPER.light);
  art.fillRect(11, 1, 6, 1, PAPER.light);
  for (const y of [3, 5]) {
    art.fillRect(3, y, 5, 1, '#9a8f9e');
    art.fillRect(11, y, 5, 1, '#9a8f9e');
  }
  art.set(13, 6, '#d9577a');
  art.outline(OUTLINE);
  return art;
}

/** How wide the carved initials may be (the heart on the trunk). */
export const CARVED_TEXT_WIDTH = 15;

/**
 * An old tree with a heart carved into its trunk, and initials in the heart (its `text`,
 * one line of up to about 4 characters, like initials joined by a plus). 48 × 60.
 */
export function paintCarvedTree(lines: readonly string[]): PixelBuffer {
  const art = new PixelBuffer(48, 60);
  // The trunk: broad, with roots.
  art.fillRect(15, 26, 18, 32, BARK.base);
  art.fillRect(15, 26, 3, 32, BARK.light);
  art.fillRect(30, 26, 3, 32, BARK.dark);
  art.fillRect(11, 55, 26, 5, BARK.base);
  art.fillRect(9, 58, 6, 2, BARK.dark);
  art.fillRect(33, 58, 6, 2, BARK.dark);
  for (let y = 28; y < 56; y += 5) art.set(20 + ((y * 7) % 9), y, BARK.dark);
  // The crown.
  const blobs: [number, number, number, string][] = [
    [24, 14, 14, LEAF.dark],
    [12, 18, 10, LEAF.dark],
    [36, 18, 10, LEAF.dark],
    [24, 12, 12, LEAF.base],
    [13, 17, 8, LEAF.base],
    [35, 17, 8, LEAF.base],
    [20, 8, 6, LEAF.light],
    [11, 14, 4, LEAF.light],
    [17, 5, 3, LEAF.sun],
  ];
  for (const [cx, cy, r, color] of blobs) {
    for (let y = cy - r; y <= cy + r; y++) {
      for (let x = cx - r; x <= cx + r; x++) {
        if (Math.hypot(x - cx, (y - cy) * 1.15) <= r) art.set(x, y, color);
      }
    }
  }
  // The carved heart, and the initials in it.
  const heart = [
    '.xx...xx.',
    'xxxx.xxxx',
    'xxxxxxxxx',
    '.xxxxxxx.',
    '..xxxxx..',
    '...xxx...',
    '....x....',
  ];
  heart.forEach((row, y) => {
    [...row].forEach((ch, x) => {
      if (ch !== 'x') return;
      art.set(15 + x * 2, 33 + y * 2, BARK.carve);
      art.set(16 + x * 2, 33 + y * 2, BARK.carve);
      art.set(15 + x * 2, 34 + y * 2, BARK.carve);
      art.set(16 + x * 2, 34 + y * 2, BARK.carve);
    });
  });
  drawTextCentered(art, lines[0] ?? '', 24, 36, BARK.dark);
  art.outline(OUTLINE);
  return art;
}

/** A small folded note on the ground, 9 × 7. */
export function paintFoldedNote(): PixelBuffer {
  return fromRows(
    ['.........', '.LLLLLLo.', '.LPPPPSo.', '.LPPPSSo.', '.LPPSSSo.', '.ooooooo.', '.........'],
    { L: PAPER.light, P: PAPER.base, S: PAPER.shade, o: OUTLINE },
  );
}

/** The corner of a photo tucked under a hedge, 10 × 8. */
export function paintTuckedPhoto(): PixelBuffer {
  return fromRows(
    [
      '..........',
      '.oooooo...',
      '.oWWWWWo..',
      '.oWbbsWWo.',
      '.oWbgssWo.',
      '.oWggrsWo.',
      '.oWWWWWWo.',
      '..oooooo..',
    ],
    { o: OUTLINE, W: '#fbfaf5', b: '#7fb2e5', s: '#f2c84b', g: '#5f9c5a', r: '#d9577a' },
  );
}

/** One frame of the kitten. */
export const KITTEN_FRAME = { width: 12, height: 11 } as const;
/** Frames: sitting, blinking, two steps of walking (facing left; flipped for right). */
export const KITTEN_FRAMES = 4;

/** A little white kitten with a pink nose, 4 frames of 12 × 11, side by side. */
export function paintKittenSheet(): PixelBuffer {
  const sit: Rows = [
    '.o.o........',
    'oWoWo.......',
    'oWWWWo......',
    'oWkWkWo.....',
    'oWWpWWo...o.',
    '.oWWWo...oWo',
    '.oWWWWooooWo',
    'oWWWWWWWWWo.',
    'oWWWWWWWWWo.',
    'oWsWWWsWWo..',
    '.oo.oo.oo...',
  ];
  const blink = sit.map((row, y) => (y === 3 ? 'oWoWoWo.....' : row));
  const walkA: Rows = [
    '..o.o.......',
    '.oWoWo......',
    '.oWWWWo.....',
    '.oWkWkWooo.o',
    '.oWWpWWWWWoW',
    '..oWWWWWWWWo',
    '..oWWWWWWWWo',
    '..oWWWWWWWo.',
    '..oWo.oWoWo.',
    '..oo..oo.oo.',
    '............',
  ];
  const walkB: Rows = [
    '..o.o.......',
    '.oWoWo......',
    '.oWWWWo.....',
    '.oWkWkWooo.o',
    '.oWWpWWWWWoW',
    '..oWWWWWWWWo',
    '..oWWWWWWWWo',
    '..oWWWWWWWo.',
    '...oWooWo.oo',
    '...oo..oo...',
    '............',
  ];
  const colors = { o: '#5d4a52', W: '#fbf7f2', k: '#2c2430', p: '#f29aae', s: '#e6dcd4' };
  const sheet = new PixelBuffer(KITTEN_FRAME.width * KITTEN_FRAMES, KITTEN_FRAME.height);
  [sit, blink, walkA, walkB].forEach((rows, frame) => {
    const art = fromRows(rows, colors);
    for (let y = 0; y < art.height; y++) {
      for (let x = 0; x < art.width; x++) {
        const color = art.get(x, y);
        if (color) sheet.set(frame * KITTEN_FRAME.width + x, y, color);
      }
    }
  });
  return sheet;
}
