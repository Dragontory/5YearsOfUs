import { createRng } from '../utils/random';
import { PixelBuffer } from './pixelBuffer';

/**
 * Furniture, equipment and wall decorations for the indoor tennis club (chapter 1),
 * painted in code. Each painter returns art whose bottom edge stands on the prop's base;
 * see maps/props.ts for footprints and collision.
 */

const OUTLINE = '#22161f';
const WOOD = { light: '#dcae7e', base: '#c48f61', dark: '#a37049', deep: '#7d5236' };
const METAL = { light: '#c4ccd3', base: '#8f979f', dark: '#5b616a', deep: '#3b3f46' };
const POST = { light: '#4b7d66', base: '#2f5d4a', dark: '#244a3b' };
const ROSE = { light: '#ec8aa4', base: '#d9577a', dark: '#b04463' };
const GOLD = { light: '#fff1a8', base: '#f2c14e', dark: '#c9972f' };
const SILVER = { light: '#f4f7f9', base: '#d5dbe0', dark: '#a9b2ba' };
const BALL = { light: '#f4f8b0', base: '#d6e65a', dark: '#aebf3c' };
const CREAM = '#fbf6ec';
const LEAVES = { highlight: '#a9d67a', light: '#7fbd5c', base: '#5d9a49', dark: '#3f7440' };
const POT = { light: '#d98463', base: '#c46a4a', dark: '#a5553a' };

/** Copies the opaque pixels of `source` onto `target` at an offset. */
export function composite(
  target: PixelBuffer,
  source: PixelBuffer,
  offsetX = 0,
  offsetY = 0,
): void {
  for (let y = 0; y < source.height; y++) {
    for (let x = 0; x < source.width; x++) {
      const color = source.get(x, y);
      if (color !== null) target.set(offsetX + x, offsetY + y, color);
    }
  }
}

/** A tennis ball seen from above at 3 px: a little plus, lit from the upper left. */
function smallBall(art: PixelBuffer, x: number, y: number): void {
  art.set(x + 1, y, BALL.light);
  art.set(x, y + 1, BALL.light);
  art.set(x + 1, y + 1, BALL.base);
  art.set(x + 2, y + 1, BALL.dark);
  art.set(x + 1, y + 2, BALL.dark);
}

/** A 4×4 tennis ball. */
export function ball(art: PixelBuffer, x: number, y: number): void {
  const rows = ['.lb.', 'lbbd', 'bbdd', '.dd.'];
  const colors: Record<string, string> = { l: BALL.light, b: BALL.base, d: BALL.dark };
  rows.forEach((row, dy) =>
    [...row].forEach((symbol, dx) => {
      const color = colors[symbol];
      if (color) art.set(x + dx, y + dy, color);
    }),
  );
}

/** Tiny 3×5 numerals for the scoreboard and signs. */
const DIGITS: Readonly<Record<string, readonly string[]>> = {
  '0': ['###', '#.#', '#.#', '#.#', '###'],
  '1': ['.#.', '##.', '.#.', '.#.', '###'],
  '3': ['###', '..#', '.##', '..#', '###'],
  '5': ['###', '#..', '###', '..#', '###'],
};

function digits(art: PixelBuffer, text: string, x: number, y: number, color: string): void {
  [...text].forEach((char, index) => {
    DIGITS[char]?.forEach((row, dy) =>
      [...row].forEach((cell, dx) => {
        if (cell === '#') art.set(x + index * 4 + dx, y + dy, color);
      }),
    );
  });
}

/**
 * The net across a court, posts and all: 10 tiles wide. The mesh is see-through, so a
 * player on the far side shows between its strands.
 */
