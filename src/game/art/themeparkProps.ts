import { PixelBuffer } from './pixelBuffer';
import { FONT_HEIGHT, drawTextCentered } from './pixelFont';

/**
 * The theme park (chapter 8), painted in code: a fairytale castle in pink stone with
 * blue spires, Victorian shop fronts along the main street, a town hall, a railroad
 * station on its embankment, rides (a carousel, spinning teacups and rockets), carts of
 * churros, popcorn and balloons, gas lamps and marquee lights. Original pixel art,
 * inspired by the look of a classic theme park in general: no logos, no characters,
 * nothing copied. Light comes from the upper left, as everywhere.
 */

const OUTLINE = '#2a1c26';
const PINK = { light: '#ffd9e4', base: '#f7b6ca', dark: '#de90ab', deep: '#b9708c' };
const SLATE = { light: '#86b8f2', base: '#5288d8', dark: '#3766ad', deep: '#264c88' };
const GOLD = { light: '#ffe78f', base: '#f4c542', dark: '#c99a22' };
const GRANITE = { light: '#d2cdcf', base: '#ada8aa', dark: '#8a8588', deep: '#6b666a' };
const CREAM = { light: '#fffaf0', base: '#f4e8d0', dark: '#d9c7a6' };
const GREEN = { light: '#5f9e79', base: '#2f6b4f', dark: '#1f4a37' };
const RED = { light: '#ff7a78', base: '#e2464c', dark: '#a92e36' };
const WOOD = { light: '#c99a6b', base: '#9e7149', dark: '#72502f' };
const BRICK = { light: '#c86b52', base: '#ad5440', dark: '#87402f' };
const GLASS = { dark: '#2f3e57', base: '#4f6d8c', light: '#8fb1cc', shine: '#dceef7' };
const WINDOW = { dark: '#3d2c47', frame: '#fff3d6' };
const STEEL = { light: '#dfe4ea', base: '#aeb6c0', dark: '#7a828d' };

/** How wide each lettered prop's lines may be (pixels). Tests keep the art in step. */
export const STOREFRONT_SIGN_WIDTH = 60;
export const TOWN_HALL_SIGN_WIDTH = 60;
export const STATION_SIGN_WIDTH = 100;
export const TICKET_SIGN_WIDTH = 36;
export const RIDE_SIGN_WIDTH = 40;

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

/** A round tower from `top` to `bottom`: lit on its left, in shade on its right. */
function tower(
  art: PixelBuffer,
  cx: number,
  top: number,
  bottom: number,
  half: number,
  wall: { light: string; base: string; dark: string; deep: string } = PINK,
): void {
  for (let x = cx - half; x <= cx + half; x++) {
    const t = (x - (cx - half)) / (half * 2);
    const color = t < 0.22 ? wall.light : t > 0.8 ? wall.deep : t > 0.6 ? wall.dark : wall.base;
    art.fillRect(x, top, 1, bottom - top + 1, color);
  }
  // Faint courses of stone, smaller the higher they go.
  for (let y = top + 5; y < bottom; y += 6) {
    for (let x = cx - half + 1; x < cx + half; x += 2) {
      if (art.get(x, y) === wall.base) art.set(x, y, wall.dark);
    }
  }
}

/** A cone roof from its tip down to `base`, `half` wide there, with a gold band and tip. */
function cone(art: PixelBuffer, cx: number, tip: number, base: number, half: number): void {
  const height = base - tip;
  for (let y = tip; y <= base; y++) {
    const w = Math.round(((y - tip) / height) * half);
    for (let x = cx - w; x <= cx + w; x++) {
      const t = w === 0 ? 0.5 : (x - (cx - w)) / (w * 2);
      // Slate tiles in rows.
      const row = (y - tip) % 4 === 3;
      const color = t < 0.3 ? SLATE.light : t > 0.75 ? SLATE.deep : row ? SLATE.dark : SLATE.base;
      art.set(x, y, color);
    }
  }
  art.fillRect(cx - half, base, half * 2 + 1, 2, GOLD.base);
  art.fillRect(cx - half, base, half, 1, GOLD.light);
  // The finial: a gold spike with a ball.
  art.fillRect(cx, tip - 5, 1, 5, GOLD.base);
  art.fillRect(cx - 1, tip - 3, 3, 2, GOLD.light);
}

/** A pennant flying from a spire's tip. */
function pennant(art: PixelBuffer, x: number, y: number, color: string): void {
  art.fillRect(x, y - 5, 1, 5, GOLD.dark);
  art.fillRect(x + 1, y - 5, 5, 2, color);
  art.fillRect(x + 1, y - 3, 3, 1, color);
}

/** An arched window, dark, framed in gold, with a sill. */
function archWindow(art: PixelBuffer, x: number, y: number, w: number, h: number): void {
  art.fillRect(x - 1, y - 1, w + 2, h + 2, GOLD.dark);
  art.fillRect(x, y, w, h, WINDOW.dark);
  art.set(x - 1, y - 1, null);
  art.set(x + w, y - 1, null);
  art.set(x, y, GOLD.dark);
  art.set(x + w - 1, y, GOLD.dark);
  art.fillRect(x, y + 1, 1, Math.max(1, h - 3), '#5b4a6a');
  art.fillRect(x - 1, y + h, w + 2, 1, GOLD.base);
}

/** Battlements: merlons along a wall's top, `color` lit and shaded. */
function battlements(
  art: PixelBuffer,
  x0: number,
  x1: number,
  y: number,
  wall: { light: string; base: string; dark: string },
): void {
  for (let x = x0; x <= x1 - 4; x += 7) {
    art.fillRect(x, y, 5, 5, wall.base);
    art.fillRect(x, y, 5, 1, wall.light);
    art.fillRect(x + 4, y + 1, 1, 4, wall.dark);
  }
}

