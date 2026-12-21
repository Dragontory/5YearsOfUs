import { PixelBuffer } from './pixelBuffer';
import { FONT_HEIGHT, drawTextCentered } from './pixelFont';

/**
 * The zoo's props (chapter 5), painted in code: exhibit fences and signs, information
 * boards, a food stall, the gift shop, the entrance arch and the trees of the exhibits;
 * and for the lantern festival at night, the lanterns. Lanterns are drawn in their
 * lit colors; at night their glows (maps/props.ts) add the light around them.
 */

const OUTLINE = '#22161f';
const LEAF = { light: '#6fa64e', base: '#4f8a3e', dark: '#3a6d33', deep: '#2b5429' };
const WOOD = { light: '#b98a5e', base: '#93683f', dark: '#6e4a2c', deep: '#4e321e' };
const RED = { light: '#f0624a', base: '#d63a2c', dark: '#a52820', deep: '#741a18' };
const GOLD = { light: '#ffe28a', base: '#f2c24a', dark: '#c8922e' };

/** How wide each lettered prop's lines may be (pixels). Tests keep the art in step. */
export const ZOO_SIGN_WIDTH = 44;
export const FOOD_STALL_WIDTH = 44;
export const GIFT_SHOP_WIDTH = 56;
export const ZOO_ARCH_WIDTH = 84;
export const LANTERN_GATE_WIDTH = 64;
export const FESTIVAL_SIGN_WIDTH = 44;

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

/** A thick line from (x0, y0) to (x1, y1). */
function line(
  art: PixelBuffer,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  size: number,
  color: string,
): void {
  const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    art.fillRect(Math.round(x0 + (x1 - x0) * t), Math.round(y0 + (y1 - y0) * t), size, size, color);
  }
}

/** A round paper lantern: red with gold caps and a tassel, lit from inside. */
function roundLantern(art: PixelBuffer, cx: number, top: number, size = 1): void {
  const rx = 3 * size;
  const ry = 3 * size + 0.5;
  art.fillRect(cx, top - 2, 1, 2, '#3a2a22');
  art.fillRect(cx - size, top, 2 * size + 1, 1, GOLD.dark);
  art.fillEllipse(cx + 0.5, top + 1 + ry, rx + 0.5, ry, (x, y) =>
    x < cx - 1 || y > top + ry * 1.6 ? RED.dark : y < top + ry * 0.7 ? RED.light : RED.base,
  );
  art.fillRect(cx, top + 2, 1, Math.round(ry * 2) - 2, GOLD.light);
  const bottom = top + 1 + Math.round(ry * 2);
  art.fillRect(cx - size, bottom, 2 * size + 1, 1, GOLD.dark);
  art.fillRect(cx, bottom + 1, 1, 2 + size, GOLD.base);
}

// ── The zoo by day ──────────────────────────────────────────────────────────

/** An exhibit's front fence: wooden posts and rails, a tile wide (they join up). */
export function paintZooFence(): PixelBuffer {
  const art = new PixelBuffer(16, 14);
  for (const y of [3, 8]) {
    art.fillRect(0, y, 16, 2, WOOD.base);
    art.fillRect(0, y, 16, 1, WOOD.light);
  }
  art.fillRect(1, 1, 3, 13, WOOD.dark);
  art.fillRect(1, 1, 1, 13, WOOD.base);
  art.fillRect(1, 0, 3, 1, WOOD.light);
  // Wire mesh between the rails.
  for (let x = 5; x < 16; x += 3) art.fillRect(x, 5, 1, 3, '#8a8a86');
  art.outline(OUTLINE);
  return art;
}

/** An exhibit's name sign: a wooden board on log posts, with leaves on top. */
export function paintZooSign(lines: readonly string[]): PixelBuffer {
  const width = ZOO_SIGN_WIDTH + 10;
  const art = new PixelBuffer(width, 34);
  for (const x of [4, width - 7]) {
    art.fillRect(x, 10, 3, 24, WOOD.dark);
    art.fillRect(x, 10, 1, 24, WOOD.base);
  }
  art.fillRect(1, 6, width - 2, 20, WOOD.dark);
  art.fillRect(2, 7, width - 4, 18, WOOD.light);
  art.fillRect(2, 7, width - 4, 1, '#d4a676');
  art.fillRect(2, 24, width - 4, 1, WOOD.base);
  // Leaves tucked over the top corners.
  for (const [x, flip] of [
    [3, 1],
    [width - 4, -1],
  ] as const) {
    art.fillEllipse(x, 5, 4, 3, LEAF.base);
    art.fillEllipse(x + 4 * flip, 4, 3, 2, LEAF.light);
    art.set(x + 1, 3, LEAF.dark);
  }
  letterLines(art, lines, width / 2, 7, 18, '#3a2418');
  art.outline(OUTLINE);
  return art;
}