export function paintNet(): PixelBuffer {
  const width = 164;
  const art = new PixelBuffer(width, 24);
  const left = 7;
  const right = 155;
  const center = (left + right) / 2;
  const tapeY = (x: number): number => {
    const t = (x - center) / (right - left) / 0.5;
    return 7 + Math.round(1 - t * t);
  };
  // Shadow on the floor.
  art.fillRect(left, 21, right - left, 2, '#22161f33');
  // Mesh, then tape and the center strap.
  for (let x = left + 2; x < right; x++) {
    const top = tapeY(x) + 2;
    for (let y = top; y < 20; y++) {
      if ((x + y) % 3 === 0 || (x - y + 300) % 3 === 0) art.set(x, y, '#2a3035d8');
    }
    art.set(x, 20, '#2a3035');
    art.set(x, tapeY(x), CREAM);
    art.set(x, tapeY(x) + 1, '#e2dccf');
  }
  art.fillRect(Math.round(center), tapeY(center) + 2, 2, 18 - tapeY(center), '#e2dccf');
  // Posts, outlined separately so the mesh stays open.
  const posts = new PixelBuffer(width, 24);
  for (const x of [left - 1, right]) {
    posts.fillRect(x, 5, 3, 17, POST.base);
    posts.fillRect(x, 5, 1, 17, POST.light);
    posts.fillRect(x + 2, 5, 1, 17, POST.dark);
    posts.fillRect(x - 1, 4, 5, 1, METAL.light);
  }
  posts.outline(OUTLINE);
  composite(art, posts);
  return art;
}

/** A wooden bench, 2 tiles wide, without its outline (things can be put on it). */
export function benchBase(): PixelBuffer {
  const art = new PixelBuffer(34, 18);
  const slats = [WOOD.light, WOOD.base, WOOD.dark, WOOD.light, WOOD.base, WOOD.dark];
  slats.forEach((color, index) => art.fillRect(1, 4 + index, 32, 1, color));
  art.fillRect(1, 10, 32, 2, WOOD.deep);
  for (const x of [3, 29]) {
    art.fillRect(x, 12, 2, 4, METAL.deep);
    art.set(x, 12, METAL.dark);
  }
  return art;
}

/** A courtside bench, 2 tiles wide. */
export function paintBench(): PixelBuffer {
  const art = benchBase();
  art.outline(OUTLINE);
  return art;
}

/** The bench with a racket, a folded towel and a water bottle on it. */
export function paintBenchWithRacket(): PixelBuffer {
  const art = benchBase();
  const things = new PixelBuffer(34, 18);
  // Racket lying on the seat: head at the left, grip to the right.
  things.fillEllipse(8, 6, 5, 3, ROSE.base);
  things.fillEllipse(8, 6, 3.6, 1.8, '#f3e9e0');
  for (let x = 6; x <= 10; x += 2) things.fillRect(x, 5, 1, 3, '#d9cfc4');
  things.fillRect(13, 6, 4, 1, ROSE.dark);
  things.fillRect(17, 6, 5, 2, '#3b3540');
  things.set(17, 6, '#5a5260');
  // Folded towel with a stripe.
  things.fillRect(23, 4, 6, 4, CREAM);
  things.fillRect(23, 6, 6, 1, ROSE.light);
  things.fillRect(23, 7, 6, 1, '#e3dccf');
  // Water bottle standing at the end.
  things.fillRect(30, 1, 3, 7, '#7fb8e0');
  things.fillRect(30, 1, 1, 7, '#b5dbf2');
  things.fillRect(30, 0, 3, 1, CREAM);
  composite(art, things);
  art.outline(OUTLINE);
  return art;
}

/** A wire hopper full of practice balls. */
export function paintBallBasket(): PixelBuffer {
  const art = new PixelBuffer(16, 22);
  // Handles folded up at the sides.
  art.fillRect(1, 1, 1, 13, METAL.dark);
  art.fillRect(14, 1, 1, 13, METAL.dark);
  art.fillRect(1, 1, 3, 1, METAL.dark);
  art.fillRect(12, 1, 3, 1, METAL.dark);
  // Balls heaped in the basket.
  for (const [x, y] of [
    [3, 4],
    [6, 3],
    [9, 4],
    [11, 5],
    [4, 6],
    [7, 6],
    [10, 7],
  ] as const) {
    smallBall(art, x, y);
  }
  // The wire cage.
  for (let y = 8; y <= 14; y++) {
    for (let x = 3; x <= 12; x++) {
      const wire = x % 3 === 0 || y === 8 || y === 14;
      art.set(x, y, wire ? METAL.light : (y + x) % 2 === 0 ? BALL.base : BALL.dark);
    }
  }
  // Legs.
  for (let y = 15; y <= 19; y++) {
    art.set(3 - (y > 17 ? 1 : 0), y, METAL.dark);
    art.set(12 + (y > 17 ? 1 : 0), y, METAL.dark);
  }
  art.outline(OUTLINE);
  return art;
}

