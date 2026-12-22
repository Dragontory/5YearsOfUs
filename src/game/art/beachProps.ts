import { createRng } from '../utils/random';
import { PixelBuffer } from './pixelBuffer';
import { FONT_HEIGHT, drawTextCentered } from './pixelFont';

/**
 * Newport Beach (chapter 9), painted in code: the things of a California beach at the
 * foot of a pier (umbrellas, chairs, a sandcastle, seashells, towels), a fishing dory
 * pulled up on the sand and the stall where the catch is sold, a volleyball net, beach
 * cruisers, the little building at the end of the pier and the cottages along the
 * boardwalk. Original pixel art; light from the upper left, as everywhere.
 */

const OUTLINE = '#23181f';
const WOOD = { light: '#cfa97f', base: '#ab835b', dark: '#80603f', deep: '#5e432c' };
const SAND = { light: '#f6e3b8', base: '#e8cd9a', dark: '#caa874', deep: '#a9895b' };
const WHITE = { light: '#fffdf6', base: '#f1ece0', dark: '#d6cdbb' };
const CORAL = { light: '#f69a86', base: '#e8705f', dark: '#c24f42' };
const SKY = { light: '#a6d8ec', base: '#6db7d6', dark: '#4a8fb3' };
const NAVY = { light: '#3f6aa0', base: '#2b4f80', dark: '#1d3860' };
const SUN = { light: '#f9d06a', base: '#f0b93a', dark: '#c98f22' };
const TEAL = { light: '#6fcbc4', base: '#36a39d', dark: '#237873' };
const ROOF = { light: '#d9735a', base: '#b9533e', dark: '#8c3c2d' };
const SHINGLE = { light: '#9aa3b0', base: '#7c8594', dark: '#5e6675' };
const GLASS = { dark: '#2d4357', base: '#4c6b82', light: '#88abc1', shine: '#d4ebf3' };
const STEEL = { light: '#d3d8dd', base: '#a3aab3', dark: '#6f7680' };

/** How wide the pier building's sign may be (pixels). Tests keep the art in step. */
export const PIER_SHACK_SIGN_WIDTH = 44;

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

/** A window: a white frame, glass with a pale shine in its top corner. */
function window(art: PixelBuffer, x: number, y: number, w: number, h: number): void {
  art.fillRect(x - 1, y - 1, w + 2, h + 2, WHITE.light);
  art.fillRect(x, y, w, h, GLASS.base);
  art.fillRect(x, y + h - 2, w, 2, GLASS.dark);
  art.fillRect(x, y, 2, 1, GLASS.shine);
  art.fillRect(x, y, 1, 2, GLASS.light);
  if (w >= 6) art.fillRect(x + Math.floor(w / 2), y, 1, h, WHITE.light);
}

// ── On the sand ─────────────────────────────────────────────────────────────

/** A beach umbrella striped coral and white, on a white pole. 2 tiles. */
export function paintBeachUmbrella(): PixelBuffer {
  const art = new PixelBuffer(36, 46);
  const ground = 45;
  const cx = 18;
  // The pole, leaning a touch, and the knob on top.
  art.fillRect(cx - 1, 12, 2, ground - 12 + 1, WHITE.dark);
  art.fillRect(cx - 1, 12, 1, ground - 12 + 1, WHITE.light);
  // The canopy: a low dome, its stripes fanning out from the top.
  for (let y = 2; y <= 15; y++) {
    const t = (y - 2) / 13;
    const half = Math.round(3 + 14.5 * Math.sqrt(t));
    for (let x = cx - half; x < cx + half; x++) {
      const angle = Math.atan2(x + 0.5 - cx, (y - 1) * 2.2);
      const stripe = Math.floor((angle + Math.PI / 2) / (Math.PI / 7)) % 2 === 0;
      const base = stripe ? CORAL : WHITE;
      const color = y >= 14 ? base.dark : x < cx - half + 3 && y > 4 ? base.light : base.base;
      art.set(x, y, color);
    }
  }
  // Scallops along the hem.
  for (let x = cx - 17; x < cx + 17; x += 4) art.fillRect(x + 1, 16, 2, 1, CORAL.dark);
  art.fillRect(cx - 1, 0, 2, 2, WHITE.light);
  art.outline(OUTLINE);
  return art;
}