/** Big granite blocks in courses, each lit along its top. */
function stonework(art: PixelBuffer, x0: number, y0: number, x1: number, y1: number): void {
  for (let y = y0; y <= y1; y++) {
    const course = Math.floor((y - y0) / 9);
    const inCourse = (y - y0) % 9;
    for (let x = x0; x <= x1; x++) {
      const shifted = x - x0 + (course % 2) * 7;
      const seam = inCourse === 8 || shifted % 14 === 13;
      const color = seam
        ? GRANITE.deep
        : inCourse === 0
          ? GRANITE.light
          : (shifted * 3 + course * 5) % 11 === 0
            ? GRANITE.dark
            : GRANITE.base;
      art.set(x, y, color);
    }
  }
}

// ── The castle ──────────────────────────────────────────────────────────────

/** The castle's size: 16 tiles wide; the gate is the middle 3. */
export const CASTLE = { width: 256, height: 190, gate: { x: 106, width: 44 } } as const;

/**
 * A fairytale castle: a pink keep with a tall blue spire, smaller towers stepping down
 * on either side, gold on every tip and band, banners flying, and a gatehouse over the
 * way through, on walls of big granite blocks. Like the old castles of fairy tales, its
 * stones are bigger low down and the towers smaller toward the top, so it looks taller
 * than it is. 16 tiles wide; the middle 3 are the gate, walked through.
 */
export function paintCastle(): PixelBuffer {
  const { width, height } = CASTLE;
  const art = new PixelBuffer(width, height);
  const ground = height - 1;
  const cx = 128;
  // The keep and its spire, at the back.
  tower(art, cx, 52, 136, 22);
  battlements(art, cx - 22, cx + 22, 47, PINK);
  cone(art, cx, 10, 50, 15);
  tower(art, cx - 16, 38, 60, 5);
  tower(art, cx + 16, 38, 60, 5);
  cone(art, cx - 16, 20, 38, 7);
  cone(art, cx + 16, 20, 38, 7);
  archWindow(art, cx - 10, 72, 6, 11);
  archWindow(art, cx + 5, 72, 6, 11);
  // Turrets beside the keep, then taller towers, then the corner towers at the front.
  for (const side of [-1, 1]) {
    const turret = cx + side * 36;
    tower(art, turret, 62, 136, 7);
    cone(art, turret, 32, 61, 9);
    archWindow(art, turret - 2, 78, 4, 8);
    const mid = cx + side * 66;
    tower(art, mid, 84, 146, 12);
    battlements(art, mid - 12, mid + 12, 80, PINK);
    cone(art, mid, 46, 82, 15);
    archWindow(art, mid - 3, 98, 6, 11);
  }
  // The curtain wall of granite, with battlements.
  stonework(art, 30, 134, 226, ground);
  battlements(art, 30, 226, 129, GRANITE);
  // The corner towers stand in front of it.
  for (const side of [-1, 1]) {
    const corner = cx + side * 94;
    tower(art, corner, 104, 150, 12);
    battlements(art, corner - 12, corner + 12, 100, PINK);
    cone(art, corner, 66, 102, 15);
    archWindow(art, corner - 3, 116, 6, 11);
    stonework(art, corner - 13, 150, corner + 13, ground);
    pennant(art, corner, 60, side < 0 ? RED.base : GOLD.base);
  }
  // The gatehouse over the way through: pink above, granite below, a rose window.
  const gate = CASTLE.gate;
  tower(art, cx, 86, 152, 28);
  battlements(art, cx - 28, cx + 28, 81, PINK);
  for (const side of [-1, 1]) {
    const spire = cx + side * 26;
    tower(art, spire, 70, 86, 4);
    cone(art, spire, 50, 70, 6);
  }
  stonework(art, cx - 29, 150, cx + 28, ground);
  art.fillEllipse(cx, 112, 9, 9, GOLD.dark);
  art.fillEllipse(cx, 112, 8, 8, GOLD.base);
  art.fillEllipse(cx, 112, 6, 6, WINDOW.dark);
  art.fillRect(cx - 6, 112, 13, 1, GOLD.base);
  art.fillRect(cx, 106, 1, 13, GOLD.base);
  art.fillEllipse(cx, 112, 2, 2, GOLD.light);
  // The gate: a round arch, gold edged, the courtyard light beyond.
  const archTop = 144;
  const radius = gate.width / 2;
  for (let y = archTop; y <= ground; y++) {
    for (let x = gate.x; x < gate.x + gate.width; x++) {
      const dx = x + 0.5 - (gate.x + radius);
      const dy = y + 0.5 - (archTop + radius);
      if (y < archTop + radius && dx * dx + dy * dy > radius * radius) continue;
      const edge = y < archTop + radius && dx * dx + dy * dy > (radius - 2) * (radius - 2);
      const side = x < gate.x + 2 || x >= gate.x + gate.width - 2;
      art.set(x, y, edge || side ? GOLD.dark : y > ground - 9 ? '#6e5a6e' : '#2b2133');
    }
  }
  // The portcullis' teeth, raised.
  for (let x = gate.x + 6; x < gate.x + gate.width - 6; x += 4) {
    art.fillRect(x, archTop + 6, 1, 4, '#4a4150');
  }
  // Banners on the keep's spire and the towers.
  pennant(art, cx, 4, RED.base);
  pennant(art, cx - 66, 40, SLATE.light);
  pennant(art, cx + 66, 40, SLATE.light);
  art.outline(OUTLINE);
  // The outline must not close the gate.
  for (let x = gate.x; x < gate.x + gate.width; x++) art.set(x, ground, '#6e5a6e');
  return art;
}

