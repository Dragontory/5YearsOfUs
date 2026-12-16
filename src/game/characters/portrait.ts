import { PixelBuffer } from '../art/pixelBuffer';
import { parsePixelGrid, type Palette } from '../art/pixelGrid';
import { mix, shade } from '../utils/color';
import type { Expression } from './expressions';
import { CHARACTER_OUTLINE, DEFAULT_INNER_TOP } from './palette';
import type { CharacterAppearance, HairStyle } from './types';

/** Portraits are square, drawn at this size in game pixels. */
export const PORTRAIT_SIZE = 40;

export interface PortraitFrame {
  /** Eyes closed (for the occasional blink). */
  readonly blink?: boolean;
  /** Mouth open (alternates with closed while talking). */
  readonly talking?: boolean;
}

type Eyes = 'open' | 'happy' | 'wide' | 'sad' | 'closed';
type Brows = 'neutral' | 'relaxed' | 'raised' | 'worried' | 'thinking';
type Mouth = 'smile' | 'grin' | 'o' | 'frown' | 'flat';

interface Face {
  readonly eyes: Eyes;
  readonly brows: Brows;
  readonly mouth: Mouth;
  readonly blush: 0 | 1 | 2;
}

const FACES: Readonly<Record<Expression, Face>> = {
  neutral: { eyes: 'open', brows: 'neutral', mouth: 'smile', blush: 0 },
  happy: { eyes: 'happy', brows: 'relaxed', mouth: 'grin', blush: 1 },
  blush: { eyes: 'open', brows: 'worried', mouth: 'smile', blush: 2 },
  surprised: { eyes: 'wide', brows: 'raised', mouth: 'o', blush: 0 },
  sad: { eyes: 'sad', brows: 'worried', mouth: 'frown', blush: 0 },
  thinking: { eyes: 'open', brows: 'thinking', mouth: 'flat', blush: 0 },
};

// Left-eye grids (k lash, i iris, w highlight). The right eye is mirrored, except that
// highlights stay on the same side so the light direction is consistent.
const EYE_GRIDS: Readonly<Record<Exclude<Eyes, 'closed'>, readonly string[]>> = {
  open: ['kkk', 'iwi', 'iii', '.i.'],
  wide: ['.k.', 'kwk', 'iwi', 'iii', '.i.'],
  sad: ['..k', 'kwi', 'iii', '.i.'],
  happy: ['.k.', 'k.k'],
};

/** Mouth grids, centered on the face (k line, r inside). */
const MOUTHS: Readonly<Record<Mouth, { closed: readonly string[]; open: readonly string[] }>> = {
  smile: { closed: ['k..k', '.kk.'], open: ['kkkk', '.rr.'] },
  grin: { closed: ['kkkk', 'krrk', '.kk.'], open: ['kkkk', 'krrk', 'krrk', '.kk.'] },
  o: { closed: ['.kk.', 'k..k', '.kk.'], open: ['.kk.', 'krrk', 'krrk', '.kk.'] },
  frown: { closed: ['.kk.', 'k..k'], open: ['.kk.', 'krrk'] },
  flat: { closed: ['.kk.'], open: ['.kk.', '.rr.'] },
};

const CENTER = 20;
const EYE_TOP = 20;
const EYE_X = 13; // left eye's left column; the right eye mirrors it
const MOUTH_TOP = 26;

/**
 * Draws a chibi-style head-and-shoulders portrait for dialogue, from the same appearance
 * settings as the walking sprite, so the two always match.
 */
export function composePortrait(
  appearance: CharacterAppearance,
  expression: Expression,
  frame: PortraitFrame = {},
): PixelBuffer {
  const art = new PixelBuffer(PORTRAIT_SIZE, PORTRAIT_SIZE);
  const colors = portraitColors(appearance);
  const male = appearance.body === 'male';
  const style = appearance.hair.style;

  drawBackHair(art, style, colors);
  drawShoulders(art, appearance, colors, male);
  drawFace(art, colors, male);
  drawHair(art, style, colors);
  art.outline(CHARACTER_OUTLINE);

  const face = FACES[expression];
  drawBrows(art, face.brows, colors, style);
  drawEyes(art, frame.blink && face.eyes !== 'happy' ? 'closed' : face.eyes, colors, male);
  drawBlush(art, face.blush, colors);
  art.set(CENTER, 24, colors.skinShade); // nose, shaded on the side away from the light
  drawMouth(art, face.mouth, frame.talking ?? false, colors);
  return art;
}

