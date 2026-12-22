import { PixelBuffer } from './pixelBuffer';
import { FONT_HEIGHT, drawTextCentered } from './pixelFont';

/**
 * The rest of the resort (chapter 8), painted in code: the lands around the castle (a
 * white space dome, red desert spires with a mine train, a haunted mansion, a pink house
 * with iron balconies, a jungle temple and its river boats) and the second park (its
 * gate, a theatre with a tower, a granite peak shaped like a bear, a pier with a
 * coaster and a Ferris wheel, red rocks with fins, a tall drop tower). Original pixel
 * art, impressions of the real places: no logos, no characters, nothing copied. Light
 * comes from the upper left, as everywhere.
 */

const OUTLINE = '#2a1c26';
const WHITE = { light: '#ffffff', base: '#e9eef5', dark: '#c7cfdb', deep: '#a3adbd' };
const STUCCO = { light: '#fffaf2', base: '#f3ece0', dark: '#d8cdbb', deep: '#b9ad99' };
const GOLD = { light: '#ffe78f', base: '#f4c542', dark: '#c99a22' };
const STEEL = { light: '#e4e9ef', base: '#b9c1cb', dark: '#848d99' };
const WOOD = { light: '#c99a6b', base: '#9e7149', dark: '#72502f' };
const GRANITE = { light: '#cfd0d4', base: '#a6a8ae', dark: '#7f8189', deep: '#62646c' };
const ROCK = { light: '#eb9a68', base: '#d4704a', dark: '#b4553a', deep: '#8f3f2d' };
const GREEN = { light: '#5f9e79', base: '#2f6b4f', dark: '#1f4a37' };
const PINE = { light: '#3f7a3c', base: '#2f5f30' };
const WINDOW = { dark: '#3d2c47', lit: '#ffd98a' };
const NAVY = '#2d4a7a';

/** How wide each lettered prop's lines may be (pixels). Tests keep the art in step. */
export const PIRATES_SIGN_WIDTH = 52;
export const PARK_GATE_SIGN_WIDTH = 72;
export const THEATRE_SIGN_WIDTH = 72;

/** Lines of lettering centered on a panel, top to bottom. */
function letterLines(
  art: PixelBuffer,
  lines: readonly string[],
  centerX: number,
  top: number,
  height: number,
  color: string,
): void {
  const total = lines.length * FONT_HEIGHT + (lines.length - 1) * 2;
  const start = top + Math.round((height - total) / 2);
  lines.forEach((line, i) =>
    drawTextCentered(art, line, centerX, start + i * (FONT_HEIGHT + 2), color),
  );
}

/** A straight line, `thick` pixels square at each step. */
function line(
  art: PixelBuffer,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  color: string,
  thick = 1,
): void {
  const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
  for (let i = 0; i <= steps; i++) {
    const x = Math.round(x0 + ((x1 - x0) * i) / steps);
    const y = Math.round(y0 + ((y1 - y0) * i) / steps);
    art.fillRect(x, y, thick, thick, color);
  }
}

/** Shade by where a pixel is across something lit from the left (t from 0 to 1). */
function shade(t: number, tone: { light: string; base: string; dark: string; deep?: string }) {
  if (t < 0.22) return tone.light;
  if (t > 0.82) return tone.deep ?? tone.dark;
  if (t > 0.6) return tone.dark;
  return tone.base;
}

/** A little pine, `h` tall, standing on `ground`. */
function pine(art: PixelBuffer, x: number, ground: number, h: number): void {
  for (let y = 0; y < h; y++) {
    const w = Math.round((y / h) * Math.max(3, h / 4));
    art.fillRect(x - w, ground - h + y, w * 2 + 1, 1, y % 4 === 0 ? PINE.light : PINE.base);
  }
  art.fillRect(x, ground - 2, 1, 3, WOOD.dark);
}

/** A low desert shrub. */
function shrub(art: PixelBuffer, x: number, ground: number): void {
  art.fillEllipse(x, ground - 2, 3, 2, '#7d8f5a');
  art.set(x - 1, ground - 3, '#a3b37a');
}

// ── Disneyland's other lands ─────────────────────────────────────────────────