/** A ball machine on wheels, its hopper heaped with balls. */
export function paintBallMachine(): PixelBuffer {
  const art = new PixelBuffer(22, 24);
  const body = { light: '#7a8fad', base: '#5d7391', dark: '#465a75' };
  // Hopper.
  for (let y = 2; y <= 8; y++) {
    const inset = Math.floor((y - 2) / 3);
    art.fillRect(1 + inset, y, 20 - inset * 2, 1, y === 2 ? body.light : body.dark);
  }
  for (const [x, y] of [
    [4, 2],
    [7, 1],
    [10, 2],
    [13, 1],
    [15, 3],
    [6, 4],
    [11, 4],
  ] as const) {
    smallBall(art, x, y);
  }
  // Body.
  art.fillRect(2, 9, 18, 9, body.base);
  art.fillRect(2, 9, 18, 1, body.light);
  art.fillRect(2, 9, 1, 9, body.light);
  art.fillRect(18, 10, 2, 8, body.dark);
  // Launch tube and a status light.
  art.fillEllipse(10, 13.5, 3, 3, METAL.deep);
  art.fillEllipse(10, 13.5, 1.6, 1.6, '#16121a');
  art.set(16, 11, '#7fd18b');
  // Wheels.
  art.fillEllipse(5, 19.5, 2.5, 2.5, METAL.deep);
  art.fillEllipse(17, 19.5, 2.5, 2.5, METAL.deep);
  art.set(5, 19, METAL.base);
  art.set(17, 19, METAL.base);
  art.outline(OUTLINE);
  return art;
}

/** A tennis bag lying on the floor, two racket grips poking out. */
export function paintRacketBag(): PixelBuffer {
  const art = new PixelBuffer(28, 12);
  art.fillRect(2, 3, 20, 6, ROSE.base);
  art.fillRect(2, 3, 20, 1, ROSE.light);
  art.fillRect(2, 8, 20, 1, ROSE.dark);
  art.fillRect(3, 5, 18, 1, CREAM);
  art.fillEllipse(2.5, 6, 1.5, 3, ROSE.dark);
  art.fillRect(22, 4, 4, 2, '#3b3540');
  art.fillRect(22, 7, 4, 2, '#3b3540');
  art.set(22, 4, '#5a5260');
  art.set(22, 7, '#5a5260');
  art.outline(OUTLINE);
  return art;
}

/** The front desk, 4 tiles wide: a raised counter with a screen, a bell and a plant. */
export function paintReceptionDesk(): PixelBuffer {
  const art = new PixelBuffer(68, 32);
  // Things on the counter (behind its front edge).
  art.fillRect(8, 1, 13, 8, METAL.deep);
  art.fillRect(8, 1, 13, 1, METAL.dark);
  art.fillRect(13, 9, 3, 2, METAL.deep);
  art.fillRect(25, 8, 9, 3, CREAM);
  for (let y = 9; y <= 10; y++) art.fillRect(27, y, 5, 1, '#c9bfae');
  art.fillRect(25, 7, 3, 1, METAL.dark);
  art.fillEllipse(50, 8.5, 3, 2.5, GOLD.base);
  art.set(49, 7, GOLD.light);
  art.fillRect(47, 10, 7, 1, GOLD.dark);
  art.set(50, 5, GOLD.dark);
  art.fillRect(58, 7, 5, 4, POT.base);
  art.fillRect(58, 7, 5, 1, POT.light);
  art.fillEllipse(60.5, 5, 3, 2.5, LEAVES.base);
  art.set(59, 4, LEAVES.light);
  art.set(61, 3, LEAVES.highlight);
  // Counter top and front.
  art.fillRect(1, 11, 66, 1, '#ecc89c');
  art.fillRect(1, 12, 66, 2, '#ddb486');
  art.fillRect(1, 14, 66, 1, WOOD.dark);
  art.fillRect(2, 15, 64, 13, WOOD.base);
  art.fillRect(2, 15, 64, 1, WOOD.light);
  art.fillRect(2, 18, 64, 2, ROSE.base);
  art.fillRect(2, 18, 64, 1, ROSE.light);
  for (const x of [17, 33, 49]) art.fillRect(x, 20, 1, 7, WOOD.dark);
  art.fillRect(2, 27, 64, 2, WOOD.deep);
  art.outline(OUTLINE);
  return art;
}