// ── Main Street ─────────────────────────────────────────────────────────────

export const STOREFRONT_COLORS = {
  pink: { light: '#ffc2d4', base: '#f39ab7', dark: '#cf7393' },
  mint: { light: '#c7f0d8', base: '#93d9b2', dark: '#69b58c' },
  blue: { light: '#bfe0ff', base: '#8cc1f0', dark: '#6297c8' },
  yellow: { light: '#fff0b3', base: '#f8d877', dark: '#d7b24c' },
} as const;
export type StorefrontColor = keyof typeof STOREFRONT_COLORS;

/**
 * A shop on the main street, from around 1900: two stories under an ornate cornice
 * with marquee lights, a sign, tall upstairs windows, a striped awning, and big display
 * windows either side of the door. 5 tiles wide.
 */
export function paintStorefront(color: StorefrontColor, lines: readonly string[]): PixelBuffer {
  const width = 80;
  const height = 86;
  const art = new PixelBuffer(width, height);
  const ground = height - 1;
  const wall = STOREFRONT_COLORS[color];
  // The walls.
  art.fillRect(2, 12, width - 4, ground - 12 + 1, wall.base);
  art.fillRect(2, 12, 2, ground - 12, wall.light);
  art.fillRect(width - 4, 12, 2, ground - 12, wall.dark);
  // The cornice: a cream band with dentils, a pediment in the middle, marquee bulbs.
  art.fillRect(0, 6, width, 6, CREAM.base);
  art.fillRect(0, 6, width, 1, CREAM.light);
  art.fillRect(0, 11, width, 1, CREAM.dark);
  for (let x = 2; x < width - 2; x += 3) art.set(x, 10, CREAM.dark);
  for (let y = 0; y < 6; y++) {
    const w = 12 - y * 2;
    art.fillRect(width / 2 - w, 6 - y, w * 2, 1, y === 5 ? CREAM.light : CREAM.base);
  }
  for (let x = 3; x < width - 2; x += 4) art.set(x, 8, GOLD.light);
  // The sign.
  art.fillRect(8, 14, width - 16, 11, GREEN.dark);
  art.fillRect(9, 15, width - 18, 9, CREAM.light);
  letterLines(art, lines, width / 2, 15, 9, GREEN.dark);
  // Three tall windows upstairs, with cream frames and sashes.
  for (const x of [10, 35, 60]) {
    art.fillRect(x - 1, 28, 12, 20, CREAM.base);
    art.fillRect(x, 29, 10, 18, GLASS.base);
    art.fillRect(x, 29, 10, 6, GLASS.light);
    art.fillRect(x, 37, 10, 1, CREAM.base);
    art.fillRect(x + 4, 29, 1, 18, CREAM.base);
    art.set(x + 1, 30, GLASS.shine);
    art.fillRect(x - 2, 48, 14, 2, CREAM.dark);
  }
  // The awning: stripes, scalloped at the front.
  for (let y = 52; y < 60; y++) {
    const slope = Math.floor((y - 52) / 3);
    for (let x = 3 - slope; x < width - 3 + slope; x++) {
      const stripe = Math.floor(x / 5) % 2 === 0;
      art.set(x, y, stripe ? wall.dark : CREAM.light);
    }
  }
  for (let x = 1; x < width - 1; x += 5) art.fillRect(x + 1, 60, 3, 1, wall.dark);
  art.fillRect(3, 52, width - 6, 1, CREAM.light);
  // Display windows full of things, and the door.
  for (const x of [6, 50]) {
    art.fillRect(x - 1, 63, 26, 18, CREAM.base);
    art.fillRect(x, 64, 24, 15, GLASS.base);
    art.fillRect(x, 64, 24, 5, GLASS.light);
    art.set(x + 2, 65, GLASS.shine);
    art.set(x + 3, 66, GLASS.shine);
    const goods = [RED.base, GOLD.base, SLATE.light, PINK.base, GREEN.light];
    for (let i = 0; i < 6; i++) {
      art.fillRect(x + 2 + i * 4, 74 - (i % 2) * 2, 3, 3 + (i % 2) * 2, goods[(i + x) % 5]!);
    }
    art.fillRect(x - 1, 79, 26, 2, CREAM.dark);
  }
  art.fillRect(33, 62, 14, ground - 62, WOOD.dark);
  art.fillRect(35, 64, 10, 11, GLASS.light);
  art.fillRect(43, 75, 2, 2, GOLD.base);
  art.fillRect(31, ground - 1, 18, 2, CREAM.dark);
  art.outline(OUTLINE);
  return art;
}

/**
 * The town hall on the square: cream clapboard with green trim, a cupola with a clock,
 * a flag, columns at the door, and its name over it. 7 tiles wide.
 */