/** A white cone of a dome with ribs to its top and three spires: a roller coaster inside. 9 tiles. */
export function paintSpaceMountain(): PixelBuffer {
  const width = 144;
  const height = 104;
  const art = new PixelBuffer(width, height);
  const cx = 72;
  const ground = height - 1;
  const top = 22;
  const base = ground - 9;
  const ribs = 12;
  const half = (y: number): number => 9 + Math.pow((y - top) / (base - top), 1.7) * 62;
  for (let y = top; y <= base; y++) {
    const w = Math.round(half(y));
    for (let x = cx - w; x <= cx + w; x++) {
      const u = (x - (cx - w)) / (2 * w);
      const k = u * (ribs - 1);
      const rib = Math.abs(k - Math.round(k)) < ((ribs - 1) / (2 * w)) * 0.7;
      const tone = shade(u, WHITE);
      art.set(x, y, rib ? (u < 0.5 ? WHITE.dark : WHITE.deep) : tone);
    }
  }
  // A blue band near its foot, and the plinth.
  for (let x = cx - 70; x <= cx + 70; x++) {
    if (art.isOpaque(x, base - 5)) art.set(x, base - 5, '#5b86c9');
  }
  art.fillRect(cx - 71, base + 1, 143, ground - base, STEEL.base);
  art.fillRect(cx - 71, base + 1, 143, 2, STEEL.light);
  art.fillRect(cx - 71, ground - 1, 143, 2, STEEL.dark);
  // The entrance: a dark arch with a glow.
  art.fillEllipse(cx, base - 4, 12, 9, NAVY);
  art.fillRect(cx - 12, base - 4, 25, 10, NAVY);
  art.fillRect(cx - 9, base - 2, 19, 8, '#5f7fb8');
  // The ring on top, and its three spires.
  art.fillRect(cx - 10, top - 2, 21, 3, WHITE.dark);
  art.fillRect(cx - 10, top - 2, 8, 1, WHITE.light);
  for (const [dx, h] of [
    [-6, 12],
    [0, 20],
    [6, 12],
  ] as const) {
    art.fillRect(cx + dx, top - 2 - h, 1, h, WHITE.light);
    art.fillRect(cx + dx + 1, top - 2 - h + 2, 1, h - 2, WHITE.deep);
  }
  art.outline(OUTLINE);
  return art;
}

/** Red desert spires in bands, with a mine train on a wooden trestle. 9 tiles. */
export function paintThunderMountain(): PixelBuffer {
  const width = 144;
  const height = 124;
  const art = new PixelBuffer(width, height);
  const ground = height - 1;
  const spires = [
    { cx: 26, top: 46, hw: 13 },
    { cx: 52, top: 14, hw: 12 },
    { cx: 74, top: 28, hw: 15 },
    { cx: 100, top: 6, hw: 11 },
    { cx: 122, top: 40, hw: 14 },
  ];
  for (let x = 0; x < width; x++) {
    let top = 74 + Math.round(Math.abs(x - 72) * 0.35);
    let owner = -1;
    spires.forEach((sp, n) => {
      const dx = Math.abs(x - sp.cx);
      if (dx > sp.hw + 8) return;
      // Hoodoos: a rounded cap, then sides flaring out toward the foot, ragged.
      const ragged = ((x * 7 + n * 5) % 5) - 2;
      const t = sp.top + Math.round(Math.pow(dx / sp.hw, 2.2) * 34) + (dx > 3 ? ragged : 0);
      if (t < top) {
        top = t;
        owner = n;
      }
    });
    const sp = spires[owner];
    for (let y = top; y <= ground; y++) {
      const band = Math.floor((y + Math.sin(x / 7) * 2) / 5) % 3;
      let color = band === 0 ? ROCK.light : band === 1 ? ROCK.base : ROCK.dark;
      if (sp) {
        const u = (x - (sp.cx - sp.hw)) / (sp.hw * 2);
        if (u > 0.7) color = band === 0 ? ROCK.dark : ROCK.deep;
        else if (u < 0.25 && band !== 2) color = '#f2b083';
      }
      if (y - top < 1) color = sp && x > sp.cx + 2 ? ROCK.dark : '#f6c39a';
      if ((x * 7 + y * 11) % 29 === 0) color = ROCK.deep;
      art.set(x, y, color);
    }
  }
  // The trestle and its track, dipping across the front.
  const trackY = (x: number): number => Math.round(86 + Math.sin(x / 22) * 6);
  for (let x = 4; x < width - 4; x += 8) {
    const y = trackY(x);
    art.fillRect(x, y + 2, 1, ground - y - 2, WOOD.dark);
    line(art, x, y + 4, x + 8, ground - 4, WOOD.base);
  }
  for (let x = 2; x < width - 2; x++) {
    const y = trackY(x);
    art.set(x, y, '#5a4636');
    art.set(x, y + 1, WOOD.base);
  }
  // The mine train: an engine with a chimney, and two ore cars.
  const train = [
    { x: 34, color: '#2c2c34', engine: true },
    { x: 48, color: WOOD.base, engine: false },
    { x: 60, color: WOOD.base, engine: false },
  ];
  for (const car of train) {
    const y = trackY(car.x + 5);
    art.fillRect(car.x, y - 7, 11, 6, car.color);
    art.fillRect(car.x, y - 7, 11, 1, car.engine ? '#4b4b57' : WOOD.light);
    art.fillRect(car.x, y - 3, 11, 1, GOLD.base);
    art.set(car.x + 2, y - 1, '#1d1d22');
    art.set(car.x + 8, y - 1, '#1d1d22');
    if (car.engine) {
      art.fillRect(car.x + 7, y - 11, 2, 4, '#1d1d22');
      art.fillRect(car.x + 6, y - 12, 4, 1, '#c33d3d');
    } else {
      art.fillRect(car.x + 1, y - 9, 9, 2, '#6d5a4a');
    }
  }
  for (const x of [6, 30, 64, 96, 116, 138]) shrub(art, x, ground);
  art.outline(OUTLINE);
  return art;
}