interface PortraitColors {
  readonly skin: string;
  readonly skinShade: string;
  readonly skinLight: string;
  readonly hair: string;
  readonly hairLight: string;
  readonly hairShade: string;
  readonly hairDeep: string;
  readonly top: string;
  readonly topShade: string;
  readonly topLight: string;
  readonly inner: string;
  readonly innerShade: string;
  readonly drawstring: string;
  readonly iris: string;
  readonly lash: string;
  readonly blush: string;
  readonly mouth: string;
  readonly mouthInside: string;
}

function portraitColors(appearance: CharacterAppearance): PortraitColors {
  const { skin, eyes, hair, top } = appearance;
  return {
    skin,
    skinShade: shade(skin, -0.09),
    skinLight: shade(skin, 0.05),
    hair: hair.color,
    hairLight: shade(hair.color, 0.14),
    hairShade: shade(hair.color, -0.06),
    hairDeep: shade(hair.color, -0.12),
    top: top.color,
    topShade: shade(top.color, -0.12),
    topLight: shade(top.color, 0.08),
    inner: top.inner ?? DEFAULT_INNER_TOP,
    innerShade: shade(top.inner ?? DEFAULT_INNER_TOP, -0.1),
    drawstring: mix(top.color, '#ffffff', 0.6),
    iris: eyes,
    lash: CHARACTER_OUTLINE,
    blush: mix(skin, '#f2788a', 0.45),
    mouth: mix(CHARACTER_OUTLINE, '#b5505d', 0.45),
    mouthInside: '#c9606f',
  };
}

/** Face: round cheeks narrowing gently to the chin. */
function insideFace(x: number, y: number, male: boolean): boolean {
  const cy = 19;
  const ry = 11.5;
  const ny = (y + 0.5 - cy) / ry;
  const taper = ny > 0 ? 1 + ny * (male ? 0.18 : 0.3) : 1;
  const nx = ((x + 0.5 - CENTER) / 11) * taper;
  return nx * nx + ny * ny <= 1;
}

function drawFace(art: PixelBuffer, c: PortraitColors, male: boolean): void {
  for (let y = 6; y < 32; y++) {
    for (let x = 6; x < 34; x++) {
      if (!insideFace(x, y, male)) continue;
      // Light from the upper left: shade the right cheek edge and under the chin.
      const shaded = !insideFace(x + 2, y, male) || !insideFace(x, y + 1, male);
      art.set(x, y, shaded && x >= CENTER ? c.skinShade : c.skin);
    }
  }
  // Ears.
  for (const x of [8, 31]) {
    art.fillRect(x, 19, 1, 4, c.skin);
  }
  art.set(31, 20, c.skinShade);
}

function drawShoulders(
  art: PixelBuffer,
  a: CharacterAppearance,
  c: PortraitColors,
  male: boolean,
): void {
  const muscular = male && a.build === 'muscular';
  // Neck: thicker on a muscular build, sloping into big shoulders.
  if (muscular) {
    art.fillRect(16, 28, 8, 5, c.skinShade);
  } else {
    art.fillRect(17, 28, 6, 5, c.skinShade);
  }
  // Shoulders and chest.
  const rx = muscular ? 19 : male ? 15.5 : 13.5;
  const cy = muscular ? 42 : 43;
  art.fillEllipse(CENTER, cy, rx, muscular ? 11.5 : 10.5, (x) =>
    x < CENTER - rx * 0.45 ? c.topLight : x > CENTER + rx * 0.4 ? c.topShade : c.top,
  );
  if (muscular) {
    // The chest shows through the fabric: a soft line under each side and down the middle.
    for (const [x, y] of [
      [13, 38],
      [14, 39],
      [15, 39],
      [16, 39],
      [17, 38],
      [23, 38],
      [24, 39],
      [25, 39],
      [26, 39],
      [27, 38],
      [20, 37],
      [20, 38],
    ] as const) {
      art.set(x, y, c.topShade);
    }
  }
  switch (a.top.style) {
    case 'sweater':
      // A round collar.
      art.fillEllipse(CENTER, 33, 5, 1.6, c.topShade);
      break;
    case 'tee':
      // An open neck.
      art.fillEllipse(CENTER, 33, 3.5, 2.5, c.skinShade);
      break;
    case 'hoodie':
      // The hood, down, rings the neck; two drawstrings hang from it.
      art.fillEllipse(CENTER, 33, muscular ? 8.5 : 7, 2.6, c.topShade);
      art.fillEllipse(CENTER, 32.5, muscular ? 5 : 4, 1.2, c.skinShade);
      for (let y = 34; y <= 38; y++) {
        art.set(CENTER - 3, y, c.drawstring);
        art.set(CENTER + 2, y, c.drawstring);
      }
      break;
    case 'jacket':
      // Worn open: a V of the top underneath, framed by darker lapels.
      for (let y = 31; y < PORTRAIT_SIZE; y++) {
        const half = Math.min(4, 1 + Math.floor((y - 31) / 2));
        for (let x = CENTER - half; x < CENTER + half; x++) {
          art.set(x, y, y < 33 ? c.innerShade : c.inner);
        }
        art.set(CENTER - half - 1, y, c.topShade);
        art.set(CENTER + half, y, c.topShade);
      }
      break;
  }
}

