import { PixelBuffer } from './pixelBuffer';

/**
 * Little animals for the park, and its falling leaves, as sprite sheets (frames side by
 * side, one row per kind). All face right; the game mirrors them to face left.
 */

/** Bird frames: standing, pecking, mid-hop, and two wing beats in flight. */
export const BIRD_POSES = ['stand', 'peck', 'hop', 'wings-up', 'wings-down'] as const;
export type BirdPose = (typeof BIRD_POSES)[number];
/** Sparrows, cardinals (Ohio's state bird) and robins, and gulls on the beach. */
export const BIRD_KINDS = ['sparrow', 'cardinal', 'robin', 'gull'] as const;
/** The little birds of lawns and parks (the first kinds); the gull is a beach's. */
export const SONGBIRDS = 3;
export const GULL = BIRD_KINDS.indexOf('gull');
export const BIRD_FRAME = { width: 10, height: 8 } as const;

const BIRD_ART: Readonly<Record<BirdPose, readonly string[]>> = {
  stand: [
    '..........',
    '......cc..',
    '.....hhek.',
    '..dbbbbb..',
    '.ddbbwww..',
    'dd..wwww..',
    '.....l.l..',
    '..........',
  ],
  peck: [
    '..........',
    '..........',
    '...dbbb...',
    '.ddbbbbbc.',
    'dd.bwwwhh.',
    '....wwwhek',
    '.....l.l..',
    '..........',
  ],
  hop: [
    '......cc..',
    '.....hhek.',
    '..dbbbbb..',
    '.ddbbwww..',
    'dd..wwww..',
    '.....l.l..',
    '..........',
    '..........',
  ],
  'wings-up': [
    '...dd.....',
    '....dd....',
    '....bdbcc.',
    '.ddbbbbhek',
    'dd..bwww..',
    '..........',
    '..........',
    '..........',
  ],
  'wings-down': [
    '..........',
    '.......cc.',
    '.ddbbbbhek',
    'dd..bwwb..',
    '....dbd...',
    '....dd....',
    '..........',
    '..........',
  ],
};

const BIRD_COLORS: Readonly<Record<(typeof BIRD_KINDS)[number], Readonly<Record<string, string>>>> =
  {
    sparrow: {
      b: '#9a6c45',
      d: '#6a4a30',
      w: '#e6d6b8',
      h: '#8a6040',
      c: '#7c5236',
      e: '#1d1512',
      k: '#4e4038',
      l: '#6e5a48',
    },
    cardinal: {
      b: '#d13a2e',
      d: '#8e2621',
      w: '#e2584a',
      h: '#d13a2e',
      c: '#e04a3a',
      e: '#1a1210',
      k: '#f29a38',
      l: '#7a4a3a',
    },
    robin: {
      b: '#6d6762',
      d: '#47423f',
      w: '#e2773c',
      h: '#3f3a37',
      c: '#3f3a37',
      e: '#f2ede4',
      k: '#f0c24a',
      l: '#7a6a5a',
    },
    // White, with gray wings, a yellow bill and pink legs.
    gull: {
      b: '#f3f3ef',
      d: '#97a1ad',
      w: '#ffffff',
      h: '#f7f7f4',
      c: '#e9e9e4',
      e: '#1d1d22',
      k: '#f2c230',
      l: '#e29a7a',
    },
  };

export function paintBirdSheet(): PixelBuffer {
  const { width, height } = BIRD_FRAME;
  const art = new PixelBuffer(width * BIRD_POSES.length, height * BIRD_KINDS.length);
  BIRD_KINDS.forEach((kind, row) => {
    BIRD_POSES.forEach((pose, column) => {
      BIRD_ART[pose].forEach((line, y) =>
        [...line].forEach((symbol, x) => {
          const color = BIRD_COLORS[kind][symbol];
          if (color) art.set(column * width + x, row * height + y, color);
        }),
      );
    });
  });
  return art;
}

/** Duck frames: paddling (two strokes) and dabbling, tail up. Drakes, then hens. */
export const DUCK_POSES = ['paddle-a', 'paddle-b', 'dabble'] as const;
export const DUCK_KINDS = ['drake', 'hen'] as const;
export const DUCK_FRAME = { width: 16, height: 11 } as const;