/** A white mansion with columns, a balcony and a cupola. 7 tiles. */
export function paintHauntedMansion(): PixelBuffer {
  const width = 112;
  const height = 100;
  const art = new PixelBuffer(width, height);
  const ground = height - 1;
  const left = 10;
  const right = 101;
  // The roof and the cupola with its weathervane.
  for (let y = 20; y < 36; y++) {
    const inset = Math.round((36 - y) * 1.2);
    art.fillRect(
      left + inset,
      y,
      right - left - inset * 2 + 1,
      1,
      y % 3 === 0 ? '#7c8a7e' : '#64736a',
    );
  }
  art.fillRect(48, 8, 16, 13, STUCCO.base);
  art.fillRect(48, 8, 3, 13, STUCCO.light);
  art.fillRect(61, 8, 3, 13, STUCCO.deep);
  art.fillRect(53, 11, 6, 7, WINDOW.dark);
  for (let y = 2; y < 9; y++) {
    const w = Math.round((y - 2) * 1.3);
    art.fillRect(56 - w, y, w * 2 + 1, 1, '#64736a');
  }
  art.fillRect(56, 0, 1, 3, '#3b3b44');
  art.fillRect(54, 1, 5, 1, '#3b3b44');
  // The walls.
  for (let x = left; x <= right; x++) {
    const t = (x - left) / (right - left);
    art.fillRect(x, 36, 1, ground - 36 - 3, shade(t, STUCCO));
  }
  art.fillRect(left - 2, 35, right - left + 5, 2, STUCCO.light);
  // Upstairs windows with dark green shutters.
  for (const x of [18, 34, 70, 86]) {
    art.fillRect(x, 40, 8, 12, WINDOW.dark);
    art.fillRect(x - 3, 40, 2, 12, GREEN.dark);
    art.fillRect(x + 9, 40, 2, 12, GREEN.dark);
    art.fillRect(x - 1, 39, 10, 1, STUCCO.dark);
  }
  art.fillRect(50, 40, 12, 12, WINDOW.dark);
  art.fillRect(55, 40, 1, 12, STUCCO.dark);
  // The balcony's iron railing, then the porch and its columns.
  art.fillRect(left, 55, right - left + 1, 2, STUCCO.dark);
  for (let x = left; x <= right; x += 3) art.fillRect(x, 57, 1, 4, '#3b3b44');
  art.fillRect(left, 57, right - left + 1, 1, '#3b3b44');
  art.fillRect(left, 64, right - left + 1, ground - 64 - 3, '#cfc6b6');
  for (const x of [22, 50, 64, 92, 36, 78]) art.fillRect(x - 1, 66, 7, 16, WINDOW.dark);
  for (let i = 0; i < 6; i++) {
    const x = left + 4 + Math.round((i * (right - left - 10)) / 5);
    art.fillRect(x, 60, 4, ground - 60 - 3, STUCCO.light);
    art.fillRect(x + 3, 60, 1, ground - 60 - 3, STUCCO.deep);
    art.fillRect(x - 1, 59, 6, 2, STUCCO.base);
  }
  // The front door, and steps.
  art.fillRect(51, 68, 10, ground - 68 - 3, '#4a3328');
  art.fillRect(55, 68, 1, ground - 68 - 3, '#2e1f18');
  for (let i = 0; i < 3; i++)
    art.fillRect(44 - i * 2, ground - 3 + i, 24 + i * 4, 1, GRANITE.light);
  art.outline(OUTLINE);
  return art;
}