/** A glass-fronted cabinet of trophies, 2 tiles wide. */
export function paintTrophyCase(): PixelBuffer {
  const art = new PixelBuffer(34, 44);
  art.fillRect(1, 1, 32, 42, WOOD.dark);
  art.fillRect(1, 1, 32, 3, WOOD.base);
  art.fillRect(1, 1, 32, 1, WOOD.light);
  art.fillRect(1, 1, 1, 42, WOOD.base);
  // Glass interior with reflections.
  for (let y = 5; y <= 34; y++) {
    for (let x = 4; x <= 29; x++) {
      const band = (x + y) % 19;
      art.set(x, y, band < 2 ? '#eef8fb' : '#cfe6ee');
    }
  }
  art.fillRect(4, 15, 26, 1, WOOD.base);
  art.fillRect(4, 25, 26, 1, WOOD.base);
  art.fillRect(4, 34, 26, 1, WOOD.base);
  // Top shelf: a cup and a plate.
  cup(art, 9, 7, 7);
  art.fillEllipse(22, 10.5, 3.5, 3.5, SILVER.base);
  art.fillEllipse(22, 10.5, 2, 2, SILVER.light);
  art.set(24, 12, SILVER.dark);
  art.fillRect(21, 14, 3, 1, WOOD.deep);
  // Middle shelf: two medals on ribbons and a small cup.
  for (const [x, ribbon] of [
    [7, ROSE.base],
    [13, '#6f8fd0'],
  ] as const) {
    art.fillRect(x, 17, 2, 4, ribbon);
    art.fillEllipse(x + 1, 22.5, 2, 2, GOLD.base);
    art.set(x, 22, GOLD.light);
  }
  cup(art, 23, 19, 5);
  // Bottom shelf: the big one.
  cup(art, 16, 26, 8);
  // Cupboard below.
  art.fillRect(2, 35, 30, 7, WOOD.base);
  art.fillRect(16, 35, 1, 7, WOOD.deep);
  art.set(14, 38, GOLD.base);
  art.set(18, 38, GOLD.base);
  art.outline(OUTLINE);
  return art;
}

/** A gold cup `height` pixels tall whose bowl is centered on x, from y down. */
function cup(art: PixelBuffer, x: number, y: number, height: number): void {
  const bowl = Math.max(3, Math.round(height * 0.5));
  art.fillEllipse(x + 0.5, y + bowl / 2, 2.5, bowl / 2 + 0.5, GOLD.base);
  art.set(x - 1, y + 1, GOLD.light);
  art.set(x + 2, y + bowl - 1, GOLD.dark);
  art.set(x - 3, y + 1, GOLD.dark);
  art.set(x + 4, y + 1, GOLD.dark);
  art.fillRect(x, y + bowl, 1, height - bowl - 1, GOLD.dark);
  art.fillRect(x - 2, y + height - 1, 5, 1, GOLD.base);
}

