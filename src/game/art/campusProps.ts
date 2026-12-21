import { CAMPUS } from './campusTileset';
import { PixelBuffer } from './pixelBuffer';
import { FONT_HEIGHT, drawTextCentered } from './pixelFont';

/**
 * The Ohio State campus (chapter 6), painted in code: buildings inspired by the ones
 * around the Oval (Thompson Library, Orton Hall's bell tower, University Hall, the
 * stadium's rotunda), a generic brick hall, and the things of a campus lawn: buckeye
 * trees, lamp posts with scarlet and gray banners, benches, bike racks, signs, a map,
 * students on a blanket, and a fountain for the lake. These are original pixel art, not
 * copies of the university's graphics, and the buildings are interpretations.
 */

const OUTLINE = '#22161f';
const { scarlet: SCARLET, gray: GRAY } = CAMPUS;
const LIME = { light: '#f2ebdc', base: '#e3d9c4', dark: '#c9bca2', deep: '#a8997c' };
const GLASS = { dark: '#34495a', base: '#58788c', light: '#93b6c8', shine: '#d4ecf4' };
const BRICK = { light: '#c26c4f', base: '#a9543d', dark: '#8a4232', mortar: '#c9a58e' };
const ROOF = { light: '#cfc7b8', base: '#b8af9f', dark: '#9b9282' };
const SLATE = { light: '#7d8597', base: '#5f6678', dark: '#474d5c' };
const TILE = { light: '#b8644b', base: '#98493a', dark: '#74362c' };
const CONCRETE = { light: '#e6dcc7', base: '#d2c5aa', dark: '#b4a588', deep: '#8f8066' };
const WOOD = { light: '#b98a5e', base: '#93683f', dark: '#6e4a2c' };
const IRON = { base: '#2f2b33', light: '#4a4550' };
const LEAF = { light: '#8cb54c', base: '#64903c', dark: '#456d2f', gold: '#d8a83c' };

/** How wide each lettered prop's lines may be (pixels). Tests keep the art in step. */
export const LIBRARY_NAME_WIDTH = 120;
export const STADIUM_NAME_WIDTH = 64;
export const CAMPUS_HALL_WIDTH = 72;
export const BUILDING_SIGN_WIDTH = 40;
export const CAMPUS_GATE_WIDTH = 72;
export const DIRECTION_SIGN_WIDTH = 40;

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

/** Fills a rectangle, or a round-topped arch, calling `color` for each pixel. */
function fillShape(
  art: PixelBuffer,
  x: number,
  y: number,
  width: number,
  height: number,
  arch: boolean,
  color: string | ((px: number, py: number) => string),
): void {
  const radius = width / 2;
  for (let py = y; py < y + height; py++) {
    for (let px = x; px < x + width; px++) {
      if (arch && py < y + radius) {
        const dx = px + 0.5 - (x + radius);
        const dy = py + 0.5 - (y + radius);
        if (dx * dx + dy * dy > radius * radius) continue;
      }
      art.set(px, py, typeof color === 'string' ? color : color(px, py));
    }
  }
}

/**
 * A window: a frame of `trim`, glass that is lighter at the top with a diagonal glint,
 * and a mullion (and transom) when there is room.
 */
function glassWindow(
  art: PixelBuffer,
  x: number,
  y: number,
  width: number,
  height: number,
  options: { arch?: boolean; trim?: string; panes?: readonly string[] } = {},
): void {
  const arch = options.arch ?? false;
  fillShape(art, x - 1, y - 1, width + 2, height + 2, arch, options.trim ?? LIME.light);
  const panes = options.panes;
  fillShape(art, x, y, width, height, arch, (px, py) => {
    if (panes) return panes[Math.floor((px - x) / 2 + (py - y) / 5) % panes.length] ?? GLASS.base;
    const glint = (px - x + (py - y)) % 11;
    if (glint === 3 || glint === 4) return GLASS.shine;
    return py - y < height * 0.35 ? GLASS.light : py - y > height * 0.8 ? GLASS.dark : GLASS.base;
  });
  const trim = options.trim ?? LIME.light;
  if (width >= 6)
    art.fillRect(x + Math.floor(width / 2), y + (arch ? 2 : 0), 1, height - (arch ? 2 : 0), trim);
  if (height >= 12) art.fillRect(x, y + Math.round(height * 0.45), width, 1, trim);
}

/** Brick in a running bond: courses 3 px high. */
function brickWall(art: PixelBuffer, x: number, y: number, width: number, height: number): void {
  art.fillRect(x, y, width, height, BRICK.base);
  for (let row = 0; row * 3 < height; row++) {
    const top = y + row * 3;
    art.fillRect(x, top + 2, width, 1, BRICK.mortar);
    for (let bx = x + (row % 2 === 0 ? 2 : 6); bx < x + width; bx += 8)
      art.set(bx, top, BRICK.mortar);
    for (let bx = x + (row % 2 === 0 ? 4 : 0); bx < x + width; bx += 11)
      art.set(bx, top, BRICK.light);
    for (let bx = x + (row % 2 === 0 ? 9 : 3); bx < x + width; bx += 13)
      art.set(bx, top + 1, BRICK.dark);
  }
}