/** Two low beach chairs side by side, one striped blue, one coral. 2 tiles. */
export function paintBeachChairs(): PixelBuffer {
  const art = new PixelBuffer(34, 22);
  const ground = 21;
  for (const [index, cloth] of [NAVY, CORAL].entries()) {
    const x = 2 + index * 17;
    // The frame: legs, armrests.
    art.fillRect(x, 12, 1, ground - 12 + 1, WOOD.dark);
    art.fillRect(x + 13, 12, 1, ground - 12 + 1, WOOD.dark);
    art.fillRect(x + 2, 15, 1, ground - 15 + 1, WOOD.base);
    art.fillRect(x + 11, 15, 1, ground - 15 + 1, WOOD.base);
    // The back, leaning back, and the seat.
    for (let y = 2; y < 13; y++) {
      for (let dx = 1; dx < 13; dx++) {
        art.set(x + dx, y, (dx + 1) % 4 < 2 ? cloth.base : WHITE.base);
      }
    }
    art.fillRect(x + 1, 2, 12, 1, cloth.light);
    art.fillRect(x + 1, 13, 12, 3, cloth.dark);
    art.fillRect(x, 11, 14, 1, WOOD.light);
  }
  art.outline(OUTLINE);
  return art;
}

/** A sandcastle: a keep with two towers, a doorway and a little flag. 1 tile. */
export function paintSandcastle(): PixelBuffer {
  const art = new PixelBuffer(22, 22);
  const ground = 21;
  // The mound it stands on.
  art.fillEllipse(11, ground - 1, 10.5, 3, SAND.dark);
  art.fillEllipse(11, ground - 2, 9.5, 2, SAND.base);
  // The towers either side and the keep between.
  for (const x of [2, 15]) {
    art.fillRect(x, 9, 5, ground - 11, SAND.base);
    art.fillRect(x, 9, 1, ground - 11, SAND.light);
    for (let dx = 0; dx < 5; dx += 2) art.fillRect(x + dx, 7, 1, 2, SAND.base);
  }
  art.fillRect(6, 6, 10, ground - 8, SAND.base);
  art.fillRect(6, 6, 1, ground - 8, SAND.light);
  art.fillRect(15, 6, 1, ground - 8, SAND.dark);
  for (let dx = 0; dx < 10; dx += 3) art.fillRect(6 + dx, 4, 2, 2, SAND.base);
  // A doorway and windows.
  art.fillRect(9, ground - 7, 4, 5, SAND.deep);
  art.fillRect(10, ground - 8, 2, 1, SAND.deep);
  art.fillRect(8, 9, 1, 2, SAND.deep);
  art.fillRect(13, 9, 1, 2, SAND.deep);
  // The flag: a twig and a scrap of coral.
  art.fillRect(10, 0, 1, 5, WOOD.dark);
  art.fillRect(11, 0, 3, 2, CORAL.base);
  art.outline(OUTLINE);
  return art;
}

/** A big scallop shell, peach and pink, lying in the sand. 1 tile. */
export function paintSeashell(): PixelBuffer {
  const art = new PixelBuffer(14, 11);
  const cx = 7;
  const hinge = 9;
  for (let y = 0; y <= hinge; y++) {
    for (let x = 0; x < 14; x++) {
      const dx = x + 0.5 - cx;
      const dy = hinge - y + 0.5;
      const r = Math.hypot(dx * 0.85, dy);
      if (r > 7.2) continue;
      const rib = Math.floor((Math.atan2(dx, dy) + Math.PI / 2) / (Math.PI / 9)) % 2 === 0;
      art.set(x, y, r > 6.2 ? '#e08a84' : rib ? '#f7c6a6' : '#f0a690');
    }
  }
  // The hinge's two little ears.
  art.fillRect(cx - 3, hinge, 6, 2, '#e9a08c');
  art.fillRect(cx - 1, hinge - 1, 2, 1, '#fde2cc');
  art.outline(OUTLINE);
  return art;
}

/**
 * A wooden fishing dory pulled up on the sand, as the dory fishermen keep them at the
 * foot of the pier: a white hull with a blue band and red bottom, its bow to the right,
 * oars laid across. 3 tiles.
 */