/** A drinks machine with a lit window. */
export function paintVendingMachine(): PixelBuffer {
  const art = new PixelBuffer(22, 38);
  const body = { light: '#de6a7d', base: '#c8445c', dark: '#a3344a' };
  art.fillRect(1, 1, 20, 35, body.base);
  art.fillRect(1, 1, 20, 1, body.light);
  art.fillRect(1, 1, 1, 35, body.light);
  art.fillRect(19, 2, 2, 34, body.dark);
  // Window with rows of cans.
  art.fillRect(3, 4, 12, 21, '#fff4d8');
  const cans = ['#e2524f', '#f2c14e', '#7fc47a', '#6f9fd8', '#f09a4d'];
  for (let row = 0; row < 4; row++) {
    const y = 5 + row * 5;
    for (let column = 0; column < 4; column++) {
      const color = cans[(row + column * 2) % cans.length] ?? '#e2524f';
      art.fillRect(4 + column * 3, y, 2, 3, color);
      art.set(4 + column * 3, y, '#ffffff');
    }
    art.fillRect(3, y + 3, 12, 1, '#d9cdb5');
  }
  // Buttons, coin slot and the tray.
  art.fillRect(16, 5, 2, 2, '#8fe39a');
  for (let y = 9; y <= 17; y += 2) art.fillRect(16, y, 2, 1, '#f4e6e9');
  art.fillRect(16, 20, 2, 3, '#3b2f36');
  art.fillRect(3, 27, 12, 4, '#3b2f36');
  art.fillRect(3, 27, 12, 1, body.dark);
  art.fillRect(1, 34, 20, 2, body.dark);
  art.outline(OUTLINE);
  return art;
}

/** A water cooler with a blue bottle. */
export function paintWaterCooler(): PixelBuffer {
  const art = new PixelBuffer(14, 26);
  art.fillEllipse(6.5, 5.5, 4.5, 5, '#9fd0ee');
  art.fillRect(3, 6, 8, 4, '#7fb8e0');
  art.fillRect(4, 2, 1, 6, '#d8f0fb');
  art.fillRect(5, 10, 3, 2, '#7fb8e0');
  art.fillRect(2, 12, 10, 12, '#eef0f2');
  art.fillRect(9, 12, 3, 12, '#cfd5da');
  art.fillRect(2, 12, 10, 1, '#ffffff');
  art.set(4, 15, '#6f9fd8');
  art.set(8, 15, '#e2524f');
  art.fillRect(3, 18, 7, 1, '#a9b2ba');
  art.outline(OUTLINE);
  return art;
}

/** A tall potted plant. */
export function paintPlant(seed = 41): PixelBuffer {
  const rng = createRng(seed);
  const art = new PixelBuffer(18, 28);
  const shade = (x: number, y: number): string => {
    const t = ((x - 9) * 0.55 + (y - 10)) / 8 + (rng() - 0.5) * 0.4;
    if (t < -0.7) return LEAVES.highlight;
    if (t < -0.15) return LEAVES.light;
    if (t < 0.5) return LEAVES.base;
    return LEAVES.dark;
  };
  art.fillEllipse(9, 10, 5, 7, shade);
  art.fillEllipse(4.5, 13, 3.5, 4, shade);
  art.fillEllipse(13.5, 12, 3.5, 4.5, shade);
  art.fillEllipse(8, 4, 3, 3.5, shade);
  art.fillEllipse(12, 5.5, 2.5, 3, shade);
  // Pot.
  art.fillRect(4, 19, 10, 2, POT.light);
  art.fillRect(5, 21, 8, 5, POT.base);
  art.fillRect(11, 21, 2, 5, POT.dark);
  art.fillRect(6, 26, 6, 1, POT.dark);
  art.outline(OUTLINE);
  return art;
}