/** An information board about the animals: a picture and lines of text on a post. */
export function paintInfoBoard(): PixelBuffer {
  const art = new PixelBuffer(18, 24);
  art.fillRect(8, 12, 2, 12, '#4a4a50');
  art.fillRect(1, 1, 16, 13, '#2e5a4a');
  art.fillRect(2, 2, 14, 11, '#f2ecd8');
  // The picture (an animal's head and the land it comes from).
  art.fillRect(3, 3, 5, 5, '#a6cfe0');
  art.fillRect(3, 6, 5, 2, '#8aba5a');
  art.fillEllipse(5.5, 5, 1.6, 1.6, '#c4843c');
  // Text.
  for (const [x, y, w] of [
    [9, 3, 6],
    [9, 5, 5],
    [9, 7, 6],
    [3, 9, 12],
    [3, 11, 9],
  ] as const) {
    art.fillRect(x, y, w, 1, '#6a6458');
  }
  art.outline(OUTLINE);
  return art;
}

/** A food stall: a counter under a striped awning, its name on top. */
export function paintFoodStall(lines: readonly string[]): PixelBuffer {
  const width = FOOD_STALL_WIDTH + 6;
  const art = new PixelBuffer(width, 44);
  // Sign board.
  art.fillRect(2, 0, width - 4, 9, '#f4ecd6');
  art.fillRect(2, 8, width - 4, 1, '#c8b896');
  letterLines(art, lines, width / 2, 1, 7, RED.dark);
  // Awning, scalloped.
  for (let x = 0; x < width; x++) {
    const stripe = Math.floor(x / 5) % 2 === 0 ? RED.base : '#f8f2e6';
    art.fillRect(x, 10, 1, 7 + (x % 5 === 2 ? 1 : 0), stripe);
  }
  art.fillRect(0, 10, width, 1, RED.light);
  // The stall: a window with snacks, and the counter.
  art.fillRect(3, 18, width - 6, 26, '#e8d9b8');
  art.fillRect(5, 19, width - 10, 12, '#5a4a40');
  for (let x = 7; x < width - 8; x += 6) {
    art.fillEllipse(x + 2, 27, 2, 3, ['#f2cf4a', '#ef8fa8', '#8fd0e8', '#f4f1e6'][(x >> 2) % 4]!);
  }
  art.fillRect(3, 31, width - 6, 3, WOOD.light);
  art.fillRect(3, 34, width - 6, 10, '#c8a878');
  for (let x = 6; x < width - 6; x += 7) art.fillRect(x, 35, 1, 9, '#b0905e');
  art.outline(OUTLINE);
  return art;
}

/** The gift shop: a little building with a green roof and toys in its windows. */
export function paintGiftShop(lines: readonly string[]): PixelBuffer {
  const art = new PixelBuffer(80, 60);
  // Roof.
  for (let y = 0; y < 16; y++) {
    const inset = Math.max(0, 8 - Math.floor(y / 2));
    art.fillRect(inset, y, 80 - 2 * inset, 1, y % 4 === 3 ? '#2f6a4a' : '#3f8a5e');
  }
  art.fillRect(0, 15, 80, 2, '#2a5a3e');
  // Walls.
  art.fillRect(3, 17, 74, 43, '#efe2c4');
  art.fillRect(3, 17, 74, 1, '#fff6e0');
  // Sign.
  art.fillRect(10, 19, 60, 9, RED.base);
  art.fillRect(10, 19, 60, 1, RED.light);
  letterLines(art, lines, 40, 20, 7, '#fff4dc');
  // Windows with plush toys, and the door.
  for (const x of [7, 51]) {
    art.fillRect(x, 31, 22, 18, '#3a5a6e');
    art.fillRect(x + 1, 32, 20, 16, '#7aa8c0');
    art.fillRect(x + 1, 32, 20, 2, '#b8d8e8');
    const toys = ['#c4843c', '#f4f1e6', '#e0703a', '#8a8a92'];
    toys.forEach((color, i) => {
      art.fillEllipse(x + 4 + i * 5, 44, 2.5, 2.5, color);
      art.fillEllipse(x + 4 + i * 5, 40, 2, 2, color);
    });
    art.fillRect(x, 48, 22, 2, WOOD.dark);
  }
  art.fillRect(32, 32, 16, 28, WOOD.dark);
  art.fillRect(33, 33, 14, 27, WOOD.base);
  art.fillRect(34, 34, 12, 10, '#9ac4d8');
  art.set(44, 47, GOLD.base);
  art.fillRect(3, 58, 74, 2, '#c8b490');
  art.outline(OUTLINE);
  return art;
}