/** A column with a capital and base, lit from the left. */
function column(art: PixelBuffer, x: number, top: number, bottom: number, width = 6): void {
  art.fillRect(x, top, width, bottom - top, LIME.base);
  art.fillRect(x, top, 2, bottom - top, LIME.light);
  art.fillRect(x + width - 1, top, 1, bottom - top, LIME.dark);
  for (let fx = x + 2; fx < x + width - 1; fx += 2)
    art.fillRect(fx, top + 3, 1, bottom - top - 6, LIME.dark);
  art.fillRect(x - 1, top, width + 2, 2, LIME.light);
  art.fillRect(x - 1, top + 2, width + 2, 1, LIME.dark);
  art.fillRect(x - 1, bottom - 2, width + 2, 2, LIME.dark);
}

/** A hanging banner in scarlet with a gray stripe, on a short rod. */
function banner(art: PixelBuffer, x: number, y: number, width: number, height: number): void {
  art.fillRect(x - 1, y - 1, width + 2, 1, IRON.base);
  art.fillRect(x, y, width, height, SCARLET.base);
  art.fillRect(x, y, 1, height, SCARLET.light);
  art.fillRect(x + width - 1, y, 1, height, SCARLET.dark);
  art.fillRect(x, y + Math.round(height * 0.62), width, 2, GRAY.light);
  // A swallowtail at the bottom.
  art.set(x + Math.floor(width / 2), y + height - 1, null);
}

// ── Buildings ───────────────────────────────────────────────────────────────

/**
 * A grand library of pale stone, after Thompson Library on the Oval: a central pavilion
 * of columns and tall arched windows with the doors in the middle, two wings of windows,
 * scarlet banners, the name carved over the columns, and a tower of book stacks behind.
 * 18 tiles wide.
 */
export function paintThompsonLibrary(lines: readonly string[]): PixelBuffer {
  const width = 288;
  const height = 152;
  const art = new PixelBuffer(width, height);
  // The stacks tower behind, in buff brick with narrow windows.
  art.fillRect(96, 6, 96, 50, '#d8c7a2');
  art.fillRect(96, 6, 96, 2, '#e8dabb');
  art.fillRect(94, 2, 100, 5, ROOF.light);
  art.fillRect(94, 6, 100, 1, ROOF.dark);
  for (let x = 102; x < 188; x += 8) {
    art.fillRect(x, 12, 3, 40, GLASS.dark);
    art.fillRect(x, 12, 3, 2, GLASS.light);
  }
  // The flat roof with its parapet and a couple of skylights.
  art.fillRect(6, 34, 276, 26, ROOF.base);
  art.fillRect(6, 34, 276, 2, ROOF.light);
  for (const x of [30, 70, 214, 254]) {
    art.fillRect(x, 42, 14, 8, GLASS.base);
    art.fillRect(x, 42, 14, 2, GLASS.light);
  }
  // Balustrade along the front edge of the roof.
  art.fillRect(4, 54, 280, 6, LIME.light);
  for (let x = 6; x < 282; x += 4) art.fillRect(x, 56, 2, 3, LIME.dark);
  // The facade.
  art.fillRect(6, 60, 276, height - 60, LIME.base);
  // Cornice with dentils.
  art.fillRect(4, 60, 280, 3, LIME.light);
  art.fillRect(4, 63, 280, 2, LIME.dark);
  for (let x = 5; x < 284; x += 3) art.set(x, 65, LIME.dark);
  // Wings: two floors of windows and a string course between them.
  art.fillRect(6, 99, 276, 2, LIME.light);
  for (let i = 0; i < 4; i++) {
    for (const x of [16 + i * 18, width - 25 - i * 18]) {
      glassWindow(art, x, 74, 9, 18);
      glassWindow(art, x, 106, 9, 22);
      art.fillRect(x - 2, 93, 13, 2, LIME.dark);
      art.fillRect(x - 2, 129, 13, 2, LIME.dark);
    }
  }
  // Banners each side of the pavilion.
  banner(art, 86, 72, 7, 26);
  banner(art, 195, 72, 7, 26);
  // The central pavilion, standing a little forward: lighter stone, edged.
  art.fillRect(98, 60, 92, height - 60, LIME.light);
  art.fillRect(98, 60, 1, height - 60, LIME.dark);
  art.fillRect(189, 60, 1, height - 60, LIME.dark);
  // The name, carved over the columns.
  art.fillRect(104, 67, 80, 9, LIME.base);
  letterLines(art, lines, 144, 67, 9, '#5d5447');
  // Three tall arched windows between four columns; the doors in the middle.
  for (const x of [111, 137, 163]) glassWindow(art, x, 84, 14, x === 137 ? 28 : 48, { arch: true });
  for (const x of [102, 128, 154, 180]) column(art, x, 80, 138);
  // Doors: bronze, with glass.
  art.fillRect(136, 115, 16, 23, '#5a3f2e');
  art.fillRect(137, 116, 6, 20, GLASS.base);
  art.fillRect(145, 116, 6, 20, GLASS.base);
  art.fillRect(137, 116, 6, 4, GLASS.light);
  art.fillRect(145, 116, 6, 4, GLASS.light);
  art.fillRect(143, 115, 2, 23, '#c49a54');
  // Plinth and steps.
  art.fillRect(6, height - 14, 276, 14, LIME.dark);
  art.fillRect(6, height - 14, 276, 1, LIME.light);
  for (let step = 0; step < 3; step++) {
    const inset = 14 - step * 5;
    const y = height - 12 + step * 4;
    art.fillRect(100 + inset, y, 88 - 2 * inset, 4, step % 2 === 0 ? LIME.light : LIME.base);
    art.fillRect(100 + inset, y + 3, 88 - 2 * inset, 1, LIME.deep);
  }
  art.outline(OUTLINE);
  return art;
}