export function paintTownHall(lines: readonly string[]): PixelBuffer {
  const width = 112;
  const height = 104;
  const art = new PixelBuffer(width, height);
  const ground = height - 1;
  // The cupola with its clock, and a flag on top.
  art.fillRect(46, 14, 20, 20, CREAM.base);
  art.fillRect(46, 14, 3, 20, CREAM.light);
  art.fillRect(63, 14, 3, 20, CREAM.dark);
  art.fillEllipse(56, 24, 6, 6, GOLD.dark);
  art.fillEllipse(56, 24, 5, 5, CREAM.light);
  art.fillRect(56, 20, 1, 4, OUTLINE);
  art.fillRect(56, 24, 3, 1, OUTLINE);
  for (let y = 4; y < 14; y++) {
    const w = Math.round((y - 4) * 1.2);
    art.fillRect(56 - w, y, w * 2 + 1, 1, y < 8 ? GREEN.light : GREEN.base);
  }
  art.fillRect(56, 0, 1, 5, STEEL.dark);
  // The roof.
  for (let y = 30; y < 40; y++) {
    const inset = 40 - y;
    art.fillRect(
      4 + inset,
      y,
      width - 8 - inset * 2,
      1,
      (y - 30) % 3 === 0 ? GREEN.light : GREEN.base,
    );
  }
  // Clapboard walls: a light line under each board.
  art.fillRect(6, 40, width - 12, ground - 40 + 1, CREAM.base);
  for (let y = 43; y < ground; y += 4) art.fillRect(6, y, width - 12, 1, CREAM.dark);
  art.fillRect(6, 40, 2, ground - 40, CREAM.light);
  // The sign over the door.
  art.fillRect(26, 42, 60, 11, GREEN.dark);
  art.fillRect(27, 43, 58, 9, GOLD.base);
  letterLines(art, lines, width / 2, 43, 9, GREEN.dark);
  // Windows: tall, green-shuttered, two floors.
  for (const x of [12, 30, 74, 92]) {
    for (const y of [56, 80]) {
      if (y === 80 && (x === 30 || x === 74)) continue;
      art.fillRect(x, y, 8, 14, GLASS.base);
      art.fillRect(x, y, 8, 5, GLASS.light);
      art.fillRect(x + 3, y, 1, 14, CREAM.light);
      art.fillRect(x - 3, y, 3, 14, GREEN.base);
      art.fillRect(x + 8, y, 3, 14, GREEN.base);
    }
  }
  // The porch: columns, steps, double doors.
  art.fillRect(38, 58, 36, 3, CREAM.light);
  for (const x of [40, 49, 62, 71]) {
    art.fillRect(x, 61, 3, ground - 61 - 3, CREAM.light);
    art.fillRect(x + 2, 61, 1, ground - 61 - 3, CREAM.dark);
  }
  art.fillRect(50, 66, 12, ground - 66 - 3, WOOD.dark);
  art.fillRect(51, 67, 4, 10, GLASS.light);
  art.fillRect(57, 67, 4, 10, GLASS.light);
  art.fillRect(36, ground - 3, 40, 2, CREAM.dark);
  art.fillRect(34, ground - 1, 44, 2, GRANITE.base);
  art.outline(OUTLINE);
  return art;
}

/**
 * The railroad station on its embankment: red brick with cream trim and a slate roof,
 * a clock tower in the middle, the station's name across the front, and steps down. 9
 * tiles wide.
 */
export function paintStation(lines: readonly string[]): PixelBuffer {
  const width = 144;
  const height = 104;
  const art = new PixelBuffer(width, height);
  const ground = height - 1;
  // The clock tower.
  art.fillRect(58, 10, 28, 40, BRICK.base);
  art.fillRect(58, 10, 3, 40, BRICK.light);
  art.fillRect(83, 10, 3, 40, BRICK.dark);
  for (let y = 0; y < 12; y++) {
    const w = Math.round(y * 1.3);
    art.fillRect(72 - w, y, w * 2, 1, y < 4 ? SLATE.light : SLATE.dark);
  }
  art.fillEllipse(72, 25, 8, 8, GOLD.dark);
  art.fillEllipse(72, 25, 7, 7, CREAM.light);
  art.fillRect(72, 20, 1, 5, OUTLINE);
  art.fillRect(72, 25, 4, 1, OUTLINE);
  art.fillRect(58, 36, 28, 2, CREAM.base);
  // The long roof, slate with cream bargeboards.
  for (let y = 38; y < 52; y++) {
    const inset = Math.round((52 - y) * 1.4);
    art.fillRect(
      4 + inset,
      y,
      width - 8 - inset * 2,
      1,
      (y - 38) % 3 === 0 ? SLATE.light : SLATE.base,
    );
  }
  art.fillRect(2, 52, width - 4, 3, CREAM.base);
  // Brick walls with arched windows.
  art.fillRect(6, 55, width - 12, ground - 55 - 8, BRICK.base);
  for (let y = 58; y < ground - 8; y += 4) {
    for (let x = 6 + ((y / 4) % 2) * 4; x < width - 6; x += 8) art.set(x, y, BRICK.dark);
  }
  // The name, on a cream board across the front.
  art.fillRect(18, 57, width - 36, 11, GREEN.dark);
  art.fillRect(19, 58, width - 38, 9, CREAM.light);
  letterLines(art, lines, width / 2, 58, 9, GREEN.dark);
  for (const x of [14, 34, 98, 118]) {
    art.fillRect(x, 72, 12, 16, GLASS.base);
    art.fillRect(x, 72, 12, 5, GLASS.light);
    art.fillRect(x - 1, 71, 14, 1, CREAM.base);
    art.fillRect(x - 1, 88, 14, 2, CREAM.base);
  }
  // The doors in the middle, and the platform's steps.
  art.fillRect(58, 70, 28, ground - 70 - 8, WOOD.dark);
  art.fillRect(60, 72, 11, 14, GLASS.light);
  art.fillRect(73, 72, 11, 14, GLASS.light);
  for (let i = 0; i < 4; i++)
    art.fillRect(
      50 - i * 2,
      ground - 8 + i * 2,
      44 + i * 4,
      2,
      i % 2 ? GRANITE.base : GRANITE.light,
    );
  art.fillRect(6, ground - 8, 40, 9, GRANITE.dark);
  art.fillRect(98, ground - 8, 40, 9, GRANITE.dark);
  art.outline(OUTLINE);
  return art;
}

/**
 * A tunnel through the railroad's embankment, under the track: a stone portal with a
 * round arch, grass on top. 3 tiles wide, 4 deep; walked through.
 */