/** Hair behind the head and shoulders (long styles only). */
function drawBackHair(art: PixelBuffer, style: HairStyle, c: PortraitColors): void {
  if (style === 'long') {
    art.fillEllipse(CENTER, 22, 13.5, 18, (x, y) =>
      y > 30 && (x < 12 || x > 27) ? c.hairShade : c.hair,
    );
    art.fillRect(7, 22, 26, 18, c.hairShade);
  } else if (style === 'bob') {
    art.fillEllipse(CENTER, 20, 13.5, 12.5, c.hairShade);
    art.fillRect(7, 20, 26, 10, c.hairShade);
  }
}

interface HairShape {
  /** The cap over the head. */
  readonly cap: { readonly cy: number; readonly rx: number; readonly ry: number };
  /** Lowest row of the fringe for each column from x = 8 to 31. */
  readonly fringe: readonly number[];
  /** Side locks framing the face: how far down they reach, and how wide they are. */
  readonly locks: { readonly bottom: number; readonly width: number };
  /** Extra tufts on top (fluffy hair). */
  readonly tufts?: readonly (readonly [number, number, number])[];
}

const HAIR_SHAPES: Readonly<Record<HairStyle, HairShape>> = {
  long: {
    cap: { cy: 17, rx: 13, ry: 13 },
    fringe: [
      17, 17, 17, 16, 16, 17, 16, 15, 16, 15, 14, 13, 15, 16, 15, 16, 16, 17, 16, 16, 17, 17, 17,
      17,
    ],
    locks: { bottom: 34, width: 3 },
  },
  bob: {
    cap: { cy: 17, rx: 13, ry: 13 },
    fringe: [
      18, 17, 16, 16, 16, 15, 16, 16, 15, 16, 16, 15, 16, 16, 15, 16, 16, 15, 16, 16, 16, 16, 17,
      18,
    ],
    locks: { bottom: 29, width: 3 },
  },
  short: {
    cap: { cy: 17, rx: 12.5, ry: 12 },
    fringe: [
      21, 19, 16, 14, 13, 14, 13, 12, 13, 14, 13, 12, 13, 14, 13, 13, 14, 13, 14, 15, 16, 17, 19,
      21,
    ],
    locks: { bottom: 21, width: 2 },
  },
  fluffy: {
    cap: { cy: 17, rx: 12.5, ry: 12 },
    fringe: [
      21, 18, 16, 15, 14, 16, 15, 13, 15, 16, 14, 13, 15, 16, 14, 15, 16, 14, 15, 15, 16, 17, 18,
      21,
    ],
    locks: { bottom: 21, width: 2 },
    tufts: [
      [8.5, 11, 3.2],
      [11.5, 6.5, 3.6],
      [16.5, 4, 3.8],
      [23, 3.8, 3.8],
      [28.5, 6.5, 3.6],
      [31.5, 11, 3.2],
    ],
  },
};

function drawHair(art: PixelBuffer, style: HairStyle, c: PortraitColors): void {
  const shape = HAIR_SHAPES[style];
  const { cy, rx, ry } = shape.cap;
  const top = cy - ry;
  const fringeAt = (x: number): number => shape.fringe[x - 8] ?? 0;

  const hairColor = (x: number, y: number): string => {
    if (x >= 8 && x <= 31 && y >= fringeAt(x) - 1) return c.hairShade; // fringe tips
    // Light from the upper left: shade along a curve toward the lower right.
    const nx = (x + 0.5 - CENTER) / rx;
    const ny = (y + 0.5 - cy) / ry;
    return nx * 0.85 + ny * 0.35 > 0.5 ? c.hairShade : c.hair;
  };

  for (const [tx, ty, tr] of shape.tufts ?? []) {
    art.fillEllipse(tx, ty, tr, tr, hairColor);
  }
  art.fillEllipse(CENTER, cy, rx, ry, (x, y) =>
    x < 8 || x > 31 || y <= fringeAt(x) ? hairColor(x, y) : null,
  );

  // Side locks framing the face.
  const { bottom, width } = shape.locks;
  for (let y = cy; y <= bottom; y++) {
    const tipInset = y > bottom - 2 ? 1 : 0; // taper the tips
    for (let i = 0; i + tipInset < width; i++) {
      art.set(8 + i, y, i === width - 1 ? c.hairShade : c.hair);
      art.set(31 - i, y, c.hairShade);
    }
  }
  // A darker line under the fringe, so the hairline reads as hair rather than a hat.
  for (let x = 9; x <= 30; x++) {
    const row = fringeAt(x);
    if (row > 0) art.set(x, row, c.hairDeep);
  }
  // Shine: a curved highlight across the crown, broken into strands.
  for (let x = 11; x <= 25; x++) {
    if ((x - 11) % 5 === 4) continue;
    const t = (x - 18) / 7;
    const y = Math.round(top + 4 + t * t * 2);
    if (art.isOpaque(x, y)) art.set(x, y, c.hairLight);
    if (x <= 18 && art.isOpaque(x, y + 1)) art.set(x, y + 1, c.hairLight);
  }
}