/** The entrance arch: stone pillars and a green beam with the zoo's name. */
export function paintZooArch(lines: readonly string[]): PixelBuffer {
  const art = new PixelBuffer(96, 62);
  for (const x of [2, 84]) {
    art.fillRect(x, 14, 10, 48, '#b0a89a');
    for (let y = 18; y < 62; y += 6) art.fillRect(x, y, 10, 1, '#8e867a');
    art.fillRect(x, 14, 10, 1, '#cfc8ba');
    art.fillRect(x - 1, 58, 12, 4, '#8e867a');
  }
  // The beam with its sign panel.
  art.fillRect(0, 8, 96, 18, '#2f6a4a');
  art.fillRect(0, 8, 96, 2, '#4f9a6e');
  art.fillRect(5, 11, ZOO_ARCH_WIDTH + 2, 13, '#f4ecd6');
  letterLines(art, lines, 48, 11, 13, '#2a4a3a');
  // Leaves on top, and a little giraffe peeking over.
  for (let x = 2; x < 94; x += 7)
    art.fillEllipse(x + 2, 7, 4, 3, x % 2 === 0 ? LEAF.base : LEAF.light);
  art.fillRect(74, 0, 2, 6, '#e3b65e');
  art.fillRect(74, 0, 4, 2, '#e3b65e');
  art.set(75, 0, '#a2622c');
  art.set(76, 1, '#1a1010');
  art.outline(OUTLINE);
  return art;
}

/** An acacia: a thin, forked trunk under a wide, flat crown (the savanna). */
export function paintAcacia(): PixelBuffer {
  const art = new PixelBuffer(46, 46);
  line(art, 22, 45, 22, 26, 3, WOOD.dark);
  line(art, 23, 28, 13, 15, 2, WOOD.dark);
  line(art, 23, 28, 33, 14, 2, WOOD.dark);
  line(art, 22, 32, 22, 16, 2, WOOD.dark);
  for (const [cx, cy, rx] of [
    [12, 12, 11],
    [23, 9, 12],
    [34, 12, 11],
  ] as const) {
    art.fillEllipse(cx, cy, rx, 5, (_x, y) =>
      y < cy - 2 ? LEAF.light : y > cy + 2 ? LEAF.dark : LEAF.base,
    );
  }
  art.outline(OUTLINE);
  return art;
}

/** A clump of bamboo (the red pandas' favorite). */
export function paintBamboo(): PixelBuffer {
  const art = new PixelBuffer(20, 38);
  for (const [x, top] of [
    [4, 6],
    [8, 1],
    [12, 4],
    [15, 9],
  ] as const) {
    art.fillRect(x, top, 2, 38 - top, '#7aa83e');
    art.fillRect(x, top, 1, 38 - top, '#9ac85a');
    for (let y = top + 5; y < 38; y += 7) art.fillRect(x, y, 2, 1, '#4e7a2a');
    art.fillRect(x - 3, top + 3, 3, 1, LEAF.base);
    art.fillRect(x + 2, top + 8, 3, 1, LEAF.light);
  }
  art.outline(OUTLINE);
  return art;
}