/** A pink house of two stories with iron lace balconies, green shutters and a sign. 6 tiles. */
export function paintPiratesHouse(lines: readonly string[]): PixelBuffer {
  const width = 96;
  const height = 84;
  const art = new PixelBuffer(width, height);
  const ground = height - 1;
  const PEACH = { light: '#ffe0cc', base: '#f2c3a6', dark: '#d9a186', deep: '#bd8268' };
  for (let x = 2; x < width - 2; x++) {
    art.fillRect(x, 12, 1, ground - 12, shade((x - 2) / (width - 4), PEACH));
  }
  // The cornice and a red tile roof edge.
  art.fillRect(0, 8, width, 4, '#b5523e');
  art.fillRect(0, 8, width, 1, '#d77a5f');
  art.fillRect(1, 12, width - 2, 2, STUCCO.light);
  // Upstairs: tall windows with green shutters.
  for (const x of [10, 30, 58, 78]) {
    art.fillRect(x, 18, 8, 16, WINDOW.dark);
    art.fillRect(x, 18, 8, 3, '#5b4a6a');
    art.fillRect(x - 3, 18, 2, 16, GREEN.base);
    art.fillRect(x + 9, 18, 2, 16, GREEN.base);
  }
  // The iron lace balcony across the front.
  art.fillRect(1, 36, width - 2, 2, '#2b2b33');
  for (let x = 2; x < width - 2; x += 2) art.set(x, 39 + (x % 4 === 0 ? 0 : 1), '#2b2b33');
  art.fillRect(1, 41, width - 2, 1, '#2b2b33');
  for (let x = 4; x < width - 2; x += 15) art.fillRect(x, 36, 1, ground - 36, '#2b2b33');
  // The sign over the arches.
  art.fillRect(width / 2 - 30, 44, 60, 11, '#1f3b33');
  art.fillRect(width / 2 - 29, 45, 58, 9, GOLD.light);
  letterLines(art, lines, width / 2, 45, 9, '#1f3b33');
  // Arches below.
  for (const x of [8, 26, 62, 80]) {
    art.fillEllipse(x + 4, 62, 5, 5, WINDOW.dark);
    art.fillRect(x - 1, 62, 11, ground - 62, WINDOW.dark);
  }
  art.fillEllipse(width / 2, 64, 8, 6, '#40302a');
  art.fillRect(width / 2 - 8, 64, 17, ground - 64, '#40302a');
  art.fillRect(width / 2 - 6, 66, 13, ground - 66, '#5a4236');
  art.fillRect(0, ground - 1, width, 2, GRANITE.base);
  art.outline(OUTLINE);
  return art;
}

/** A stepped stone temple in the jungle, its doorway between torches. 6 tiles. */
export function paintJungleTemple(): PixelBuffer {
  const width = 96;
  const height = 92;
  const art = new PixelBuffer(width, height);
  const ground = height - 1;
  const STONE = { light: '#c4bb9e', base: '#a89f84', dark: '#8c8369', deep: '#6f6752' };
  const tiers = [
    { half: 46, top: 58 },
    { half: 36, top: 34 },
    { half: 24, top: 12 },
  ];
  for (const tier of tiers) {
    for (let x = 48 - tier.half; x < 48 + tier.half; x++) {
      const t = (x - (48 - tier.half)) / (tier.half * 2);
      for (let y = tier.top; y <= ground; y++) {
        const course = (y - tier.top) % 6 === 5;
        const joint = (x + Math.floor((y - tier.top) / 6) * 5) % 10 === 0;
        art.set(x, y, course || joint ? STONE.deep : shade(t, STONE));
      }
    }
    art.fillRect(48 - tier.half, tier.top, tier.half * 2, 1, STONE.light);
  }
  // The doorway, with a carved lintel and two pillars.
  art.fillRect(36, 42, 24, 4, STONE.deep);
  for (let x = 37; x < 59; x += 3) art.set(x, 43, STONE.light);
  art.fillRect(36, 46, 5, ground - 46, STONE.light);
  art.fillRect(55, 46, 5, ground - 46, STONE.dark);
  art.fillRect(41, 46, 14, ground - 46, '#1f1a16');
  art.fillRect(41, 46, 14, 2, '#3a2f27');
  // Moss and hanging vines.
  for (let i = 0; i < 70; i++) {
    const x = (i * 37) % width;
    const y = 14 + ((i * 53) % (ground - 14));
    if (art.isOpaque(x, y) && art.get(x, y) !== '#1f1a16')
      art.set(x, y, i % 3 ? '#6f8f4e' : '#4f7a3a');
  }
  for (const x of [14, 22, 70, 80, 33, 63]) {
    const len = 8 + (x % 7);
    const top = x < 30 || x > 66 ? 58 : 34;
    art.fillRect(x, top, 1, len, GREEN.light);
    art.set(x, top + len, '#7fbf6a');
  }
  // Torches either side of the door.
  for (const x of [28, 66]) {
    art.fillRect(x, 54, 2, 12, WOOD.dark);
    art.fillRect(x - 1, 50, 4, 4, '#ff9a3c');
    art.fillRect(x, 48, 2, 2, '#ffe07a');
  }
  art.outline(OUTLINE);
  return art;
}

/** A jungle river launch under a striped canvas canopy, on the water. 3 tiles. */
export function paintJungleBoat(): PixelBuffer {
  const width = 44;
  const height = 26;
  const art = new PixelBuffer(width, height);
  const ground = height - 1;
  // The hull, its waterline, and the ripples.
  art.fillRect(3, 16, 38, 7, '#e9e2cf');
  art.fillRect(3, 16, 38, 2, '#8a5a35');
  art.fillRect(4, 22, 36, 2, '#2f6f63');
  art.fillRect(1, 17, 2, 4, '#e9e2cf');
  art.fillRect(41, 17, 2, 4, '#e9e2cf');
  art.fillRect(0, ground, width, 1, '#9fd3d8');
  // Posts and the striped canopy with its fringe.
  for (const x of [6, 21, 37]) art.fillRect(x, 6, 1, 10, WOOD.dark);
  for (let x = 3; x < 41; x++) {
    const stripe = Math.floor((x - 3) / 4) % 2 === 0;
    art.fillRect(x, 3, 1, 4, stripe ? '#3f8a5a' : '#f2eedd');
    if (x % 2 === 0) art.set(x, 7, stripe ? '#3f8a5a' : '#f2eedd');
  }
  // A few riders.
  for (const [x, c] of [
    [11, '#e2464c'],
    [16, '#5288d8'],
    [27, '#f4c542'],
    [32, '#9a5ad0'],
  ] as const) {
    art.fillRect(x, 11, 3, 5, c);
    art.fillRect(x, 9, 3, 2, '#f1c9a5');
  }
  art.outline(OUTLINE);
  return art;
}