export function paintBermTunnel(): PixelBuffer {
  const width = 48;
  const height = 64;
  const art = new PixelBuffer(width, height);
  const ground = height - 1;
  // The embankment over it, and the track crossing.
  art.fillRect(0, 0, width, 34, '#5fa443');
  for (let x = 2; x < width; x += 7) art.fillEllipse(x, 4 + (x % 3), 3, 2, '#4f9038');
  art.fillRect(0, 16, width, 14, '#8c837c');
  for (let x = 1; x < width; x += 5) art.fillRect(x, 18, 3, 10, '#6a4e3c');
  for (const y of [20, 26]) {
    art.fillRect(0, y, width, 1, '#cfd3d8');
    art.fillRect(0, y + 1, width, 1, '#55585f');
  }
  // The portal.
  stonework(art, 0, 32, width - 1, ground);
  const radius = 16;
  for (let y = 36; y <= ground; y++) {
    for (let x = 8; x < 40; x++) {
      const dx = x + 0.5 - 24;
      const dy = y + 0.5 - (36 + radius);
      if (y < 36 + radius && dx * dx + dy * dy > radius * radius) continue;
      art.set(x, y, y > ground - 5 ? '#4a3c48' : '#221a28');
    }
  }
  for (let x = 6; x < 42; x++) {
    const dx = x + 0.5 - 24;
    const top = 36 + radius - Math.sqrt(Math.max(0, (radius + 2) ** 2 - dx * dx));
    art.set(x, Math.round(top), GRANITE.light);
  }
  return art;
}

/** A Victorian gas lamp: a fluted green post and a glass lantern under a cap. */
export function paintGasLamp(): PixelBuffer {
  const art = new PixelBuffer(16, 46);
  const ground = 45;
  art.fillRect(5, ground - 4, 6, 5, GREEN.dark);
  art.fillRect(6, ground - 6, 4, 2, GREEN.base);
  art.fillRect(7, 14, 2, ground - 20, GREEN.base);
  art.fillRect(7, 14, 1, ground - 20, GREEN.light);
  art.fillRect(4, 12, 8, 2, GREEN.dark);
  // The lantern.
  art.fillRect(4, 4, 8, 8, '#fff1b8');
  art.fillRect(4, 4, 8, 2, '#ffe07a');
  art.fillRect(7, 4, 1, 8, GREEN.dark);
  art.fillRect(3, 2, 10, 2, GREEN.dark);
  art.fillRect(6, 0, 4, 2, GREEN.base);
  art.outline(OUTLINE);
  return art;
}

/** A tall white flagpole in a round brick planter, flying the flag of the United States. */
export function paintFlagpole(): PixelBuffer {
  const art = new PixelBuffer(24, 86);
  const ground = 85;
  art.fillEllipse(12, ground - 4, 11, 5, BRICK.base);
  art.fillEllipse(12, ground - 5, 9, 3, '#4c8a34');
  for (const x of [6, 10, 14, 18]) art.set(x, ground - 6, RED.base);
  art.fillRect(11, 2, 2, ground - 7, CREAM.light);
  art.fillRect(12, 2, 1, ground - 7, CREAM.dark);
  art.fillRect(10, 0, 4, 2, GOLD.base);
  // The flag: thirteen stripes, a blue field of stars.
  const fx = 13;
  const fy = 3;
  for (let y = 0; y < 9; y++) art.fillRect(fx, fy + y, 11, 1, y % 2 === 0 ? RED.base : CREAM.light);
  art.fillRect(fx, fy, 5, 5, '#2d4a8a');
  for (const [x, y] of [
    [1, 1],
    [3, 1],
    [2, 2],
    [1, 3],
    [3, 3],
  ] as const) {
    art.set(fx + x, fy + y, CREAM.light);
  }
  return art;
}

/** A ticket booth: a little round kiosk with a striped dome and a window. 3 tiles. */
export function paintTicketBooth(lines: readonly string[]): PixelBuffer {
  const width = 48;
  const art = new PixelBuffer(width, 58);
  const ground = 57;
  for (let y = 4; y < 20; y++) {
    const w = Math.round(Math.sqrt(Math.max(0, 1 - ((20 - y) / 16) ** 2)) * 20);
    for (let x = 24 - w; x <= 24 + w; x++) {
      art.set(x, y, Math.floor((x - 4) / 5) % 2 === 0 ? RED.base : CREAM.light);
    }
  }
  art.fillRect(23, 0, 2, 4, GOLD.base);
  art.fillRect(2, 20, width - 4, 3, GOLD.base);
  art.fillRect(4, 23, width - 8, ground - 23 + 1, CREAM.base);
  art.fillRect(4, 23, 2, ground - 23, CREAM.light);
  art.fillRect(width - 6, 23, 2, ground - 23, CREAM.dark);
  art.fillRect(6, 25, width - 12, 9, GREEN.dark);
  letterLines(art, lines, width / 2, 25, 9, GOLD.light);
  art.fillRect(12, 37, 24, 12, GLASS.base);
  art.fillRect(12, 37, 24, 4, GLASS.light);
  art.fillRect(10, 49, 28, 2, WOOD.base);
  art.fillRect(4, ground - 4, width - 8, 5, RED.dark);
  art.outline(OUTLINE);
  return art;
}

/** A turnstile at the gates: a post with three steel arms. */
export function paintTurnstile(): PixelBuffer {
  const art = new PixelBuffer(16, 22);
  const ground = 21;
  art.fillRect(5, 4, 6, ground - 3, STEEL.base);
  art.fillRect(5, 4, 2, ground - 3, STEEL.light);
  art.fillRect(9, 4, 2, ground - 3, STEEL.dark);
  art.fillRect(4, 2, 8, 3, GREEN.base);
  art.fillRect(0, 10, 16, 2, STEEL.light);
  art.fillRect(7, 6, 2, 10, STEEL.light);
  art.outline(OUTLINE);
  return art;
}