/**
 * The north end of a great horseshoe stadium, after Ohio Stadium: a domed rotunda with
 * tall stained-glass windows and an arched gate, between walls of arches that curve
 * away. 16 tiles wide.
 */
export function paintOhioStadium(lines: readonly string[]): PixelBuffer {
  const width = 256;
  const height = 146;
  const art = new PixelBuffer(width, height);
  const curve = (x: number): number => ((x - width / 2) / (width / 2)) ** 2;
  // The rim of the stands beyond, curving away.
  for (let x = 0; x < width; x++) {
    const top = Math.round(18 + curve(x) * 14);
    art.fillRect(x, top, 1, 30, CONCRETE.dark);
    art.set(x, top, CONCRETE.light);
    art.set(x, top + 1, CONCRETE.light);
    for (let y = top + 5; y < top + 28; y += 5)
      art.set(x, y, x % 3 === 0 ? SCARLET.dark : CONCRETE.deep);
  }
  // The outer walls: two arcades of arches over a plinth.
  for (let x = 0; x < width; x++) {
    const top = Math.round(42 + curve(x) * 8);
    art.fillRect(x, top, 1, height - top, CONCRETE.base);
    art.set(x, top, CONCRETE.light);
  }
  for (let x = 4; x < width - 10; x += 14) {
    const lift = Math.round(curve(x + 5) * 8);
    fillShape(art, x, 54 + lift, 10, 18 - lift, true, (px, py) =>
      py < 58 + lift ? '#6d6055' : px < x + 2 ? '#7c6e62' : '#574c43',
    );
    fillShape(art, x - 1, 92, 12, 38, true, (px, py) =>
      py < 97 ? '#6d6055' : px < x + 1 ? '#7c6e62' : '#574c43',
    );
  }
  for (const y of [78, 88]) {
    art.fillRect(0, y, width, 2, CONCRETE.light);
    art.fillRect(0, y + 2, width, 1, CONCRETE.dark);
  }
  art.fillRect(0, height - 12, width, 12, CONCRETE.dark);
  art.fillRect(0, height - 12, width, 1, CONCRETE.light);
  // The rotunda: a cylinder lit from the left.
  const left = 88;
  const right = 168;
  const shadeAt = (px: number): string => {
    const t = (px - left) / (right - left);
    return t < 0.18 ? CONCRETE.light : t > 0.82 ? CONCRETE.dark : CONCRETE.base;
  };
  fillShape(art, left, 40, right - left, height - 40, false, (px) => shadeAt(px));
  // Its dome, with ribs, a lantern and two flags.
  art.fillEllipse(128, 42, 42, 22, (px, py) =>
    py > 42 ? null : px < 112 ? '#c9c0ac' : px > 150 ? '#a59c88' : '#b8af9b',
  );
  for (const rib of [-30, -15, 0, 15, 30]) {
    for (let y = 22; y <= 42; y++) {
      const spread = Math.sqrt(Math.max(0, 1 - ((42 - y) / 22) ** 2));
      art.set(Math.round(128 + rib * spread), y, '#9a917e');
    }
  }
  art.fillRect(122, 14, 12, 8, CONCRETE.light);
  art.fillRect(122, 14, 12, 1, CONCRETE.dark);
  for (const [x, flag] of [
    [110, SCARLET.base],
    [146, GRAY.light],
  ] as const) {
    art.fillRect(x, 0, 1, 26, IRON.base);
    art.fillRect(x + 1, 1, 10, 6, flag);
    art.fillRect(x + 1, 6, 10, 1, flag === SCARLET.base ? SCARLET.dark : GRAY.dark);
  }
  // Frieze with the name.
  art.fillRect(left, 44, right - left, 12, CONCRETE.light);
  art.fillRect(left, 55, right - left, 1, CONCRETE.deep);
  letterLines(art, lines, 128, 46, 9, '#5d5447');
  // Tall stained-glass windows between pilasters.
  const stained = [SCARLET.base, '#d9b44a', '#4f6f9a', '#efe6cc', SCARLET.dark, '#6b8f5a'];
  for (const x of [95, 111, 137, 153])
    glassWindow(art, x, 62, 8, 34, { arch: true, trim: CONCRETE.light, panes: stained });
  for (const x of [91, 106, 124, 132, 150, 165]) art.fillRect(x, 58, 2, 74, CONCRETE.dark);
  // The gate: a great arch with iron bars.
  fillShape(art, 116, 102, 24, 32, true, '#3e3530');
  for (let x = 118; x < 140; x += 3) art.fillRect(x, 108, 1, 26, IRON.light);
  art.fillRect(116, 118, 24, 1, IRON.light);
  art.outline(OUTLINE);
  return art;
}