const DUCK_ART: Readonly<Record<(typeof DUCK_POSES)[number], readonly string[]>> = {
  'paddle-a': [
    '................',
    '..........gg....',
    '.........gggey..',
    '..........gg.yy.',
    '...........cc...',
    '....bbbbbbbrr...',
    '..kbwwwwwwwrr...',
    '.kkbwwwwwwwbb...',
    '...ssssssssss...',
    '..r..........r..',
    '................',
  ],
  'paddle-b': [
    '................',
    '..........gg....',
    '.........gggey..',
    '..........gg.yy.',
    '...........cc...',
    '....bbbbbbbrr...',
    '..kbwwwwwwwrr...',
    '.kkbwwwwwwwbb...',
    '...ssssssssss...',
    '.r............r.',
    '................',
  ],
  dabble: [
    '................',
    '................',
    '................',
    '.....k..........',
    '....kkb.........',
    '.....bwwbb......',
    '.....bwwwwbbr...',
    '......wwwwbrrgg.',
    '...ssssssssssyy.',
    '..r..........r..',
    '................',
  ],
};

const DUCK_COLORS: Readonly<Record<(typeof DUCK_KINDS)[number], Readonly<Record<string, string>>>> =
  {
    drake: {
      g: '#2f7a4a',
      e: '#101010',
      y: '#e9c43c',
      c: '#f4f1e6',
      b: '#8a7f78',
      w: '#c9c3bb',
      r: '#7a4a32',
      k: '#2c2a2a',
      s: '#3f7aa0',
    },
    hen: {
      g: '#8f6a45',
      e: '#2a1a10',
      y: '#d99a3a',
      c: '#8f6a45',
      b: '#7a5a3c',
      w: '#b08a60',
      r: '#6a4a30',
      k: '#5a4030',
      s: '#3f7aa0',
    },
  };

export function paintDuckSheet(): PixelBuffer {
  const { width, height } = DUCK_FRAME;
  const art = new PixelBuffer(width * DUCK_POSES.length, height * DUCK_KINDS.length);
  DUCK_KINDS.forEach((kind, row) => {
    DUCK_POSES.forEach((pose, column) => {
      DUCK_ART[pose].forEach((line, y) =>
        [...line].forEach((symbol, x) => {
          // Ripples ('r') are a pale line on the water, the same for both.
          const color = symbol === 'r' && y >= 9 ? '#b9e0ec' : DUCK_COLORS[kind][symbol];
          if (color) art.set(column * width + x, row * height + y, color);
        }),
      );
    });
  });
  return art;
}

/** Falling leaves: one row per color, a flat leaf and one turned on its edge. */
export const LEAF_FRAME = { width: 5, height: 5 } as const;
export const LEAF_COLORS = [
  ['#ec8c34', '#b85a24'],
  ['#f4c048', '#c58c2a'],
  ['#d2502e', '#93321f'],
  ['#b0773e', '#7a4f2a'],
] as const;

export function paintLeafSheet(): PixelBuffer {
  const { width, height } = LEAF_FRAME;
  const shapes = [
    ['.....', '..ll.', '.lld.', '.dd..', 'd....'],
    ['.....', '...l.', '..ld.', '.ld..', '.....'],
  ];
  const art = new PixelBuffer(width * shapes.length, height * LEAF_COLORS.length);
  LEAF_COLORS.forEach(([light, dark], row) => {
    shapes.forEach((shape, column) => {
      shape.forEach((line, y) =>
        [...line].forEach((symbol, x) => {
          const color = symbol === 'l' ? light : symbol === 'd' ? dark : null;
          if (color) art.set(column * width + x, row * height + y, color);
        }),
      );
    });
  });
  return art;
}

/** A firefly's soft glow: a bright heart in a yellow-green halo (7 × 7, drawn additively). */
export function paintFirefly(): PixelBuffer {
  const art = new PixelBuffer(7, 7);
  for (let y = 0; y < 7; y++) {
    for (let x = 0; x < 7; x++) {
      const d = Math.hypot(x - 3, y - 3);
      if (d > 3.2) continue;
      const alpha = Math.round(255 * Math.max(0, 1 - d / 3.3) ** 2 * 0.7);
      art.set(x, y, `#b8f05a${alpha.toString(16).padStart(2, '0')}`);
    }
  }
  art.set(3, 3, '#fffbd0');
  for (const [x, y] of [
    [2, 3],
    [4, 3],
    [3, 2],
    [3, 4],
  ] as const) {
    art.set(x, y, '#e8ff8a');
  }
  return art;
}