/** Three viewing seats in a row, seen from behind (they face the courts). */
export function paintChairs(): PixelBuffer {
  const art = new PixelBuffer(50, 20);
  const cushion = { light: '#d97c93', base: '#c8607a', dark: '#a94f67' };
  for (let seat = 0; seat < 3; seat++) {
    const x = 2 + seat * 16;
    art.fillRect(x, 4, 14, 8, cushion.base);
    art.fillRect(x + 1, 3, 12, 1, cushion.base);
    art.fillRect(x + 1, 3, 12, 1, cushion.light);
    art.fillRect(x, 4, 1, 8, cushion.light);
    art.fillRect(x + 12, 4, 2, 8, cushion.dark);
    art.fillRect(x + 1, 12, 12, 1, cushion.dark);
  }
  art.fillRect(1, 13, 48, 2, METAL.dark);
  art.fillRect(1, 13, 48, 1, METAL.base);
  for (const x of [3, 24, 45]) art.fillRect(x, 15, 2, 3, METAL.deep);
  art.outline(OUTLINE);
  return art;
}

/** A high window letting in daylight, 2 tiles wide. */
export function paintWindow(): PixelBuffer {
  const art = new PixelBuffer(34, 24);
  art.fillRect(1, 1, 32, 20, '#e9e3d8');
  for (let y = 3; y <= 18; y++) {
    const t = (y - 3) / 15;
    art.fillRect(3, y, 28, 1, t < 0.35 ? '#d6eef8' : t < 0.7 ? '#bfe2f3' : '#a6d4ec');
  }
  // A cloud and a glint.
  art.fillRect(7, 6, 6, 2, '#ffffff');
  art.fillRect(9, 5, 3, 1, '#ffffff');
  art.fillRect(22, 13, 5, 1, '#ffffff');
  art.fillRect(24, 12, 2, 1, '#ffffff');
  for (let i = 0; i < 4; i++) art.set(5 + i, 16 - i, '#ffffff');
  art.fillRect(16, 3, 2, 16, '#e9e3d8');
  art.fillRect(3, 10, 28, 1, '#e9e3d8');
  art.fillRect(1, 1, 32, 1, '#f8f4ee');
  art.fillRect(0, 20, 34, 2, '#f8f4ee');
  art.fillRect(0, 22, 34, 1, '#c9c1b3');
  art.outline(OUTLINE);
  return art;
}

/** A club pennant with a tennis-ball emblem. */
export function paintBanner(): PixelBuffer {
  const art = new PixelBuffer(28, 28);
  art.fillRect(1, 1, 26, 2, GOLD.dark);
  art.fillRect(1, 1, 26, 1, GOLD.base);
  for (let y = 3; y <= 25; y++) {
    // A V-notch at the bottom.
    const notch = y > 20 ? y - 20 : 0;
    for (let x = 4; x <= 23; x++) {
      const fromCenter = Math.abs(x - 13.5);
      if (notch > 0 && fromCenter < notch * 1.9) continue;
      const border = x <= 5 || x >= 22 || (notch === 0 && y === 3);
      art.set(x, y, border ? CREAM : x > 19 ? ROSE.dark : ROSE.base);
    }
  }
  art.fillEllipse(13.5, 11.5, 5.5, 5.5, CREAM);
  art.fillEllipse(13.5, 11.5, 4.2, 4.2, ROSE.base);
  ball(art, 12, 10);
  art.fillRect(8, 18, 12, 1, CREAM);
  art.outline(OUTLINE);
  return art;
}

/** An unlit scoreboard showing a game in progress. */
export function paintScoreboard(): PixelBuffer {
  const art = new PixelBuffer(34, 20);
  art.fillRect(1, 1, 32, 17, '#5c5560');
  art.fillRect(3, 3, 28, 13, '#26212b');
  digits(art, '15', 5, 5, '#f6a24a');
  art.fillRect(15, 7, 3, 1, '#f6a24a');
  digits(art, '30', 21, 5, '#f6a24a');
  for (const x of [8, 11, 14]) art.set(x, 12, '#7fd18b');
  for (const x of [20, 23, 26]) art.set(x, 12, x === 20 ? '#7fd18b' : '#3d3a42');
  art.fillRect(1, 1, 32, 1, '#7b737f');
  art.outline(OUTLINE);
  return art;
}