/** A round river raft, on the water. 2 tiles. */
export function paintRiverRaft(): PixelBuffer {
  const width = 28;
  const height = 16;
  const art = new PixelBuffer(width, height);
  art.fillEllipse(14, 8, 13, 7, '#f0b43c');
  art.fillEllipse(14, 7, 10, 4, '#c98a22');
  for (const [x, y, c] of [
    [9, 6, '#e2464c'],
    [14, 4, '#5288d8'],
    [19, 6, '#3f8a5a'],
    [14, 8, '#9a5ad0'],
  ] as const) {
    art.fillRect(x - 1, y - 1, 3, 3, c);
    art.set(x, y - 2, '#f1c9a5');
  }
  art.fillRect(1, 15, 26, 1, '#9fd3d8');
  art.outline(OUTLINE);
  return art;
}

// ── The second park ──────────────────────────────────────────────────────────

/** The park's gate: two streamlined pylons and a lettered band, walked under. 7 tiles. */
export function paintParkGate(lines: readonly string[]): PixelBuffer {
  const width = 112;
  const height = 84;
  const art = new PixelBuffer(width, height);
  const ground = height - 1;
  for (const left of [2, 94]) {
    for (let x = left; x < left + 16; x++) {
      art.fillRect(x, 10, 1, ground - 10, shade((x - left) / 15, STUCCO));
    }
    for (let y = 18; y < ground - 6; y += 9) art.fillRect(left + 2, y, 12, 1, '#5b86c9');
    // Fins on top.
    for (const dx of [2, 7, 12]) {
      art.fillRect(left + dx, 2, 2, 8, STUCCO.light);
      art.fillRect(left + dx + 1, 4, 1, 6, STUCCO.dark);
    }
    art.fillRect(left, ground - 4, 16, 5, GRANITE.base);
  }
  // The band across, in cream and gold with blue lettering.
  art.fillRect(14, 16, 84, 26, GOLD.dark);
  art.fillRect(15, 17, 82, 24, STUCCO.light);
  art.fillRect(15, 17, 82, 2, GOLD.light);
  art.fillRect(15, 39, 82, 2, '#5b86c9');
  letterLines(art, lines, width / 2, 19, 20, NAVY);
  art.outline(OUTLINE);
  return art;
}

/** A white theatre with a tall tower, its name on the marquee. 8 tiles. */
export function paintCarthayTheatre(lines: readonly string[]): PixelBuffer {
  const width = 128;
  const height = 140;
  const art = new PixelBuffer(width, height);
  const ground = height - 1;
  const cx = 64;
  // The tower: eight-sided, white with blue tiles near its top, a dome and a spire.
  for (let x = cx - 14; x <= cx + 14; x++) {
    const t = (x - (cx - 14)) / 28;
    const facet = Math.floor(t * 4);
    const color = [STUCCO.light, STUCCO.base, STUCCO.dark, STUCCO.deep][facet] ?? STUCCO.deep;
    art.fillRect(x, 26, 1, 56, color);
  }
  for (let y = 30; y < 38; y += 2) {
    for (let x = cx - 13; x <= cx + 13; x += 2) art.set(x + ((y / 2) % 2), y, '#3f7fc4');
  }
  for (const y of [44, 58]) {
    art.fillRect(cx - 7, y, 3, 9, WINDOW.dark);
    art.fillRect(cx - 1, y, 3, 9, WINDOW.dark);
    art.fillRect(cx + 5, y, 3, 9, WINDOW.dark);
  }
  art.fillRect(cx - 16, 24, 33, 3, STUCCO.light);
  for (let y = 10; y < 25; y++) {
    const w = Math.round(Math.sqrt(Math.max(0, 1 - ((y - 25) / 15) ** 2)) * 12);
    art.fillRect(cx - w, y, w * 2 + 1, 1, y < 16 ? '#5a9ad8' : '#3f7fc4');
  }
  art.fillRect(cx, 0, 1, 11, GOLD.base);
  art.fillRect(cx - 1, 4, 3, 2, GOLD.light);
  // The long building, its red tile roof, arcade and marquee.
  for (let x = 4; x < width - 4; x++) {
    art.fillRect(x, 82, 1, ground - 82, shade((x - 4) / (width - 8), STUCCO));
  }
  art.fillRect(2, 78, width - 4, 5, '#b5523e');
  art.fillRect(2, 78, width - 4, 1, '#d77a5f');
  art.fillRect(cx - 40, 88, 80, 13, GOLD.dark);
  art.fillRect(cx - 39, 89, 78, 11, '#fff6dd');
  letterLines(art, lines, cx, 90, 9, '#a92e36');
  for (let x = cx - 39; x < cx + 40; x += 4) {
    art.set(x, 88, GOLD.light);
    art.set(x, 100, GOLD.light);
  }
  for (const x of [cx - 30, cx - 8, cx + 14]) {
    art.fillEllipse(x + 8, 112, 8, 6, '#40302a');
    art.fillRect(x, 112, 17, ground - 112 - 2, '#40302a');
    art.fillRect(x + 2, 114, 13, ground - 114 - 2, '#6b4a3a');
  }
  for (const x of [12, 26, 96, 110]) {
    art.fillRect(x, 106, 7, 12, WINDOW.dark);
    art.fillRect(x - 1, 105, 9, 1, STUCCO.dark);
  }
  art.fillRect(2, ground - 2, width - 4, 3, GRANITE.base);
  art.outline(OUTLINE);
  return art;
}