/** A ride's sign: a board on two posts, ringed with marquee bulbs. 3 tiles. */
export function paintRideSign(lines: readonly string[]): PixelBuffer {
  const width = RIDE_SIGN_WIDTH + 8;
  const art = new PixelBuffer(width, 40);
  const ground = 39;
  for (const x of [8, width - 10]) {
    art.fillRect(x, 20, 3, ground - 20 + 1, GREEN.dark);
    art.fillRect(x, 20, 1, ground - 20 + 1, GREEN.base);
  }
  art.fillRect(0, 2, width, 21, RED.dark);
  art.fillRect(2, 4, width - 4, 17, CREAM.light);
  letterLines(art, lines, width / 2, 4, 17, RED.dark);
  for (let x = 1; x < width - 1; x += 3) {
    art.set(x, 2, GOLD.light);
    art.set(x, 22, GOLD.light);
  }
  for (let y = 5; y < 21; y += 3) {
    art.set(0, y, GOLD.light);
    art.set(width - 1, y, GOLD.light);
  }
  art.outline(OUTLINE);
  return art;
}

/** A clipped topiary: two balls of green on a stem, in a planter. */
export function paintTopiary(): PixelBuffer {
  const art = new PixelBuffer(16, 32);
  const ground = 31;
  const leaf = (x: number, y: number): string =>
    (x * 3 + y * 5) % 7 === 0 ? '#86c66a' : x < 7 ? '#5fa648' : '#3f7f34';
  art.fillRect(3, ground - 6, 10, 7, '#b86b4b');
  art.fillRect(3, ground - 6, 10, 2, '#d68560');
  art.fillRect(7, 12, 2, 14, WOOD.dark);
  art.fillEllipse(8, 18, 6, 5, leaf);
  art.fillEllipse(8, 7, 5, 5, leaf);
  art.outline(OUTLINE);
  return art;
}

// ── Food and balloons ───────────────────────────────────────────────────────

/** Cart wheels and a body: the base every food cart shares. */
function cartBase(
  art: PixelBuffer,
  body: { light: string; base: string; dark: string },
  top: number,
): void {
  const ground = art.height - 1;
  art.fillRect(3, top, 26, ground - top - 4, body.base);
  art.fillRect(3, top, 26, 2, body.light);
  art.fillRect(3, ground - 6, 26, 2, body.dark);
  for (let x = 5; x < 28; x += 4) art.set(x, top + 4, GOLD.light);
  for (const x of [8, 24]) {
    art.fillEllipse(x, ground - 3, 3.5, 3.5, WOOD.dark);
    art.fillEllipse(x, ground - 3, 1.5, 1.5, GOLD.base);
  }
}

/** A churro cart: a striped canopy over a wooden cart, churros standing in a rack. */
export function paintChurroCart(): PixelBuffer {
  const art = new PixelBuffer(32, 44);
  for (let y = 2; y < 10; y++) {
    const inset = Math.max(0, 9 - y);
    for (let x = 1 + inset; x < 31 - inset; x++) {
      art.set(x, y, Math.floor(x / 4) % 2 === 0 ? RED.base : GOLD.light);
    }
  }
  for (let x = 1; x < 31; x += 4) art.fillRect(x, 10, 3, 1, RED.dark);
  art.fillRect(3, 11, 1, 13, WOOD.dark);
  art.fillRect(28, 11, 1, 13, WOOD.dark);
  // Churros: ridged golden sticks.
  for (let i = 0; i < 6; i++) {
    const x = 7 + i * 3;
    art.fillRect(x, 15 + (i % 2), 2, 10, '#d99a4e');
    art.fillRect(x, 15 + (i % 2), 1, 10, '#efbe72');
  }
  cartBase(art, WOOD, 24);
  art.outline(OUTLINE);
  return art;
}

/** A popcorn cart: red and gold, a glass case heaped with popcorn, a little dome. */
export function paintPopcornCart(): PixelBuffer {
  const art = new PixelBuffer(32, 46);
  art.fillEllipse(16, 6, 9, 5, RED.base);
  art.fillEllipse(14, 4, 4, 2, RED.light);
  art.fillRect(15, 0, 2, 2, GOLD.base);
  art.fillRect(4, 10, 24, 2, GOLD.base);
  art.fillRect(5, 12, 22, 14, GLASS.light);
  for (let i = 0; i < 30; i++) {
    const x = 6 + ((i * 7) % 20);
    const y = 18 + ((i * 5) % 8);
    art.set(x, y, i % 3 === 0 ? '#ffe9a8' : '#fff8e0');
    art.set(x + 1, y, '#f6d77a');
  }
  art.fillRect(5, 12, 1, 14, GOLD.dark);
  art.fillRect(26, 12, 1, 14, GOLD.dark);
  cartBase(art, RED, 26);
  art.outline(OUTLINE);
  return art;
}

/** An ice cream cart: white, under a pink and blue umbrella. */
export function paintIceCreamCart(): PixelBuffer {
  const art = new PixelBuffer(32, 46);
  art.fillEllipse(16, 7, 15, 6, (x) => (Math.floor(x / 4) % 2 === 0 ? '#ff9cc4' : '#9fd4ff'));
  art.fillRect(16, 12, 1, 14, STEEL.dark);
  // Cones on top.
  for (const [x, color] of [
    [9, '#ffd1e3'],
    [14, '#fff6e0'],
    [19, '#c9a07a'],
  ] as const) {
    art.fillEllipse(x + 1, 22, 2, 2, color);
    art.fillRect(x, 24, 3, 2, '#d9a35b');
  }
  cartBase(art, { light: '#ffffff', base: CREAM.light, dark: CREAM.dark }, 26);
  art.outline(OUTLINE);
  return art;
}