export function paintDory(): PixelBuffer {
  const art = new PixelBuffer(54, 24);
  const ground = 23;
  const left = 3;
  const right = 50;
  for (let x = left; x <= right; x++) {
    const u = (x - left) / (right - left);
    const gunwale = 8 - Math.round(4 * u ** 3);
    const keel = ground - 2 - Math.round(9 * u ** 4);
    // Inside the boat, seen from above.
    const inside = Math.max(1, Math.round(4 - 2.5 * Math.abs(u - 0.45)));
    art.fillRect(x, gunwale, 1, inside, (x - left) % 12 < 2 ? WOOD.light : WOOD.dark);
    art.set(x, gunwale, WOOD.light);
    // The hull: a blue band under the rail, white, then the red bottom.
    for (let y = gunwale + inside; y <= keel; y++) {
      const fromRail = y - (gunwale + inside);
      const toKeel = keel - y;
      art.set(x, y, fromRail < 2 ? NAVY.base : toKeel < 2 ? '#a8443a' : WHITE.base);
    }
  }
  // The transom and the stem.
  art.fillRect(left, 8, 1, ground - 10 - 8 + 1, WHITE.dark);
  art.fillRect(right, 4, 1, 7, WOOD.dark);
  // Two oars across the thwarts.
  line(art, 12, 5, 40, 11, WOOD.light);
  line(art, 14, 11, 44, 6, WOOD.base);
  art.fillRect(38, 10, 5, 2, WOOD.light);
  art.fillRect(43, 5, 5, 2, WOOD.base);
  // A shadow on the sand under the bow.
  art.fillRect(left + 2, ground, right - left - 6, 1, SAND.deep);
  art.outline(OUTLINE);
  return art;
}

/**
 * The fishermen's stall by the pier: a wooden counter with fish laid out on ice under a
 * striped canopy, and a little hanging sign. 3 tiles.
 */
export function paintFishMarket(): PixelBuffer {
  const art = new PixelBuffer(50, 46);
  const ground = 45;
  // Posts.
  for (const x of [3, 45]) {
    art.fillRect(x, 10, 2, ground - 10 + 1, WOOD.dark);
    art.fillRect(x, 10, 1, ground - 10 + 1, WOOD.base);
  }
  // The counter: boards across, a top lit along its front edge.
  art.fillRect(2, 30, 46, ground - 30 + 1, WOOD.base);
  for (let y = 33; y < ground; y += 4) art.fillRect(2, y, 46, 1, WOOD.dark);
  art.fillRect(2, 27, 46, 3, WOOD.light);
  // Fish on ice.
  art.fillRect(4, 24, 42, 4, WHITE.light);
  art.fillRect(4, 27, 42, 1, '#cfe6ee');
  const fish = ['#a9b6c2', '#e3a9a0', '#c1ccd5', '#9fb0bf', '#e8b8a8'];
  for (let i = 0; i < 6; i++) {
    const x = 6 + i * 7;
    const color = fish[i % fish.length]!;
    art.fillRect(x, 24 + (i % 2), 5, 2, color);
    art.set(x + 5, 24 + (i % 2), color);
    art.set(x + 6, 23 + (i % 2), color);
    art.set(x + 6, 25 + (i % 2), color);
    art.set(x + 1, 24 + (i % 2), OUTLINE);
  }
  // The canopy: blue and white stripes, a scalloped edge.
  for (let y = 2; y < 12; y++) {
    for (let x = 0; x < 50; x++) {
      const stripe = Math.floor(x / 5) % 2 === 0;
      art.set(x, y, y >= 10 ? (stripe ? SKY.dark : WHITE.dark) : stripe ? SKY.base : WHITE.base);
    }
  }
  art.fillRect(0, 2, 50, 1, WHITE.light);
  for (let x = 0; x < 50; x += 5)
    art.fillRect(x + 1, 12, 3, 1, x % 10 === 0 ? SKY.dark : WHITE.dark);
  // The sign hanging under the canopy.
  art.fillRect(16, 13, 18, 1, WOOD.deep);
  art.fillRect(15, 14, 20, 8, WHITE.light);
  art.fillRect(15, 21, 20, 1, WHITE.dark);
  drawTextCentered(art, 'FISH', 25, 15, NAVY.dark);
  art.outline(OUTLINE);
  return art;
}