/** A granite peak whose summit is a bear's head, with pines and a rushing stream. 10 tiles. */
export function paintGrizzlyPeak(): PixelBuffer {
  const width = 160;
  const height = 150;
  const art = new PixelBuffer(width, height);
  const ground = height - 1;
  const top = (x: number): number => {
    if (x < 44) return 120 - x * 1.25;
    if (x < 56) return 65 - (x - 44) * 1.1;
    if (x < 80) return 41 - (x - 56) * 0.3; // the snout, rising to the brow
    if (x < 90) return 34 - (x - 80) * 1.6; // the brow
    if (x < 112) return 15 + ((x - 101) / 11) ** 2 * 7; // the crown of the head
    if (x < 116) return 22 - (x - 112) * 2; // up to the ear
    if (x < 124) return 10 + ((x - 119) / 4) ** 2 * 4; // a round ear
    if (x < 138) return 20 + (x - 124) * 1.6;
    return 42 + (x - 138) * 2.6;
  };
  for (let x = 0; x < width; x++) {
    const t0 = Math.round(top(x));
    for (let y = t0; y <= ground; y++) {
      const lit = x < 100 - (y - t0) * 0.1;
      const crag = (x * 7 + y * 13) % 23 === 0 || (x * 5 + y * 3) % 31 === 0;
      let color = lit ? (crag ? GRANITE.base : GRANITE.light) : crag ? GRANITE.deep : GRANITE.dark;
      if (y - t0 < 2) color = lit ? '#e6e7ea' : GRANITE.base;
      // The shadow under the jaw, and inside the ear.
      if (x >= 54 && x < 82 && y > 46 + (x - 54) * 0.25 && y < 56 + (x - 54) * 0.2)
        color = GRANITE.deep;
      if (x >= 117 && x < 122 && y >= 13 && y < 17) color = GRANITE.deep;
      art.set(x, y, color);
    }
  }
  // The nose at the snout's tip, the line of the mouth, and an eye.
  art.fillRect(55, 40, 4, 3, '#3a3c44');
  line(art, 57, 46, 80, 51, '#4d4f57');
  art.fillRect(91, 24, 3, 3, '#3a3c44');
  art.set(91, 24, '#e6e7ea');
  // The stream rushing down its face, white over blue.
  for (let y = 48; y <= ground; y++) {
    const x = 70 + Math.round(Math.sin(y / 7) * 3);
    art.fillRect(x, y, 4, 1, '#bfe3f2');
    art.set(x + 1 + (y % 3), y, '#ffffff');
  }
  for (let x = 4; x < width; x += 10) pine(art, x, ground, 16 + ((x * 7) % 11));
  art.outline(OUTLINE);
  return art;
}