/** A climbing frame of logs and ropes (primates, red pandas). */
export function paintClimbingFrame(): PixelBuffer {
  const art = new PixelBuffer(34, 36);
  for (const x of [3, 28]) {
    art.fillRect(x, 2, 3, 34, WOOD.dark);
    art.fillRect(x, 2, 1, 34, WOOD.base);
  }
  art.fillRect(1, 10, 32, 3, WOOD.base);
  art.fillRect(1, 10, 32, 1, WOOD.light);
  art.fillRect(6, 20, 22, 2, WOOD.base);
  // Ropes hanging from the beam.
  for (const x of [10, 17, 23]) {
    for (let y = 13; y < 30; y++) art.set(x + Math.round(Math.sin(y / 3) * 0.6), y, '#d8c49a');
  }
  art.outline(OUTLINE);
  return art;
}

// ── The lantern festival by night ───────────────────────────────────────────

/** The festival's gate: red pillars, a tiled roof, its name, and lanterns hanging. */
export function paintLanternGate(lines: readonly string[]): PixelBuffer {
  const art = new PixelBuffer(96, 66);
  for (const x of [6, 84]) {
    art.fillRect(x, 16, 6, 50, RED.base);
    art.fillRect(x, 16, 2, 50, RED.light);
    art.fillRect(x - 2, 62, 10, 4, '#6a5a52');
  }
  // Roof: curved eaves, dark tiles, golden ridge.
  for (let y = 0; y < 10; y++) {
    const inset = Math.round(Math.max(0, 6 - y) * 0.8);
    art.fillRect(inset, y + 2, 96 - 2 * inset, 1, y % 3 === 2 ? '#1f4a4a' : '#2c6464');
  }
  art.fillRect(4, 1, 88, 2, GOLD.base);
  art.fillRect(0, 10, 4, 2, GOLD.base);
  art.fillRect(92, 10, 4, 2, GOLD.base);
  // Beam and the name board.
  art.fillRect(2, 12, 92, 4, RED.dark);
  art.fillRect(14, 15, LANTERN_GATE_WIDTH + 4, 15, RED.deep);
  art.fillRect(15, 16, LANTERN_GATE_WIDTH + 2, 13, RED.base);
  art.fillRect(15, 16, LANTERN_GATE_WIDTH + 2, 1, GOLD.dark);
  letterLines(art, lines, 48, 16, 13, GOLD.light);
  // Lanterns hanging under the beam, on either side of the board.
  for (const x of [10, 86]) roundLantern(art, x, 33, 1);
  for (const x of [22, 36, 60, 74]) roundLantern(art, x, 34, 1);
  art.outline(OUTLINE);
  return art;
}

/** A guardian lion lantern, sitting up on its pedestal. */
export function paintLionLantern(): PixelBuffer {
  const art = new PixelBuffer(30, 34);
  art.fillRect(3, 27, 24, 7, '#8a2a22');
  art.fillRect(3, 27, 24, 1, GOLD.base);
  art.fillEllipse(15, 19, 9, 9, GOLD.base);
  art.fillEllipse(13, 21, 5, 6, GOLD.light);
  // Head with its curly red mane.
  art.fillEllipse(17, 8, 8, 7, RED.base);
  for (const [x, y] of [
    [10, 4],
    [12, 1],
    [17, 0],
    [22, 2],
    [24, 7],
    [23, 12],
  ] as const) {
    art.fillEllipse(x, y + 1, 2, 2, RED.light);
  }
  art.fillEllipse(18, 9, 5, 4.5, GOLD.light);
  art.fillRect(15, 7, 2, 2, '#1a1010');
  art.fillRect(20, 7, 2, 2, '#1a1010');
  art.fillRect(16, 11, 5, 2, RED.dark);
  // A paw on a ball.
  art.fillEllipse(23, 24, 3.5, 3.5, RED.base);
  art.fillEllipse(23, 22, 2.5, 1.5, GOLD.light);
  art.outline(OUTLINE);
  return art;
}