/**
 * A hall of rough stone with a bell tower, after Orton Hall: a steep tiled roof, a deep
 * round-arched doorway, paired arched windows, and the stone laid in bands of many
 * colors, darkest at the bottom. 8 tiles wide.
 */
export function paintOrtonHall(): PixelBuffer {
  const width = 128;
  const height = 132;
  const art = new PixelBuffer(width, height);
  const stones = ['#8b7f70', '#9a8d7b', '#a99a83', '#b8a88d', '#c4b497', '#a6957c'];
  const stoneWall = (x: number, y: number, w: number, h: number): void => {
    for (let py = y; py < y + h; py++) {
      const band = Math.floor(((y + h - py) / 18) % stones.length);
      for (let px = x; px < x + w; px++) {
        const course = Math.floor(py / 4);
        const block = Math.floor((px + (course % 2) * 3) / 6);
        const edge = py % 4 === 3 || (px + (course % 2) * 3) % 6 === 5;
        const tone = stones[(band + ((block * 7 + course * 3) % 3 === 0 ? 1 : 0)) % stones.length]!;
        art.set(px, py, edge ? '#6f6458' : tone);
      }
    }
  };
  // The roof's front slope: red tiles in courses.
  for (let y = 26; y < 56; y++) {
    const inset = Math.max(0, Math.round((56 - y) * 0.45));
    art.fillRect(
      inset,
      y,
      98 - 2 * inset,
      1,
      y % 4 === 0 ? TILE.dark : y < 32 ? TILE.light : TILE.base,
    );
  }
  art.fillRect(0, 55, 98, 2, TILE.dark);
  stoneWall(2, 57, 94, height - 57);
  // The tower, rising above the roof.
  stoneWall(96, 18, 30, height - 18);
  // Belfry: two open arches with a bell.
  for (const x of [100, 113]) fillShape(art, x, 28, 9, 18, true, '#2f2925');
  art.fillEllipse(117.5, 40, 3, 3, '#c49a54');
  art.fillRect(98, 47, 26, 2, LIME.dark);
  // Its pyramid roof and finial.
  for (let y = 2; y < 19; y++) {
    const half = Math.round((y - 2) * 0.95);
    art.fillRect(111 - half, y, 2 * half + 2, 1, y % 3 === 0 ? TILE.dark : TILE.base);
  }
  art.fillRect(111, 0, 2, 3, IRON.base);
  // Paired arched windows above, small square ones below.
  for (const x of [10, 68]) {
    glassWindow(art, x, 66, 7, 16, { arch: true, trim: '#cdbfa4' });
    glassWindow(art, x + 10, 66, 7, 16, { arch: true, trim: '#cdbfa4' });
    glassWindow(art, x + 2, 100, 12, 12, { trim: '#cdbfa4' });
  }
  glassWindow(art, 104, 64, 12, 18, { arch: true, trim: '#cdbfa4' });
  glassWindow(art, 104, 100, 12, 12, { trim: '#cdbfa4' });
  // The doorway: a deep round arch of alternating voussoirs.
  fillShape(art, 32, 84, 32, height - 84, true, (px, py) =>
    (Math.atan2(py - 100, px - 48) * 6) % 2 > 1 ? '#cdbfa4' : '#a99a83',
  );
  fillShape(art, 37, 89, 22, height - 89, true, '#3a302a');
  art.fillRect(40, 104, 16, height - 104, WOOD.dark);
  art.fillRect(47, 104, 2, height - 104, WOOD.base);
  art.outline(OUTLINE);
  return art;
}