function drawEyes(art: PixelBuffer, eyes: Eyes, c: PortraitColors, male: boolean): void {
  const palette: Palette = { k: c.lash, i: c.iris, w: '#ffffff' };
  if (eyes === 'closed') {
    art.fillRect(EYE_X, EYE_TOP + 2, 3, 1, c.lash);
    art.fillRect(PORTRAIT_SIZE - EYE_X - 3, EYE_TOP + 2, 3, 1, c.lash);
    return;
  }
  const rows = EYE_GRIDS[eyes];
  const top = eyes === 'happy' ? EYE_TOP + 1 : eyes === 'wide' ? EYE_TOP - 1 : EYE_TOP;
  const left = parsePixelGrid(rows, palette);
  const right = parsePixelGrid(
    rows.map((row) => mirrorKeepingHighlight(row)),
    palette,
  );
  art.stamp(left, EYE_X, top);
  art.stamp(right, PORTRAIT_SIZE - EYE_X - 3, top);
  // Feminine lash flick at the outer corners.
  if (!male && eyes !== 'happy') {
    art.set(EYE_X - 1, top, c.lash);
    art.set(PORTRAIT_SIZE - EYE_X, top, c.lash);
  }
}

/** Mirrors an eye row but keeps highlight pixels where they were. */
function mirrorKeepingHighlight(row: string): string {
  const mirrored = [...row].reverse();
  return mirrored
    .map((symbol, i) => (row[i] === 'w' ? 'w' : symbol === 'w' ? 'i' : symbol))
    .join('');
}

function drawBrows(art: PixelBuffer, brows: Brows, c: PortraitColors, style: HairStyle): void {
  // Brows sit just under the fringe; with very low bangs they are hidden by the hair.
  const color = c.hairDeep;
  const base = 18;
  const leftRows: Readonly<Record<Brows, readonly (readonly [number, number])[]>> = {
    neutral: [
      [13, base],
      [14, base],
      [15, base],
    ],
    relaxed: [
      [13, base],
      [14, base - 1],
      [15, base],
    ],
    raised: [
      [13, base - 1],
      [14, base - 2],
      [15, base - 1],
    ],
    worried: [
      [13, base],
      [14, base - 1],
      [15, base - 2],
    ],
    thinking: [
      [13, base],
      [14, base],
      [15, base],
    ],
  };
  const right = brows === 'thinking' ? leftRows.raised : leftRows[brows];
  for (const [x, y] of leftRows[brows]) art.set(x, y, color);
  for (const [x, y] of right) art.set(PORTRAIT_SIZE - 1 - x, y, color);
  void style;
}

function drawBlush(art: PixelBuffer, level: 0 | 1 | 2, c: PortraitColors): void {
  if (level === 0) return;
  const width = level === 2 ? 3 : 2;
  art.fillRect(11, 24, width, 1, c.blush);
  art.fillRect(PORTRAIT_SIZE - 11 - width, 24, width, 1, c.blush);
  if (level === 2) {
    art.fillRect(12, 25, 2, 1, c.blush);
    art.fillRect(PORTRAIT_SIZE - 14, 25, 2, 1, c.blush);
  }
}

function drawMouth(art: PixelBuffer, mouth: Mouth, talking: boolean, c: PortraitColors): void {
  const rows = talking ? MOUTHS[mouth].open : MOUTHS[mouth].closed;
  art.stamp(parsePixelGrid(rows, { k: c.mouth, r: c.mouthInside }), CENTER - 2, MOUTH_TOP);
}