/** The great dragon lantern: a long, winding green-and-gold body held up on poles. */
export function paintDragonLantern(): PixelBuffer {
  const art = new PixelBuffer(128, 56);
  // Poles.
  for (const x of [24, 56, 88]) art.fillRect(x, 30, 2, 26, '#3a2a22');
  // The body: a wave from the tail (left) to the head (right), thick in the middle.
  const top = (x: number): number => 26 - Math.sin((x / 128) * Math.PI * 2.4) * 10;
  for (let x = 6; x < 104; x++) {
    const thick = 3 + Math.min(x - 6, 104 - x, 30) / 6;
    const y = top(x);
    for (let dy = -thick; dy <= thick; dy++) {
      const shade = dy < -thick / 3 ? '#7ad86a' : dy > thick / 3 ? '#2e8a4a' : '#4ab85a';
      art.set(x, Math.round(y + dy), shade);
    }
    // Golden belly scales and a spiky red crest.
    art.set(x, Math.round(y + thick), GOLD.base);
    if (x % 5 === 0) {
      art.set(x, Math.round(y), GOLD.light);
      art.fillRect(x, Math.round(y - thick - 2), 1, 2, RED.base);
    }
  }
  // The tail: a golden flame.
  line(art, 6, top(6), 0, top(6) - 6, 2, GOLD.base);
  line(art, 6, top(6), 1, top(6) + 4, 2, GOLD.light);
  // The head.
  const hx = 106;
  const hy = Math.round(top(104));
  art.fillEllipse(hx + 6, hy, 9, 7, '#4ab85a');
  art.fillEllipse(hx + 12, hy + 3, 7, 4, '#7ad86a');
  art.fillRect(hx + 10, hy + 6, 9, 2, RED.base);
  art.fillEllipse(hx + 6, hy - 2, 2.5, 2.5, '#ffffff');
  art.set(hx + 7, hy - 2, '#1a1010');
  line(art, hx + 2, hy - 6, hx - 4, hy - 16, 2, GOLD.base);
  line(art, hx + 6, hy - 6, hx + 4, hy - 17, 2, GOLD.base);
  line(art, hx + 18, hy + 4, hx + 21, hy + 12, 1, GOLD.light);
  line(art, hx + 16, hy + 2, hx + 21, hy - 4, 1, GOLD.light);
  // A pearl it is chasing.
  art.fillEllipse(124, hy + 14, 3, 3, '#fff4e0');
  art.outline(OUTLINE);
  return art;
}

/** A panda lantern with a stalk of bamboo. */
export function paintPandaLantern(): PixelBuffer {
  const art = new PixelBuffer(28, 28);
  art.fillRect(21, 2, 2, 26, '#9ac85a');
  art.fillRect(23, 6, 3, 1, LEAF.light);
  art.fillEllipse(13, 19, 9, 8, '#f6f4ee');
  art.fillEllipse(6, 23, 3, 4, '#2a2a30');
  art.fillEllipse(20, 23, 3, 4, '#2a2a30');
  art.fillEllipse(18, 16, 2.5, 3, '#2a2a30');
  art.fillEllipse(13, 8, 7, 6, '#f6f4ee');
  art.fillEllipse(7, 3, 2.5, 2.5, '#2a2a30');
  art.fillEllipse(19, 3, 2.5, 2.5, '#2a2a30');
  art.fillEllipse(10.5, 8, 1.8, 2, '#2a2a30');
  art.fillEllipse(15.5, 8, 1.8, 2, '#2a2a30');
  art.set(13, 11, '#2a2a30');
  art.outline(OUTLINE);
  return art;
}

/** A lotus lantern, floating on the water. */
export function paintLotusLantern(): PixelBuffer {
  const art = new PixelBuffer(18, 12);
  art.fillEllipse(9, 10, 8, 2, '#3a8a5a');
  for (const [x, tilt] of [
    [4, -1],
    [14, 1],
    [7, 0],
    [11, 0],
  ] as const) {
    line(art, 9 + tilt, 9, x, 3 + Math.abs(tilt), 2, '#f6a6c8');
  }
  art.fillEllipse(9, 5, 2.5, 3.5, '#ffd0e4');
  art.fillEllipse(9, 8, 3, 1.5, GOLD.light);
  art.outline(OUTLINE);
  return art;
}

/** A lantern post: a dark pole with a curved arm and a red lantern hanging from it. */
export function paintLanternPost(): PixelBuffer {
  const art = new PixelBuffer(16, 44);
  art.fillRect(3, 6, 2, 38, '#2e2a32');
  art.fillRect(2, 41, 4, 3, '#2e2a32');
  art.fillRect(3, 5, 9, 2, '#2e2a32');
  art.set(12, 6, '#2e2a32');
  roundLantern(art, 11, 10, 1);
  art.outline(OUTLINE);
  return art;
}