/**
 * A hall with a clock tower, after University Hall: brick with white trim under a slate
 * mansard roof, pavilions at each end, two floors of tall arched windows and a central
 * tower with a clock and a spire. 10 tiles wide.
 */
export function paintUniversityHall(): PixelBuffer {
  const width = 160;
  const height = 140;
  const art = new PixelBuffer(width, height);
  const mansard = (x: number, y: number, w: number, bottom: number): void => {
    for (let py = y; py < bottom; py++) {
      const inset = Math.max(0, Math.round((y + 6 - py) * 0.8));
      art.fillRect(
        x + inset,
        py,
        w - 2 * inset,
        1,
        (py - y) % 3 === 2 ? SLATE.dark : py < y + 4 ? SLATE.light : SLATE.base,
      );
    }
    // Iron cresting along the top.
    for (let px = x + 4; px < x + w - 4; px += 3) art.fillRect(px, y - 2, 1, 2, IRON.base);
  };
  mansard(4, 36, 152, 60);
  mansard(0, 26, 34, 60);
  mansard(126, 26, 34, 60);
  // Dormers in the main roof.
  for (const x of [42, 102]) {
    art.fillRect(x, 40, 14, 16, '#f1ece2');
    glassWindow(art, x + 3, 44, 8, 10, { arch: true, trim: '#f1ece2' });
  }
  brickWall(art, 2, 60, 156, height - 60);
  // White trim: a cornice, a band between the floors, corners.
  art.fillRect(0, 58, 160, 3, '#f1ece2');
  art.fillRect(2, 95, 156, 2, '#f1ece2');
  for (const x of [2, 32, 126, 156]) art.fillRect(x, 60, 2, height - 60, '#f1ece2');
  for (const x of [10, 22, 40, 54, 98, 112, 136, 148]) {
    glassWindow(art, x, 68, 7, 20, { arch: true, trim: '#f1ece2' });
    glassWindow(art, x, 102, 7, 20, { arch: true, trim: '#f1ece2' });
  }
  // The central tower: brick, a clock, an open lantern and a spire.
  brickWall(art, 64, 10, 32, 86);
  art.fillRect(62, 52, 36, 3, '#f1ece2');
  art.fillEllipse(80, 34, 8, 8, '#f6f1e4');
  art.fillEllipse(80, 34, 8, 8, (px, py) =>
    Math.hypot(px + 0.5 - 80, py + 0.5 - 34) > 7 ? '#2f2b33' : null,
  );
  art.fillRect(80, 28, 1, 6, IRON.base);
  art.fillRect(80, 34, 5, 1, IRON.base);
  for (let y = 0; y < 12; y++) {
    const half = Math.round(y * 1.2) + 1;
    art.fillRect(80 - half, y, 2 * half, 1, y % 3 === 2 ? SLATE.dark : SLATE.base);
  }
  // The doors, up a few steps, under an arch.
  fillShape(art, 70, 104, 20, height - 104, true, '#f1ece2');
  fillShape(art, 72, 106, 16, height - 106, true, WOOD.dark);
  art.fillRect(79, 112, 2, height - 112, WOOD.base);
  art.fillRect(66, height - 4, 28, 4, LIME.dark);
  art.fillRect(66, height - 4, 28, 1, LIME.light);
  art.outline(OUTLINE);
  return art;
}

/**
 * A plain brick hall with limestone trim and a hipped slate roof, its name carved over
 * the door (any building on campus). 8 tiles wide.
 */
export function paintCampusHall(lines: readonly string[]): PixelBuffer {
  const width = 128;
  const height = 112;
  const art = new PixelBuffer(width, height);
  for (let y = 22; y < 46; y++) {
    const inset = Math.max(0, Math.round((46 - y) * 0.7));
    art.fillRect(
      inset,
      y,
      width - 2 * inset,
      1,
      y % 3 === 0 ? SLATE.dark : y < 27 ? SLATE.light : SLATE.base,
    );
  }
  brickWall(art, 2, 46, 124, height - 46);
  art.fillRect(0, 44, width, 3, LIME.light);
  // The name band over the entrance.
  art.fillRect(28, 50, 72, 9, LIME.light);
  art.fillRect(28, 58, 72, 1, LIME.dark);
  letterLines(art, lines, 64, 50, 9, '#5d5447');
  for (const x of [8, 22, 96, 110]) {
    glassWindow(art, x, 52, 9, 14);
    glassWindow(art, x, 76, 9, 16);
    art.fillRect(x - 1, 67, 11, 2, LIME.light);
    art.fillRect(x - 1, 93, 11, 2, LIME.light);
  }
  glassWindow(art, 44, 64, 9, 12);
  glassWindow(art, 75, 64, 9, 12);
  // The entrance: a stone surround, a small pediment and double doors.
  art.fillRect(52, 70, 24, height - 70, LIME.light);
  for (let y = 0; y < 6; y++) art.fillRect(64 - (y * 2 + 2), 64 + y, y * 4 + 4, 1, LIME.base);
  art.fillRect(55, 76, 18, height - 76, WOOD.dark);
  art.fillRect(56, 78, 7, 10, GLASS.base);
  art.fillRect(65, 78, 7, 10, GLASS.base);
  art.fillRect(63, 76, 2, height - 76, WOOD.base);
  art.fillRect(2, height - 6, 124, 6, LIME.dark);
  art.fillRect(50, height - 4, 28, 4, LIME.base);
  art.outline(OUTLINE);
  return art;
}