/** A round wall clock. */
export function paintClock(): PixelBuffer {
  const art = new PixelBuffer(16, 16);
  art.fillEllipse(8, 8, 7, 7, METAL.deep);
  art.fillEllipse(8, 8, 5.6, 5.6, CREAM);
  for (const [x, y] of [
    [7, 3],
    [12, 7],
    [7, 12],
    [3, 7],
  ] as const) {
    art.set(x, y, METAL.dark);
  }
  // Ten past ten.
  art.set(7, 6, OUTLINE);
  art.set(6, 5, OUTLINE);
  art.set(8, 6, OUTLINE);
  art.set(9, 5, OUTLINE);
  art.set(10, 4, OUTLINE);
  art.set(7, 7, ROSE.dark);
  art.outline(OUTLINE);
  return art;
}

/** A framed picture on the wall (the chapter's wall photo). */
export function paintPhotoFrame(): PixelBuffer {
  const art = new PixelBuffer(16, 18);
  art.fillRect(1, 1, 14, 16, WOOD.deep);
  art.fillRect(1, 1, 14, 1, WOOD.base);
  art.fillRect(1, 1, 1, 16, WOOD.base);
  art.fillRect(3, 3, 10, 12, CREAM);
  art.fillRect(4, 4, 8, 6, '#bfe1f2');
  art.fillRect(4, 10, 8, 4, '#5784bf');
  art.fillRect(4, 11, 8, 1, '#f4f1ea');
  art.fillRect(7, 10, 1, 4, '#f4f1ea');
  // A little heart in the sky.
  art.set(6, 5, ROSE.base);
  art.set(8, 5, ROSE.base);
  art.fillRect(6, 6, 3, 1, ROSE.base);
  art.set(7, 7, ROSE.base);
  art.outline(OUTLINE);
  return art;
}

/** A small plaque beside the court door. */
export function paintCourtSign(): PixelBuffer {
  const art = new PixelBuffer(16, 12);
  art.fillRect(1, 1, 14, 10, POST.light);
  art.fillRect(2, 2, 12, 8, POST.base);
  digits(art, '1', 4, 3, CREAM);
  smallBall(art, 9, 4);
  art.outline(OUTLINE);
  return art;
}

/** A cork board of club notices. */
export function paintNoticeBoard(): PixelBuffer {
  const rng = createRng(51);
  const art = new PixelBuffer(30, 22);
  art.fillRect(1, 1, 28, 19, WOOD.deep);
  art.fillRect(1, 1, 28, 1, WOOD.base);
  art.fillRect(3, 3, 24, 15, '#c99a66');
  for (let i = 0; i < 30; i++) {
    art.set(3 + Math.floor(rng() * 24), 3 + Math.floor(rng() * 15), '#b38452');
  }
  const notes: ReadonlyArray<[number, number, number, number, string, string]> = [
    [5, 4, 7, 9, CREAM, ROSE.base],
    [14, 5, 6, 7, '#f6d3dc', GOLD.base],
    [21, 4, 5, 6, '#cfe3f6', '#e2524f'],
    [15, 13, 9, 4, '#fff1b8', ROSE.base],
  ];
  for (const [x, y, w, h, paper, pin] of notes) {
    art.fillRect(x, y, w, h, paper);
    for (let line = y + 2; line < y + h - 1; line += 2) {
      art.fillRect(x + 1, line, Math.max(1, w - 2 - (line % 3)), 1, '#a99c8f');
    }
    art.set(x + Math.floor(w / 2), y, pin);
  }
  art.outline(OUTLINE);
  return art;
}

/** The frame of the doorway onto the courts: two jambs around a 2-tile opening. */
export function paintDoorway(): PixelBuffer {
  const art = new PixelBuffer(38, 32);
  for (const x of [1, 33]) {
    art.fillRect(x, 0, 4, 32, METAL.dark);
    art.fillRect(x, 0, 1, 32, METAL.light);
    art.fillRect(x + 3, 0, 1, 32, METAL.deep);
  }
  return art;
}
