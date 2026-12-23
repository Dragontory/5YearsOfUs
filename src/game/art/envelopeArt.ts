import { PixelBuffer } from './pixelBuffer';

/**
 * The envelope that the handwritten letter arrives in, as pixel art (shown in the DOM,
 * scaled up crisply). Seen from the back: a pink lining inside, the pocket folds over
 * it, the flap on top sealed with a wax heart. Original art.
 */
export const ENVELOPE = { width: 112, height: 72, flap: 44 } as const;

const C = {
  outline: '#5a3a3a',
  paper: '#f6ecd9',
  paperLight: '#fffaf0',
  paperShade: '#e9dcc2',
  fold: '#d3c09d',
  lining: '#f2a7b8',
  liningDark: '#de8399',
  liningHeart: '#fcd5de',
  wax: '#c8323e',
  waxDark: '#8a1d29',
  waxLight: '#ef6a73',
  waxShine: '#ffc2c6',
} as const;

type Point = readonly [number, number];

/** The inside of the envelope (seen once the flap is open): a pink lining with little hearts. */
export function paintEnvelopeBack(): PixelBuffer {
  const { width, height } = ENVELOPE;
  const art = new PixelBuffer(width, height);
  art.fillRect(0, 0, width, height, C.lining);
  // Little hearts in rows, offset every other row.
  for (let y = 4; y < height - 4; y += 9) {
    const shift = (Math.floor(y / 9) % 2) * 6;
    for (let x = 3 + shift; x < width - 6; x += 12) tinyHeart(art, x, y, C.liningHeart);
  }
  // Shadow inside the top edge (the flap's crease).
  art.fillRect(1, 1, width - 2, 2, C.liningDark);
  frame(art, C.outline);
  return art;
}

/** The front of the pocket: the bottom flap and the two side flaps, folded over the lining. */
export function paintEnvelopePocket(): PixelBuffer {
  const { width, height } = ENVELOPE;
  const art = new PixelBuffer(width, height);
  const middle: Point = [width / 2, height * 0.5];
  const left: Point[] = [
    [0, 0],
    [middle[0] - 2, middle[1] + 4],
    [0, height],
  ];
  const right: Point[] = [
    [width, 0],
    [middle[0] + 2, middle[1] + 4],
    [width, height],
  ];
  const bottom: Point[] = [
    [0, height],
    [middle[0], middle[1] - 2],
    [width, height],
  ];
  fillTriangle(art, left, C.paperShade);
  fillTriangle(art, right, C.paperShade);
  fillTriangle(art, bottom, C.paper);
  // Light along the bottom flap's upper edges, shade along the folds.
  line(art, [1, height - 1], [middle[0], middle[1] - 2], C.fold);
  line(art, [width - 2, height - 1], [middle[0], middle[1] - 2], C.fold);
  line(art, [2, height - 2], [middle[0], middle[1]], C.paperLight);
  line(art, [width - 3, height - 2], [middle[0], middle[1]], C.paperLight);
  // The outline of the whole pocket.
  frameShape(art, C.outline);
  return art;
}

/** The flap, closed: a triangle down from the top edge, its tip near the middle. */
export function paintFlapClosed(): PixelBuffer {
  const { width, flap } = ENVELOPE;
  const art = new PixelBuffer(width, flap);
  fillTriangle(
    art,
    [
      [0, 0],
      [width, 0],
      [width / 2, flap],
    ],
    C.paper,
  );
  // A soft light near the top, a crease along the edges.
  for (let y = 1; y < 6; y++) {
    for (let x = 0; x < width; x++) if (art.get(x, y) === C.paper) art.set(x, y, C.paperLight);
  }
  frameShape(art, C.outline);
  return art;
}

/** The flap, open: pointing up above the envelope, its pink inside showing. */
export function paintFlapOpen(): PixelBuffer {
  const { width, flap } = ENVELOPE;
  const art = new PixelBuffer(width, flap);
  fillTriangle(
    art,
    [
      [0, flap],
      [width, flap],
      [width / 2, 0],
    ],
    C.lining,
  );
  for (let y = flap - 4; y < flap; y++) {
    for (let x = 0; x < width; x++) if (art.get(x, y) === C.lining) art.set(x, y, C.liningDark);
  }
  frameShape(art, C.outline);
  return art;
}