// ── Around the Oval ─────────────────────────────────────────────────────────

/**
 * A low stone monument with a building's name on a scarlet panel, two lines. Art 50 wide
 * (3 tiles).
 */
export function paintBuildingSign(lines: readonly string[]): PixelBuffer {
  const width = BUILDING_SIGN_WIDTH + 10;
  const art = new PixelBuffer(width, 26);
  art.fillRect(1, 4, width - 2, 22, LIME.base);
  art.fillRect(1, 4, width - 2, 2, LIME.light);
  art.fillRect(1, 22, width - 2, 4, LIME.dark);
  art.fillRect(4, 7, width - 8, 14, SCARLET.base);
  art.fillRect(4, 7, width - 8, 1, SCARLET.light);
  art.fillRect(4, 20, width - 8, 1, SCARLET.dark);
  letterLines(art, lines, width / 2, 7, 14, '#fbf3e6');
  art.outline(OUTLINE);
  return art;
}

/**
 * The gateway onto campus: two brick piers with stone caps and lanterns, joined by an
 * iron arch carrying a stone lintel with the university's name. Walked through. 6 tiles.
 */
export function paintCampusGate(lines: readonly string[]): PixelBuffer {
  const width = 96;
  const height = 64;
  const art = new PixelBuffer(width, height);
  // The iron arch with scrolls.
  for (let x = 12; x < 84; x++) {
    const t = (x - 48) / 36;
    const y = Math.round(8 + t * t * 10);
    art.fillRect(x, y, 1, 2, IRON.base);
  }
  for (const x of [22, 36, 60, 74]) art.fillRect(x, 16, 1, 6, IRON.base);
  // The lintel.
  art.fillRect(10, 16, 76, 14, LIME.base);
  art.fillRect(10, 16, 76, 2, LIME.light);
  art.fillRect(10, 29, 76, 1, LIME.deep);
  letterLines(art, lines, 48, 17, 12, '#5d5447');
  // The piers, with lanterns.
  for (const x of [0, 82]) {
    brickWall(art, x + 1, 20, 12, height - 20);
    art.fillRect(x, 18, 14, 4, LIME.light);
    art.fillRect(x, 21, 14, 1, LIME.dark);
    art.fillRect(x, height - 5, 14, 5, LIME.dark);
    art.fillRect(x + 4, 9, 6, 8, '#fff1c2');
    art.fillRect(x + 4, 9, 6, 1, IRON.base);
    art.fillRect(x + 3, 8, 8, 1, IRON.base);
    art.fillRect(x + 6, 6, 2, 2, IRON.base);
    art.fillRect(x + 4, 16, 6, 2, IRON.base);
  }
  art.outline(OUTLINE);
  return art;
}

/** A signpost with a gray board and a scarlet top, two lines of lettering. 3 tiles. */
export function paintDirectionSign(lines: readonly string[]): PixelBuffer {
  const width = DIRECTION_SIGN_WIDTH + 8;
  const art = new PixelBuffer(width, 38);
  art.fillRect(width / 2 - 1, 16, 3, 22, IRON.base);
  art.fillRect(width / 2 - 1, 16, 1, 22, IRON.light);
  art.fillRect(1, 2, width - 2, 18, GRAY.dark);
  art.fillRect(2, 3, width - 4, 16, '#4b4f57');
  art.fillRect(2, 3, width - 4, 3, SCARLET.base);
  letterLines(art, lines, width / 2, 6, 13, '#f4f1e8');
  art.outline(OUTLINE);
  return art;
}

/**
 * A buckeye tree, Ohio's tree: a broad, rounded crown of hand-shaped leaves, starting to
 * turn gold at the edges in autumn.
 */