/** Round balloons of every color, tied to a little cart. */
export function paintBalloonCart(): PixelBuffer {
  const art = new PixelBuffer(32, 62);
  const ground = 61;
  const colors = ['#ff5a6e', '#ffd34d', '#5fb8ff', '#8ee07a', '#c58cff', '#ff9f43', '#ff8fc8'];
  const spots = [
    [8, 9],
    [16, 6],
    [24, 9],
    [5, 18],
    [13, 15],
    [21, 16],
    [27, 20],
    [10, 24],
    [19, 24],
  ] as const;
  // Strings first: each down to a knot, then one bundle down to the cart.
  for (const [x, y] of spots) {
    const steps = 34 - y;
    for (let i = 0; i < steps; i += 1) {
      const t = i / steps;
      if (i % 2 === 0) art.set(Math.round(x + (16 - x) * t), y + 5 + i, '#d8d0c4');
    }
  }
  art.fillRect(16, 38, 1, ground - 16 - 38, '#d8d0c4');
  spots.forEach(([x, y], index) => {
    const color = colors[index % colors.length]!;
    art.fillEllipse(x, y, 4, 5, color);
    art.set(x - 2, y - 2, '#ffffff');
    art.set(x - 1, y - 3, '#ffffffaa');
    art.set(x, y + 5, color);
  });
  art.fillRect(6, ground - 16, 20, 12, SLATE.base);
  art.fillRect(6, ground - 16, 20, 2, SLATE.light);
  for (const x of [10, 22]) {
    art.fillEllipse(x, ground - 3, 3, 3, WOOD.dark);
  }
  art.outline(OUTLINE);
  return art;
}

// ── Rides ───────────────────────────────────────────────────────────────────
// Each ride is two pictures: its floor (the prop) and the part over the riders (its
// column and canopy). The riders go round between them (see maps/rides.ts).

/** The carousel's floor: a round wooden platform with a gold rim, on a red skirt. 7 tiles. */
export function paintCarousel(): PixelBuffer {
  const art = new PixelBuffer(112, 100);
  art.fillEllipse(56, 81, 53, 16, RED.dark);
  art.fillRect(3, 77, 106, 4, RED.base);
  art.fillEllipse(56, 77, 53, 16, GOLD.dark);
  art.fillEllipse(56, 77, 51, 15, (x, y) => ((x + y * 2) % 9 === 0 ? WOOD.base : WOOD.light));
  art.fillEllipse(56, 77, 9, 3, WOOD.dark);
  for (let x = 6; x < 106; x += 5)
    art.set(x, 82 + Math.round(Math.sin((x / 106) * Math.PI) * 9), GOLD.light);
  art.outline(OUTLINE);
  return art;
}

/** Over the carousel's riders: its mirrored column and the striped canopy with bulbs. */
export function paintCarouselTop(): PixelBuffer {
  const art = new PixelBuffer(112, 100);
  // The column, mirrored panels in gold frames.
  art.fillRect(50, 30, 12, 47, GOLD.dark);
  for (let y = 33; y < 74; y += 10) {
    art.fillRect(52, y, 8, 8, '#cfe3f2');
    art.fillRect(52, y, 3, 8, '#f3fbff');
  }
  // The canopy: a cone of red and cream stripes, a scalloped valance hung with bulbs.
  for (let y = 4; y < 30; y++) {
    const w = Math.round(((y - 4) / 26) * 54);
    for (let x = 56 - w; x <= 56 + w; x++) {
      const stripe = Math.floor(((x - 56) / Math.max(1, w)) * 6 + 6) % 2 === 0;
      art.set(x, y, stripe ? RED.base : CREAM.light);
    }
  }
  art.fillRect(2, 30, 108, 7, GOLD.base);
  art.fillRect(2, 30, 108, 1, GOLD.light);
  for (let x = 2; x < 110; x += 6) art.fillEllipse(x + 3, 37, 3, 2, RED.base);
  for (let x = 4; x < 110; x += 4) art.set(x, 33, '#fff6c8');
  art.fillRect(55, 0, 2, 5, GOLD.base);
  pennant(art, 56, 4, RED.base);
  art.outline(OUTLINE);
  return art;
}

/** The teacups' turntable: a pale round floor with a pink rim. 6 tiles. */
export function paintTeacups(): PixelBuffer {
  const art = new PixelBuffer(96, 72);
  art.fillEllipse(48, 50, 46, 20, '#c06d93');
  art.fillEllipse(48, 47, 46, 20, '#f7c5d8');
  art.fillEllipse(48, 47, 42, 17, (x, y) =>
    ((x >> 2) + (y >> 2)) % 2 === 0 ? '#fff1d6' : '#f6dfba',
  );
  art.outline(OUTLINE);
  return art;
}

/** Over the teacups: the hub in the middle, with a lamp on top. */
export function paintTeacupsTop(): PixelBuffer {
  const art = new PixelBuffer(96, 72);
  art.fillEllipse(48, 48, 9, 4, '#c06d93');
  art.fillRect(45, 22, 6, 26, GREEN.base);
  art.fillRect(45, 22, 2, 26, GREEN.light);
  art.fillEllipse(48, 18, 7, 6, '#fff1b8');
  art.fillEllipse(48, 13, 7, 3, GREEN.dark);
  art.fillRect(47, 7, 2, 4, GOLD.base);
  art.outline(OUTLINE);
  return art;
}