/** A pier coaster: white lattice, a lift hill, a loop, and a train climbing. 12 tiles. */
export function paintPierCoaster(): PixelBuffer {
  const width = 192;
  const height = 124;
  const art = new PixelBuffer(width, height);
  const ground = height - 1;
  const RAIL = '#e2464c';
  // The track's main run, as points from left to right (the loop is drawn after).
  const points: [number, number][] = [
    [2, 104],
    [18, 100],
    [46, 12],
    [56, 14],
    [76, 100],
    [92, 96],
    [150, 96],
    [164, 70],
    [176, 72],
    [190, 98],
  ];
  const trackAt = (x: number): number => {
    for (let i = 0; i + 1 < points.length; i++) {
      const [ax, ay] = points[i]!;
      const [bx, by] = points[i + 1]!;
      if (x >= ax && x <= bx) return Math.round(ay + ((by - ay) * (x - ax)) / Math.max(1, bx - ax));
    }
    return ground;
  };
  // Lattice supports under the track, braced.
  for (let x = 6; x < width - 4; x += 12) {
    const y = trackAt(x);
    art.fillRect(x, y + 2, 2, ground - y - 2, '#f2f2f2');
    art.fillRect(x + 1, y + 2, 1, ground - y - 2, STEEL.dark);
    if (ground - y > 20) line(art, x, y + 6, x + 12, Math.min(ground - 2, y + 26), STEEL.base);
  }
  // The loop: a ring on its own legs.
  const loop = { x: 120, y: 62, r: 30 };
  for (let a = 0; a < Math.PI * 2; a += 0.01) {
    const x = Math.round(loop.x + Math.cos(a) * loop.r);
    const y = Math.round(loop.y + Math.sin(a) * loop.r);
    art.fillRect(x, y, 2, 2, RAIL);
  }
  for (const dx of [-24, 24])
    line(art, loop.x + dx, loop.y + 18, loop.x + dx * 1.3, ground, '#f2f2f2', 2);
  // The track itself.
  for (let i = 0; i + 1 < points.length; i++) {
    const [ax, ay] = points[i]!;
    const [bx, by] = points[i + 1]!;
    line(art, ax, ay, bx, by, RAIL, 2);
    line(art, ax, ay + 2, bx, by + 2, '#f2f2f2');
  }
  // A train of three cars, near the top of the lift hill.
  for (let i = 0; i < 3; i++) {
    const x = 34 + i * 3;
    const y = trackAt(x) - 5;
    art.fillRect(x - 2, y, 5, 4, i % 2 ? '#5288d8' : '#f4c542');
    art.set(x, y - 1, '#f1c9a5');
  }
  // The station and fence along the pier.
  art.fillRect(0, ground - 5, width, 6, '#cfd5dc');
  art.fillRect(0, ground - 5, width, 1, '#e9eef5');
  for (let x = 2; x < width; x += 6) art.fillRect(x, ground - 9, 1, 4, STEEL.dark);
  art.fillRect(0, ground - 9, width, 1, STEEL.dark);
  art.outline(OUTLINE);
  return art;
}

/** The Ferris wheel: rim with bulbs, spokes, and its boarding platform. 7 tiles. */
export const FERRIS_WHEEL = { width: 112, height: 136, cx: 56, cy: 60, r: 48 } as const;

export function paintFerrisWheel(): PixelBuffer {
  const { width, height, cx, cy, r } = FERRIS_WHEEL;
  const art = new PixelBuffer(width, height);
  const ground = height - 1;
  // Spokes, then the double rim with bulbs between.
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    line(
      art,
      cx,
      cy,
      Math.round(cx + Math.cos(a) * r),
      Math.round(cy + Math.sin(a) * r),
      '#f2eedd',
    );
  }
  for (let a = 0; a < Math.PI * 2; a += 0.008) {
    for (const [rr, color] of [
      [r, '#e2464c'],
      [r - 4, '#f2eedd'],
    ] as const) {
      art.set(Math.round(cx + Math.cos(a) * rr), Math.round(cy + Math.sin(a) * rr), color);
    }
  }
  for (let i = 0; i < 32; i++) {
    const a = (i / 32) * Math.PI * 2;
    art.set(
      Math.round(cx + Math.cos(a) * (r - 2)),
      Math.round(cy + Math.sin(a) * (r - 2)),
      GOLD.light,
    );
  }
  // The boarding platform.
  art.fillRect(cx - 26, ground - 12, 53, 13, '#cfd5dc');
  art.fillRect(cx - 26, ground - 12, 53, 2, '#e9eef5');
  art.fillRect(cx - 28, ground - 15, 57, 3, '#e2464c');
  for (let x = cx - 24; x < cx + 26; x += 8) art.fillRect(x, ground - 9, 4, 6, WINDOW.dark);
  art.outline(OUTLINE);
  return art;
}

/** Over the gondolas: the wheel's legs and its hub. */
export function paintFerrisWheelTop(): PixelBuffer {
  const { width, height, cx, cy } = FERRIS_WHEEL;
  const art = new PixelBuffer(width, height);
  const ground = height - 1;
  for (const dx of [-30, 30]) {
    line(art, cx, cy, cx + dx, ground - 14, STEEL.base, 3);
    line(art, cx, cy, cx + dx, ground - 14, STEEL.light);
  }
  art.fillEllipse(cx, cy, 5, 5, GOLD.dark);
  art.fillEllipse(cx, cy, 3, 3, GOLD.light);
  art.outline(OUTLINE);
  return art;
}