export function paintBuckeye(): PixelBuffer {
  const art = new PixelBuffer(40, 50);
  art.fillRect(18, 30, 5, 20, '#6b5446');
  art.fillRect(18, 30, 2, 20, '#86695a');
  art.fillRect(16, 46, 9, 4, '#6b5446');
  const clumps: readonly (readonly [number, number, number])[] = [
    [20, 15, 14],
    [10, 22, 9],
    [30, 22, 9],
    [14, 10, 8],
    [27, 9, 8],
    [20, 26, 10],
  ];
  for (const [cx, cy, r] of clumps) {
    art.fillEllipse(cx, cy, r, r * 0.85, (x, y) => {
      const lit = x - cx + (y - cy) < -r * 0.4;
      const shade = x - cx + (y - cy) > r * 0.5;
      const edge = Math.hypot(x + 0.5 - cx, y + 0.5 - cy) > r * 0.78;
      if (edge && (x * 7 + y * 3) % 5 === 0) return LEAF.gold;
      return lit ? LEAF.light : shade ? LEAF.dark : LEAF.base;
    });
  }
  // Leaflets: little five-fingered fans.
  for (const [x, y] of [
    [12, 12],
    [24, 7],
    [8, 20],
    [31, 19],
    [19, 20],
    [26, 26],
  ] as const) {
    art.set(x, y, LEAF.light);
    art.set(x - 1, y + 1, LEAF.light);
    art.set(x + 1, y + 1, LEAF.light);
    art.set(x, y + 2, LEAF.dark);
  }
  art.outline(OUTLINE);
  return art;
}

/** A black lamp post with a scarlet banner and a gray one on arms. */
export function paintCampusLamp(): PixelBuffer {
  const art = new PixelBuffer(20, 54);
  art.fillRect(9, 10, 2, 42, IRON.base);
  art.fillRect(9, 10, 1, 42, IRON.light);
  art.fillRect(7, 50, 6, 4, IRON.base);
  // The lantern.
  art.fillRect(7, 3, 6, 7, '#fff3c8');
  art.fillRect(7, 3, 6, 1, IRON.base);
  art.fillRect(6, 2, 8, 1, IRON.base);
  art.fillRect(9, 0, 2, 2, IRON.base);
  art.fillRect(7, 9, 6, 2, IRON.base);
  // Banners on arms, either side.
  art.fillRect(2, 16, 16, 1, IRON.base);
  art.fillRect(2, 17, 6, 16, SCARLET.base);
  art.fillRect(2, 17, 1, 16, SCARLET.light);
  art.fillRect(2, 28, 6, 2, '#f4f1e8');
  art.fillRect(12, 17, 6, 16, GRAY.base);
  art.fillRect(17, 17, 1, 16, GRAY.dark);
  art.fillRect(12, 28, 6, 2, SCARLET.base);
  art.outline(OUTLINE);
  return art;
}

/** A campus bench: wooden slats on black iron ends. 2 tiles. */
export function paintCampusBench(): PixelBuffer {
  const art = new PixelBuffer(32, 20);
  art.fillRect(2, 2, 28, 3, WOOD.base);
  art.fillRect(2, 2, 28, 1, WOOD.light);
  art.fillRect(2, 6, 28, 3, WOOD.base);
  art.fillRect(2, 6, 28, 1, WOOD.light);
  art.fillRect(1, 11, 30, 4, WOOD.light);
  art.fillRect(1, 14, 30, 1, WOOD.dark);
  for (const x of [2, 28]) {
    art.fillRect(x, 1, 2, 19, IRON.base);
    art.fillRect(x - 1, 18, 4, 2, IRON.base);
  }
  art.outline(OUTLINE);
  return art;
}

/** A bike rack with two bikes parked in it. 2 tiles. */
export function paintBikeRack(): PixelBuffer {
  const art = new PixelBuffer(32, 22);
  // Hoops: upside-down U's of gray steel.
  for (const x of [4, 14, 24]) {
    art.fillRect(x, 7, 1, 15, GRAY.base);
    art.fillRect(x + 5, 7, 1, 15, GRAY.dark);
    art.fillRect(x + 1, 5, 4, 1, GRAY.light);
    art.set(x, 6, GRAY.base);
    art.set(x + 5, 6, GRAY.dark);
  }
  // Two bikes seen from the side: wheels, a frame, a saddle and handlebars.
  for (const [x, color] of [
    [3, SCARLET.base],
    [16, '#3f6fa8'],
  ] as const) {
    for (const wx of [x + 2, x + 11]) {
      art.fillEllipse(wx, 16, 4, 4, (px, py) =>
        Math.hypot(px + 0.5 - wx, py + 0.5 - 16) > 3 ? IRON.base : null,
      );
      art.set(wx, 16, IRON.light);
    }
    art.fillRect(x + 3, 12, 8, 1, color);
    art.fillRect(x + 4, 13, 1, 3, color);
    art.fillRect(x + 9, 12, 1, 4, color);
    art.fillRect(x + 3, 10, 3, 1, '#2a2226');
    art.fillRect(x + 10, 9, 1, 3, IRON.base);
    art.fillRect(x + 9, 9, 3, 1, IRON.base);
  }
  art.outline(OUTLINE);
  return art;
}