/** A tree of glowing flowers (hydrangeas) with butterflies, taller than anything near. */
export function paintLanternTree(): PixelBuffer {
  const art = new PixelBuffer(50, 64);
  line(art, 24, 63, 24, 36, 4, '#6a4a3a');
  line(art, 25, 42, 12, 28, 2, '#6a4a3a');
  line(art, 26, 40, 38, 26, 2, '#6a4a3a');
  // Each bloom a ball of little florets (2×2), in its own color with lighter ones.
  const blooms = [
    ['#9a7ae0', '#c8b0ff'],
    ['#6a9ae8', '#a8c8ff'],
    ['#e87ab8', '#ffb0dc'],
  ] as const;
  const floret = (x: number, y: number): number => ((x >> 1) * 7 + (y >> 1) * 13) % 5;
  [
    [12, 22, 9, 0],
    [25, 14, 11, 2],
    [38, 22, 9, 1],
    [18, 32, 7, 2],
    [33, 32, 7, 0],
    [25, 4, 6, 1],
  ].forEach(([cx, cy, r, tone]) => {
    const [base, light] = blooms[tone!]!;
    art.fillEllipse(cx!, cy!, r!, r! * 0.85, (x, y) => {
      const f = floret(x, y);
      if (f === 0 && (x + y) % 2 === 0) return '#ffffff';
      return f < 2 || y < cy! - r! / 3 ? light : base;
    });
  });
  // Butterflies.
  for (const [x, y, color] of [
    [5, 10, '#ffd05a'],
    [44, 8, '#7ae0ff'],
    [41, 38, '#ff8ab0'],
  ] as const) {
    art.fillRect(x - 2, y, 2, 2, color);
    art.fillRect(x + 1, y, 2, 2, color);
    art.set(x, y, '#2a1c18');
    art.set(x, y + 1, '#2a1c18');
  }
  art.outline(OUTLINE);
  return art;
}

/** A tunnel of lights to walk through: an arch strung with glowing flowers. */
export function paintLanternTunnel(): PixelBuffer {
  const art = new PixelBuffer(50, 44);
  const colors = ['#ff9ad0', '#ffd05a', '#8ab8ff', '#a0f0a0', '#ffffff'];
  for (let i = 0; i <= 60; i++) {
    const t = (i / 60) * Math.PI;
    const x = Math.round(25 - Math.cos(t) * 22);
    const y = Math.round(42 - Math.sin(t) * 38);
    art.fillRect(x, y, 3, 3, '#2e3a2e');
    if (i % 3 === 0) art.fillEllipse(x + 1.5, y + 1.5, 2, 2, colors[(i / 3) % colors.length]!);
  }
  art.outline(OUTLINE);
  return art;
}

/** A festival sign: a red board with golden letters, a small lantern at each end. */
export function paintFestivalSign(lines: readonly string[]): PixelBuffer {
  const width = FESTIVAL_SIGN_WIDTH + 10;
  const art = new PixelBuffer(width, 38);
  for (const x of [5, width - 7]) art.fillRect(x, 20, 2, 18, '#2e2a32');
  art.fillRect(1, 2, width - 2, 20, GOLD.dark);
  art.fillRect(2, 3, width - 4, 18, RED.base);
  art.fillRect(2, 3, width - 4, 1, RED.light);
  letterLines(art, lines, width / 2, 3, 18, GOLD.light);
  roundLantern(art, 2, 24, 1);
  roundLantern(art, width - 3, 24, 1);
  art.outline(OUTLINE);
  return art;
}

/** A garland of little lanterns strung across a path (hangs overhead: a decal). */
export function paintLanternGarland(): PixelBuffer {
  const art = new PixelBuffer(48, 14);
  for (let x = 0; x < 48; x++) {
    art.set(x, Math.round(1 + Math.sin((x / 47) * Math.PI) * 4), '#2e2a32');
  }
  for (const [i, x] of [6, 15, 24, 33, 42].entries()) {
    const y = Math.round(2 + Math.sin((x / 47) * Math.PI) * 4);
    art.fillEllipse(x + 0.5, y + 3, 2.5, 2.5, i % 2 === 0 ? RED.base : GOLD.base);
    art.fillRect(x, y + 1, 1, 4, i % 2 === 0 ? RED.light : GOLD.light);
    art.set(x, y + 6, GOLD.dark);
  }
  return art;
}