/** A volleyball net on two posts, a ball in the sand by one of them. 5 tiles. */
export function paintVolleyballNet(): PixelBuffer {
  const art = new PixelBuffer(80, 36);
  const ground = 35;
  for (const x of [2, 76]) {
    art.fillRect(x, 3, 2, ground - 3 + 1, STEEL.base);
    art.fillRect(x, 3, 1, ground - 3 + 1, STEEL.light);
  }
  // The net: a mesh you can see through, white bands top and bottom.
  for (let y = 7; y < 18; y++) {
    for (let x = 4; x < 76; x++) {
      if ((x - 4) % 3 === 0 || (y - 7) % 3 === 0) art.set(x, y, '#e7e4dc');
    }
  }
  art.fillRect(4, 6, 72, 2, WHITE.light);
  art.fillRect(4, 18, 72, 1, WHITE.dark);
  // Guy ropes and the ball.
  line(art, 2, 4, 0, ground, STEEL.dark);
  line(art, 77, 4, 79, ground, STEEL.dark);
  art.fillEllipse(62, ground - 3, 3, 3, WHITE.light);
  art.fillRect(60, ground - 4, 5, 1, SUN.base);
  art.fillRect(62, ground - 6, 1, 6, SKY.base);
  art.outline(OUTLINE);
  return art;
}

/** Two beach cruisers parked side by side, seen from the side, baskets on front. 3 tiles. */
export function paintBeachCruisers(): PixelBuffer {
  const art = new PixelBuffer(52, 20);
  const ground = 19;
  for (const [index, frame] of ['#7fd1b9', '#f2a7b5'].entries()) {
    const x = 2 + index * 25;
    const hub = ground - 5;
    // Wheels: dark tires round pale hubs.
    for (const cx of [x + 5, x + 19]) {
      for (let dy = -5; dy <= 5; dy++) {
        for (let dx = -5; dx <= 5; dx++) {
          const d = Math.hypot(dx, dy);
          if (d <= 5.2 && d > 3.6) art.set(cx + dx, hub + dy, '#2a2630');
          else if (d <= 3.6 && (dx === 0 || dy === 0)) art.set(cx + dx, hub + dy, STEEL.base);
        }
      }
      art.set(cx, hub, STEEL.light);
    }
    // The frame: a cruiser's swooping tubes, the fork and the chain stay.
    line(art, x + 5, hub, x + 11, hub, frame, 1);
    line(art, x + 5, hub, x + 9, hub - 8, frame, 1);
    line(art, x + 11, hub, x + 9, hub - 8, frame, 1);
    line(art, x + 9, hub - 6, x + 17, hub - 8, frame, 1);
    line(art, x + 11, hub, x + 17, hub - 8, frame, 1);
    line(art, x + 17, hub - 9, x + 19, hub, STEEL.dark, 1);
    // The seat, the handlebars swept back, and the basket in front.
    art.fillRect(x + 7, hub - 10, 4, 2, '#4a3a32');
    line(art, x + 17, hub - 9, x + 15, hub - 12, STEEL.dark, 1);
    art.fillRect(x + 13, hub - 12, 3, 1, STEEL.dark);
    art.fillRect(x + 18, hub - 12, 5, 4, WOOD.base);
    art.fillRect(x + 18, hub - 12, 5, 1, WOOD.light);
    art.set(x + 20, hub - 10, WOOD.dark);
  }
  art.outline(OUTLINE);
  return art;
}

/** A coin-operated viewer on a post, for looking out to sea. 1 tile. */
export function paintTowerViewer(): PixelBuffer {
  const art = new PixelBuffer(16, 28);
  const ground = 27;
  // The post and its foot.
  art.fillRect(7, 12, 2, ground - 12, STEEL.dark);
  art.fillRect(7, 12, 1, ground - 12, STEEL.base);
  art.fillRect(4, ground - 1, 8, 2, STEEL.dark);
  // The head: a box with two eyepieces, the coin slot on its side.
  art.fillRect(2, 3, 12, 9, TEAL.base);
  art.fillRect(2, 3, 12, 1, TEAL.light);
  art.fillRect(2, 3, 1, 9, TEAL.light);
  art.fillRect(2, 11, 12, 1, TEAL.dark);
  for (const x of [3, 9]) {
    art.fillRect(x, 1, 4, 3, STEEL.dark);
    art.fillRect(x + 1, 1, 2, 1, GLASS.light);
  }
  art.fillRect(6, 6, 4, 3, STEEL.light);
  art.fillRect(7, 7, 2, 1, OUTLINE);
  art.outline(OUTLINE);
  return art;
}

// ── Buildings ───────────────────────────────────────────────────────────────

/**
 * The little building at the end of the pier: white clapboard under a red hipped roof,
 * windows all round, a sign over the door. 5 tiles wide, 2 deep.
 */