/** A campus map on a kiosk: the Oval in green with its paths, and a "you are here" dot. */
export function paintCampusMap(): PixelBuffer {
  const art = new PixelBuffer(30, 34);
  for (const x of [5, 23]) art.fillRect(x, 20, 2, 14, IRON.base);
  art.fillRect(1, 1, 28, 21, IRON.base);
  art.fillRect(2, 2, 26, 19, '#f2ecdd');
  art.fillRect(2, 2, 26, 3, SCARLET.base);
  art.fillEllipse(15, 13, 8, 5, '#9cc47a');
  art.fillRect(15, 8, 1, 11, BRICK.light);
  for (let i = -6; i <= 6; i++) {
    art.set(15 + i, 13 + Math.round(i * 0.6), BRICK.light);
    art.set(15 + i, 13 - Math.round(i * 0.6), BRICK.light);
  }
  art.fillRect(4, 6, 6, 3, '#c9bca2');
  art.fillRect(22, 15, 4, 4, '#c9bca2');
  art.fillRect(4, 15, 4, 4, '#6fa8c8');
  art.fillRect(15, 18, 2, 2, SCARLET.dark);
  art.outline(OUTLINE);
  return art;
}

/**
 * Two students on a scarlet and gray plaid blanket: one reading, one with a laptop, a
 * stack of books between them. 2 tiles.
 */
export function paintLawnBlanket(): PixelBuffer {
  const art = new PixelBuffer(34, 28);
  // The blanket, in perspective, with its plaid.
  for (let y = 14; y < 27; y++) {
    for (let x = 1; x < 33; x++) {
      const stripe = x % 8 < 3 || y % 6 < 2;
      const both = x % 8 < 3 && y % 6 < 2;
      art.set(x, y, both ? SCARLET.dark : stripe ? SCARLET.base : GRAY.light);
    }
  }
  // Books between them.
  art.fillRect(14, 19, 7, 2, '#3f6fa8');
  art.fillRect(14, 21, 7, 2, '#e0b44a');
  art.fillRect(14, 19, 7, 1, '#6a8fc0');
  /** Someone sitting cross-legged, facing us: hair, face, shirt, arms and legs. */
  const student = (x: number, hair: string, skin: string, shirt: string, jeans: string): void => {
    art.fillRect(x, 17, 10, 4, jeans);
    art.fillRect(x, 17, 10, 1, '#ffffff33');
    art.fillRect(x + 1, 9, 8, 9, shirt);
    art.fillRect(x + 1, 9, 2, 9, '#00000018');
    art.fillRect(x, 11, 1, 6, shirt);
    art.fillRect(x + 9, 11, 1, 6, shirt);
    art.fillEllipse(x + 5, 5, 4, 4, skin);
    art.fillRect(x + 1, 1, 8, 3, hair);
    art.fillRect(x + 1, 4, 1, 3, hair);
    art.fillRect(x + 8, 4, 1, 3, hair);
    art.set(x + 3, 5, '#2b1d2a');
    art.set(x + 6, 5, '#2b1d2a');
  };
  student(1, '#3a2a22', '#eac4a0', '#c9ccd1', '#3d4a66');
  student(23, '#1d1416', '#a06c4c', SCARLET.base, '#4a4a55');
  // An open book in one's hands, a laptop in front of the other.
  art.fillRect(2, 13, 8, 3, '#f6f1e4');
  art.fillRect(5, 13, 1, 3, '#b8af9f');
  art.fillRect(22, 15, 10, 4, '#4a4e57');
  art.fillRect(23, 15, 8, 2, '#8fb8d0');
  art.outline(OUTLINE);
  return art;
}

/** A fountain rising from the lake: a white jet and falling spray on a little basin. */
export function paintLakeFountain(): PixelBuffer {
  const art = new PixelBuffer(18, 32);
  art.fillEllipse(9, 28, 8, 3.5, (_x, y) => (y < 28 ? '#d7eef6' : '#a9d6e6'));
  art.fillRect(8, 4, 3, 24, '#f4fbfd');
  art.fillRect(8, 4, 1, 24, '#ffffff');
  art.fillRect(10, 6, 1, 22, '#cfe9f2');
  for (const [x, y] of [
    [5, 6],
    [12, 5],
    [4, 10],
    [14, 9],
    [3, 15],
    [15, 14],
    [2, 20],
    [16, 19],
    [6, 3],
    [11, 2],
  ] as const) {
    art.set(x, y, '#e8f6fa');
  }
  art.fillRect(7, 2, 5, 3, '#ffffff');
  return art;
}