/** The rockets' platform: round and blue-gray with a gold ring. 5 tiles. */
export function paintRocketSpinner(): PixelBuffer {
  const art = new PixelBuffer(80, 112);
  art.fillEllipse(40, 99, 38, 12, '#4c5a78');
  art.fillEllipse(40, 96, 38, 12, GOLD.dark);
  art.fillEllipse(40, 96, 36, 11, '#8fa0bf');
  art.fillEllipse(40, 96, 26, 7, '#a9b8d4');
  art.outline(OUTLINE);
  return art;
}

/** Over the rockets: the tall column with red bands and the ringed planet at its top. */
export function paintRocketSpinnerTop(): PixelBuffer {
  const art = new PixelBuffer(80, 112);
  art.fillRect(36, 22, 8, 74, STEEL.base);
  art.fillRect(36, 22, 3, 74, STEEL.light);
  art.fillRect(42, 22, 2, 74, STEEL.dark);
  for (const y of [40, 60, 80]) art.fillRect(36, y, 8, 3, RED.base);
  art.fillEllipse(40, 96, 8, 3, STEEL.dark);
  art.fillEllipse(40, 14, 9, 9, (x, y) => (x + y < 54 ? '#ffb36b' : '#e0783e'));
  art.fillEllipse(40, 15, 17, 3, GOLD.base);
  art.fillEllipse(40, 14, 9, 2, '#f29350');
  art.outline(OUTLINE);
  return art;
}

/** A snowy mountain beyond the park: grey rock, snowfields, pines at its foot. 10 tiles. */
export function paintSnowMountain(): PixelBuffer {
  const width = 160;
  const height = 150;
  const art = new PixelBuffer(width, height);
  const ground = height - 1;
  const peak = (x: number): number => {
    // The summit a little right of center, a shoulder to its left.
    const main = 6 + Math.abs(x - 92) * 1.45;
    const shoulder = 46 + Math.abs(x - 40) * 1.2;
    return Math.min(main, shoulder);
  };
  for (let x = 0; x < width; x++) {
    const top = Math.round(peak(x));
    for (let y = Math.max(0, top); y <= ground; y++) {
      const depth = y - top;
      // Lit left of the summit, in shade to its right, with crags here and there.
      const lit = x < 92;
      const crag = (x * 7 + y * 13) % 23 === 0 || (x * 5 + y * 3) % 31 === 0;
      let color = lit ? (crag ? '#80869a' : '#a0a6b4') : crag ? '#5f6576' : '#7a8091';
      if (depth < 20 - ((x * 5) % 9) || y < 40 + Math.sin(x / 6) * 6) {
        color = lit ? (crag ? '#e3ecf5' : '#ffffff') : '#cfdcec';
      }
      art.set(x, y, color);
    }
  }
  // Pines along its foot.
  for (let x = 4; x < width; x += 9) {
    const h = 18 + ((x * 7) % 9);
    for (let y = 0; y < h; y++) {
      const w = Math.round((y / h) * 5);
      art.fillRect(x - w, ground - h + y, w * 2 + 1, 1, y % 4 === 0 ? '#3f7a3c' : '#2f5f30');
    }
  }
  art.outline(OUTLINE);
  return art;
}

// ── Decals ──────────────────────────────────────────────────────────────────

/** The drawbridge's size: 2 tiles across, 2 long, reaching onto each bank. */
export const DRAWBRIDGE = { deck: 24, wall: 4, overhang: 4, span: 32 } as const;

/**
 * The drawbridge across the moat, lowered: heavy planks between two low granite walls,
 * its shadow on the water. Placed on the top-left tile of a 2 × 2 crossing.
 */
export function paintDrawbridge(): PixelBuffer {
  const { deck, wall, overhang, span } = DRAWBRIDGE;
  const width = deck + wall * 2;
  const height = span + overhang * 2;
  const art = new PixelBuffer(width + 3, height + 2);
  art.fillRect(width, overhang + 2, 3, span, '#123a5270');
  for (let y = 0; y < height; y++) {
    const plank = y % 5;
    const color = plank === 4 ? WOOD.dark : plank === 0 ? WOOD.light : WOOD.base;
    art.fillRect(wall, y, deck, 1, color);
  }
  for (let y = 2; y < height; y += 5) art.set(wall + 3, y, '#4a4150');
  for (let y = 2; y < height; y += 5) art.set(wall + deck - 4, y, '#4a4150');
  for (const x of [0, wall + deck]) {
    for (let y = 0; y < height; y++) {
      const block = Math.floor(y / 6) % 2 === 0;
      art.fillRect(
        x,
        y,
        wall,
        1,
        y % 6 === 5 ? GRANITE.deep : block ? GRANITE.base : GRANITE.light,
      );
    }
  }
  return art;
}

/** Width of the string of bulbs: across the main street, lamp to lamp (7 tiles). */
export const BULB_GARLAND = { width: 112, sag: 7 } as const;

/** A string of marquee bulbs sagging between two lamps, across the street. */
export function paintBulbGarland(): PixelBuffer {
  const { width, sag } = BULB_GARLAND;
  const art = new PixelBuffer(width, 14);
  for (let x = 0; x < width; x++) {
    const drop = Math.round(Math.sin((x / (width - 1)) * Math.PI) * sag);
    art.set(x, 2 + drop, '#3a3240');
    if (x % 8 === 4) {
      art.fillRect(x - 1, 3 + drop, 3, 3, x % 16 === 4 ? '#fff6c8' : '#ffd36b');
      art.set(x - 1, 3 + drop, '#ffffff');
    }
  }
  return art;
}