/** The wax seal: a heart with a rim of wax, 18 × 16. */
export function paintWaxHeart(): PixelBuffer {
  const rows = [
    '...xxxx....xxxx...',
    '..xWWWWx..xWWWWx..',
    '.xWLLWWWxxWWWWWWx.',
    'xWLSLWWWWWWWWWWWWx',
    'xWLLWWWWWWWWWWWWWx',
    'xWWWWWWWWWWWWWWWDx',
    'xWWWWWWWWWWWWWWWDx',
    '.xWWWWWWWWWWWWWDx.',
    '..xWWWWWWWWWWWDx..',
    '...xWWWWWWWWWDx...',
    '....xWWWWWWWDx....',
    '.....xWWWWWDx.....',
    '......xWWWDx......',
    '.......xWDx.......',
    '........xx........',
    '..................',
  ];
  const colors: Readonly<Record<string, string>> = {
    x: C.waxDark,
    W: C.wax,
    L: C.waxLight,
    S: C.waxShine,
    D: C.waxDark,
  };
  const art = new PixelBuffer(18, 16);
  rows.forEach((row, y) => {
    [...row].forEach((ch, x) => {
      const color = colors[ch];
      if (color) art.set(x, y, color);
    });
  });
  return art;
}

function tinyHeart(art: PixelBuffer, x: number, y: number, color: string): void {
  for (const [dx, dy] of [
    [0, 0],
    [2, 0],
    [0, 1],
    [1, 1],
    [2, 1],
    [1, 2],
  ] as const) {
    art.set(x + dx, y + dy, color);
  }
}

function frame(art: PixelBuffer, color: string): void {
  for (let x = 0; x < art.width; x++) {
    art.set(x, 0, color);
    art.set(x, art.height - 1, color);
  }
  for (let y = 0; y < art.height; y++) {
    art.set(0, y, color);
    art.set(art.width - 1, y, color);
  }
}

/** Outlines every filled pixel that touches an empty one or the edge. */
function frameShape(art: PixelBuffer, color: string): void {
  const edge: [number, number][] = [];
  for (let y = 0; y < art.height; y++) {
    for (let x = 0; x < art.width; x++) {
      if (!art.isOpaque(x, y)) continue;
      const open = (nx: number, ny: number): boolean =>
        nx < 0 || ny < 0 || nx >= art.width || ny >= art.height || !art.isOpaque(nx, ny);
      if (open(x - 1, y) || open(x + 1, y) || open(x, y - 1) || open(x, y + 1)) edge.push([x, y]);
    }
  }
  for (const [x, y] of edge) art.set(x, y, color);
}

function fillTriangle(art: PixelBuffer, [a, b, c]: readonly Point[], color: string): void {
  if (!a || !b || !c) return;
  const side = (p: Point, q: Point, x: number, y: number): number =>
    (q[0] - p[0]) * (y - p[1]) - (q[1] - p[1]) * (x - p[0]);
  for (let y = 0; y < art.height; y++) {
    for (let x = 0; x < art.width; x++) {
      const px = x + 0.5;
      const py = y + 0.5;
      const d1 = side(a, b, px, py);
      const d2 = side(b, c, px, py);
      const d3 = side(c, a, px, py);
      const negative = d1 < 0 || d2 < 0 || d3 < 0;
      const positive = d1 > 0 || d2 > 0 || d3 > 0;
      if (!(negative && positive)) art.set(x, y, color);
    }
  }
}

function line(art: PixelBuffer, [x0, y0]: Point, [x1, y1]: Point, color: string): void {
  const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0));
  for (let i = 0; i <= steps; i++) {
    const t = steps === 0 ? 0 : i / steps;
    const x = Math.round(x0 + (x1 - x0) * t);
    const y = Math.round(y0 + (y1 - y0) * t);
    if (art.isOpaque(x, y)) art.set(x, y, color);
  }
}