export function paintPierShack(lines: readonly string[]): PixelBuffer {
  const art = new PixelBuffer(78, 58);
  const ground = 57;
  // The walls, with clapboard lines.
  art.fillRect(4, 24, 70, ground - 24 + 1, WHITE.base);
  for (let y = 27; y < ground; y += 3) art.fillRect(4, y, 70, 1, WHITE.dark);
  art.fillRect(4, 24, 2, ground - 24 + 1, WHITE.light);
  art.fillRect(72, 24, 2, ground - 24 + 1, WHITE.dark);
  // The roof: a hip, darker toward its ridge's far side.
  for (let y = 4; y < 24; y++) {
    const inset = Math.round((24 - y) * 0.9);
    for (let x = inset; x < 78 - inset; x++) {
      const color =
        y === 23
          ? ROOF.dark
          : x < inset + 3
            ? ROOF.light
            : (y - 4) % 4 === 3
              ? ROOF.dark
              : ROOF.base;
      art.set(x, y, color);
    }
  }
  art.fillRect(22, 3, 34, 1, ROOF.light);
  // Windows either side and a door.
  window(art, 10, 34, 12, 10);
  window(art, 56, 34, 12, 10);
  art.fillRect(32, 36, 14, ground - 36 + 1, TEAL.base);
  art.fillRect(32, 36, 14, 1, TEAL.light);
  art.fillRect(34, 39, 10, 7, GLASS.base);
  art.fillRect(34, 39, 2, 1, GLASS.shine);
  art.set(43, 48, SUN.light);
  // The sign over the door.
  const width = PIER_SHACK_SIGN_WIDTH + 6;
  const left = 39 - width / 2;
  art.fillRect(left, 26, width, 9, NAVY.base);
  art.fillRect(left, 26, width, 1, NAVY.light);
  const total = lines.length * FONT_HEIGHT;
  lines.forEach((text, i) =>
    drawTextCentered(
      art,
      text,
      39,
      28 + i * (FONT_HEIGHT + 2) - (total - FONT_HEIGHT) / 2,
      WHITE.light,
    ),
  );
  art.outline(OUTLINE);
  return art;
}

/** The colors of the cottages along the boardwalk. */
export const COTTAGE_COLORS = {
  blue: { light: '#b4dcef', base: '#8cc5e0', dark: '#6aa4c2' },
  yellow: { light: '#fbe7a8', base: '#f2d482', dark: '#d4b35e' },
  mint: { light: '#c7ecd6', base: '#a2d9bb', dark: '#7bb898' },
  pink: { light: '#fad3cb', base: '#f2b1a6', dark: '#d78f84' },
} as const;
export type CottageColor = keyof typeof COTTAGE_COLORS;

/**
 * A two-story beach cottage facing the boardwalk: painted siding, white trim, a gable
 * with a round window, a balcony upstairs and a porch below. 5 tiles wide, 3 deep.
 */