/** Red rocks with peaks like the tail fins of old cars, over the desert. 12 tiles. */
export function paintRedRocks(): PixelBuffer {
  const width = 192;
  const height = 116;
  const art = new PixelBuffer(width, height);
  const ground = height - 1;
  const fins = [
    { x0: 4, tip: 34, back: 46, h: 66 },
    { x0: 44, tip: 84, back: 98, h: 104 },
    { x0: 96, tip: 132, back: 146, h: 88 },
    { x0: 144, tip: 172, back: 186, h: 62 },
  ];
  for (let x = 0; x < width; x++) {
    let top = ground - 28 - Math.round(Math.sin(x / 13) * 3);
    let owner: (typeof fins)[number] | undefined;
    for (const fin of fins) {
      // A long slant up to a rounded top, then a steep drop: like a car's tail fin.
      let h = 0;
      if (x >= fin.x0 && x <= fin.tip) {
        h = fin.h * Math.pow(Math.sin(((x - fin.x0) / (fin.tip - fin.x0)) * (Math.PI / 2)), 1.5);
      } else if (x > fin.tip && x <= fin.back) {
        h = fin.h * Math.pow(Math.cos(((x - fin.tip) / (fin.back - fin.tip)) * (Math.PI / 2)), 0.7);
      }
      const t = Math.round(ground - Math.max(h, 0));
      if (h > 0 && t < top) {
        top = t;
        owner = fin;
      }
    }
    for (let y = top; y <= ground; y++) {
      const band = Math.floor((y + Math.sin(x / 9) * 3) / 6) % 3;
      let color = band === 0 ? ROCK.light : band === 1 ? ROCK.base : ROCK.dark;
      if (owner && x > owner.tip) color = band === 0 ? ROCK.dark : ROCK.deep;
      if (y - top < 2) color = owner && x > owner.tip ? ROCK.dark : '#f4b285';
      if ((x * 11 + y * 7) % 37 === 0) color = ROCK.deep;
      art.set(x, y, color);
    }
  }
  for (let x = 5; x < width; x += 17) shrub(art, x, ground);
  art.outline(OUTLINE);
  return art;
}

/** A tall industrial tower: panels, pipes, a gantry on top and a few lit windows. 5 tiles. */
export function paintDropTower(): PixelBuffer {
  const width = 80;
  const height = 180;
  const art = new PixelBuffer(width, height);
  const ground = height - 1;
  const METAL = { light: '#6c7d92', base: '#4b5a6d', dark: '#36414f', deep: '#262e39' };
  for (let x = 12; x < 68; x++) {
    art.fillRect(x, 22, 1, ground - 22, shade((x - 12) / 55, METAL));
  }
  // Panels, and orange bands.
  for (let y = 30; y < ground - 10; y += 14) art.fillRect(12, y, 56, 1, METAL.deep);
  for (let x = 26; x < 60; x += 14) art.fillRect(x, 22, 1, ground - 32, METAL.deep);
  for (const y of [40, 96]) {
    art.fillRect(12, y, 56, 3, '#e07a2f');
    art.fillRect(12, y, 56, 1, '#f5a25a');
  }
  // Pipes up its sides.
  for (const x of [8, 70]) {
    art.fillRect(x, 30, 3, ground - 36, STEEL.base);
    art.fillRect(x, 30, 1, ground - 36, STEEL.light);
    for (let y = 40; y < ground - 6; y += 22) art.fillRect(x - 1, y, 5, 2, STEEL.dark);
  }
  // A few lit windows high up.
  for (const [x, y] of [
    [20, 52],
    [48, 60],
    [34, 76],
    [54, 112],
    [22, 128],
  ] as const) {
    art.fillRect(x, y, 5, 4, WINDOW.lit);
    art.fillRect(x, y + 3, 5, 1, '#d9a64a');
  }
  // The gantry on top, with masts.
  art.fillRect(8, 14, 64, 8, METAL.dark);
  for (let x = 9; x < 71; x += 4) line(art, x, 15, x + 3, 20, STEEL.dark);
  art.fillRect(8, 14, 64, 1, METAL.light);
  for (const [x, h] of [
    [22, 10],
    [58, 14],
  ] as const) {
    art.fillRect(x, 14 - h, 1, h, STEEL.light);
    art.set(x, 13 - h, '#ff5a5a');
  }
  // Doors at its foot.
  art.fillRect(28, ground - 18, 24, 18, METAL.deep);
  art.fillRect(30, ground - 16, 9, 16, '#7a5a2a');
  art.fillRect(41, ground - 16, 9, 16, '#7a5a2a');
  art.outline(OUTLINE);
  return art;
}

/** A Ferris wheel's gondola, hanging from its bar. */
export const GONDOLA_COLORS = [
  '#e2464c',
  '#5288d8',
  '#f4c542',
  '#3f8a5a',
  '#9a5ad0',
  '#f08bb5',
] as const;

export function paintGondola(color: string): PixelBuffer {
  const art = new PixelBuffer(12, 13);
  art.fillRect(5, 0, 2, 3, STEEL.dark);
  art.fillRect(2, 3, 8, 2, color);
  art.fillRect(1, 5, 10, 7, color);
  art.fillRect(2, 6, 8, 3, '#dceef7');
  art.fillRect(2, 6, 3, 1, '#ffffff');
  art.fillRect(1, 11, 10, 1, '#2a1c26');
  art.outline(OUTLINE);
  return art;
}