export function paintBeachCottage(color: CottageColor): PixelBuffer {
  const siding = COTTAGE_COLORS[color];
  const art = new PixelBuffer(80, 72);
  const ground = 71;
  const wallTop = 26;
  // The walls, with siding lines.
  art.fillRect(5, wallTop, 70, ground - wallTop + 1, siding.base);
  for (let y = wallTop + 2; y < ground; y += 3) art.fillRect(5, y, 70, 1, siding.dark);
  art.fillRect(5, wallTop, 2, ground - wallTop + 1, siding.light);
  art.fillRect(73, wallTop, 2, ground - wallTop + 1, siding.dark);
  // The gable: a triangle of siding under shingled eaves.
  for (let y = 4; y < wallTop; y++) {
    const half = Math.round(((y - 3) / (wallTop - 3)) * 37);
    for (let x = 40 - half; x < 40 + half; x++) {
      const edge = x < 40 - half + 4 || x >= 40 + half - 4;
      const color = edge
        ? x < 40
          ? SHINGLE.light
          : SHINGLE.dark
        : (y - 4) % 3 === 2
          ? siding.dark
          : siding.base;
      art.set(x, y, color);
    }
  }
  art.fillRect(1, wallTop - 1, 78, 2, SHINGLE.base);
  art.fillRect(1, wallTop - 1, 78, 1, SHINGLE.light);
  // The round window in the gable.
  art.fillEllipse(40, 15, 4, 4, WHITE.light);
  art.fillEllipse(40, 15, 3, 3, GLASS.base);
  art.fillRect(38, 13, 2, 1, GLASS.shine);
  // Upstairs: two windows, a balcony across.
  window(art, 14, 31, 12, 9);
  window(art, 54, 31, 12, 9);
  window(art, 34, 30, 12, 11);
  art.fillRect(8, 41, 64, 2, WHITE.light);
  art.fillRect(8, 46, 64, 1, WHITE.base);
  for (let x = 8; x < 72; x += 4) art.fillRect(x, 43, 1, 3, WHITE.base);
  art.fillRect(8, 47, 64, 1, siding.dark);
  // Downstairs: a door in the middle, windows either side, a porch rail and posts.
  art.fillRect(35, 52, 10, ground - 52 + 1, WHITE.light);
  art.fillRect(36, 53, 8, ground - 53, TEAL.base);
  art.fillRect(37, 55, 6, 5, GLASS.base);
  art.fillRect(37, 55, 2, 1, GLASS.shine);
  art.set(42, 64, SUN.light);
  window(art, 13, 54, 13, 9);
  window(art, 54, 54, 13, 9);
  for (const x of [7, 30, 49, 72]) art.fillRect(x, 48, 2, ground - 48 + 1, WHITE.light);
  art.fillRect(7, 65, 24, 1, WHITE.light);
  art.fillRect(49, 65, 25, 1, WHITE.light);
  for (let x = 9; x < 30; x += 3) art.fillRect(x, 66, 1, ground - 66, WHITE.base);
  for (let x = 51; x < 72; x += 3) art.fillRect(x, 66, 1, ground - 66, WHITE.base);
  // The step up to the door.
  art.fillRect(33, ground - 1, 14, 2, WHITE.dark);
  art.outline(OUTLINE);
  return art;
}

// ── On the ground (decals) ──────────────────────────────────────────────────

/** A beach towel spread on the sand, two tiles long: coral and white stripes, a fringe. */
export function paintBeachTowel(): PixelBuffer {
  return towel([CORAL.base, WHITE.light, CORAL.base, SUN.light], CORAL.dark);
}

/** Another towel: teal, with a band of yellow. */
export function paintBeachTowelBlue(): PixelBuffer {
  return towel([TEAL.base, TEAL.base, SUN.base, TEAL.base], TEAL.dark);
}

function towel(stripes: readonly string[], shade: string): PixelBuffer {
  const art = new PixelBuffer(32, 16);
  for (let x = 2; x < 30; x++) {
    const stripe = stripes[Math.floor((x - 2) / 4) % stripes.length]!;
    art.fillRect(x, 2, 1, 11, stripe);
    art.set(x, 12, shade);
  }
  // The fringe at each end.
  for (let y = 3; y < 13; y += 2) {
    art.set(1, y, WHITE.base);
    art.set(30, y, WHITE.base);
  }
  // A crease, and a shadow along its lower edge.
  art.fillRect(16, 2, 1, 10, shade);
  art.fillRect(2, 13, 28, 1, SAND.dark);
  return art;
}

/** A few small shells scattered in the sand. 1 tile. */
export function paintShells(): PixelBuffer {
  const art = new PixelBuffer(16, 16);
  const shells: readonly [number, number, string, string][] = [
    [3, 4, '#f7c6a6', '#d98c7c'],
    [11, 7, '#fbf1e2', '#cdb7a0'],
    [6, 12, '#f3b0b8', '#c9808c'],
  ];
  for (const [x, y, light, dark] of shells) {
    art.fillRect(x, y, 3, 2, light);
    art.set(x + 1, y - 1, light);
    art.fillRect(x, y + 2, 3, 1, dark);
  }
  art.set(13, 13, '#e8dccb');
  art.set(14, 13, '#bfae98');
  return art;
}

/** Footprints across the sand, left foot and right, heading up and to the right. 1 tile. */
export function paintFootprints(): PixelBuffer {
  const art = new PixelBuffer(16, 16);
  const rng = createRng(77);
  const prints: readonly [number, number][] = [
    [2, 12],
    [6, 9],
    [9, 5],
    [13, 2],
  ];
  for (const [x, y] of prints) {
    art.fillRect(x, y, 2, 3, SAND.dark);
    art.set(x, y, SAND.deep);
    if (rng() < 0.5) art.set(x + 1, y + 2, SAND.deep);
  }
  return art;
}
