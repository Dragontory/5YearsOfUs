import { createRng, randomInt } from '../utils/random';
import { benchBase, composite } from './clubProps';
import { PixelBuffer } from './pixelBuffer';
import { drawTextCentered, textWidth } from './pixelFont';

/**
 * Furniture, equipment and winter decorations for the indoor ice rink (chapter 2),
 * painted in code. Each painter returns art whose bottom edge stands on the prop's base;
 * see maps/props.ts for footprints and collision.
 */

const OUTLINE = '#22161f';
const WOOD = { light: '#dcae7e', base: '#c48f61', dark: '#a37049', deep: '#7d5236' };
const BLUE = { light: '#6b9bd8', base: '#3c6fb5', dark: '#2a528d', deep: '#1f3d6b' };
const RED = { light: '#ec7b72', base: '#d1463f', dark: '#a83530' };
const WHITE = { light: '#fbf8f3', base: '#ece6dc', shade: '#d3cabd' };
const PINE = {
  highlight: '#8fca7a',
  light: '#5fa05a',
  base: '#3f7f4a',
  dark: '#2c5e3b',
  deep: '#1f4530',
};
const GOLD = { light: '#fff1a8', base: '#f2c14e', dark: '#c9972f' };
const METAL = { light: '#c4ccd3', base: '#8f979f', dark: '#5b616a', deep: '#3b3f46' };
const BLADE = '#9aa5b1';
const BULBS = ['#ff8a7a', '#ffd36b', '#8fe08a', '#7fc4ff', '#e3a6ff'];
const SKY = { light: '#cfe7f7', base: '#a9d2ee', dark: '#86b9de' };
const SNOW = { light: '#ffffff', base: '#eef4f8', shade: '#cfdbe6' };

/** Draws rows of symbols with a color per symbol ('.' is left empty). */
function grid(
  art: PixelBuffer,
  x: number,
  y: number,
  rows: readonly string[],
  colors: Readonly<Record<string, string>>,
): void {
  rows.forEach((row, dy) =>
    [...row].forEach((symbol, dx) => {
      const color = colors[symbol];
      if (color) art.set(x + dx, y + dy, color);
    }),
  );
}

/** A skate seen from the side, toe to the right (8 × 9). */
const SKATE_SIDE = [
  '.ww.....',
  '.wwl....',
  '.wwl....',
  '.wwww...',
  '.wwwwww.',
  '.wwwwwww',
  '.ssssss.',
  '..h..h..',
  'bbbbbbbb',
];

function skate(art: PixelBuffer, x: number, y: number, boot: string, shade: string): void {
  grid(art, x, y, SKATE_SIDE, { w: boot, l: METAL.light, s: shade, h: METAL.dark, b: BLADE });
}

/** A pair of skates side by side: the far one a little behind and darker. */
function skatePair(art: PixelBuffer, x: number, y: number, boot: string, shade: string): void {
  skate(art, x + 3, y, shade, shade);
  skate(art, x, y + 1, boot, shade);
}

/** A small skate icon (7 × 6) for signs. */
function skateIcon(art: PixelBuffer, x: number, y: number, color: string): void {
  grid(art, x, y, ['.##....', '.##....', '.####..', '######.', '.......', '#######'], {
    '#': color,
  });
}

/** The skate rental counter, 4 tiles wide, with skates set out on top. */
export function paintRentalCounter(): PixelBuffer {
  const art = new PixelBuffer(68, 36);
  skatePair(art, 5, 4, WHITE.base, WHITE.shade);
  skatePair(art, 50, 4, '#4a3a33', '#36291f');
  // A service bell and a card of skate sizes.
  art.fillEllipse(31, 11, 3, 2.5, GOLD.base);
  art.set(30, 10, GOLD.light);
  art.fillRect(28, 13, 7, 1, GOLD.dark);
  art.set(31, 8, GOLD.dark);
  art.fillRect(38, 4, 8, 9, WHITE.light);
  for (let y = 6; y <= 11; y += 2) art.fillRect(39, y, 6, 1, METAL.base);
  art.fillRect(38, 13, 8, 1, WHITE.shade);
  // Counter top and front.
  art.fillRect(1, 14, 66, 1, '#ecc89c');
  art.fillRect(1, 15, 66, 2, '#ddb486');
  art.fillRect(1, 17, 66, 1, WOOD.dark);
  art.fillRect(2, 18, 64, 14, WOOD.base);
  art.fillRect(2, 18, 64, 1, WOOD.light);
  art.fillRect(2, 20, 64, 3, BLUE.base);
  art.fillRect(2, 20, 64, 1, BLUE.light);
  for (const x of [18, 50]) art.fillRect(x, 23, 1, 8, WOOD.dark);
  // The sign: a skate on a white plate.
  art.fillRect(27, 23, 14, 8, WHITE.light);
  art.fillRect(27, 30, 14, 1, WHITE.shade);
  skateIcon(art, 30, 24, BLUE.base);
  art.fillRect(2, 32, 64, 2, WOOD.deep);
  art.outline(OUTLINE);
  return art;
}

/** Cubbies of rental skates behind the counter, 3 tiles wide. */
export function paintSkateShelves(): PixelBuffer {
  const art = new PixelBuffer(52, 46);
  art.fillRect(1, 1, 50, 43, WOOD.dark);
  art.fillRect(1, 1, 50, 2, WOOD.light);
  const boots = [
    [WHITE.base, WHITE.shade],
    ['#4a3a33', '#36291f'],
    ['#33384a', '#262a38'],
    [WHITE.base, WHITE.shade],
    ['#33384a', '#262a38'],
    [WHITE.base, WHITE.shade],
    ['#4a3a33', '#36291f'],
    [WHITE.base, WHITE.shade],
    ['#33384a', '#262a38'],
  ] as const;
  for (let row = 0; row < 3; row++) {
    for (let column = 0; column < 3; column++) {
      const x = 3 + column * 16;
      const y = 4 + row * 13;
      art.fillRect(x, y, 14, 11, WOOD.deep);
      art.fillRect(x, y, 14, 1, '#6a4530');
      const [boot, shade] = boots[row * 3 + column] ?? boots[0];
      // A pair from the front: two boots, blades beneath.
      for (const bx of [x + 3, x + 8]) {
        art.fillRect(bx, y + 3, 3, 6, boot);
        art.fillRect(bx + 2, y + 3, 1, 6, shade);
        art.set(bx + 1, y + 4, METAL.light);
        art.set(bx + 1, y + 6, METAL.light);
        art.fillRect(bx, y + 9, 3, 1, BLADE);
      }
      // The shelf below the cubby.
      art.fillRect(x - 1, y + 11, 16, 1, WOOD.light);
    }
  }
  art.fillRect(1, 43, 50, 1, WOOD.deep);
  art.outline(OUTLINE);
  return art;
}

/** A bench with a pair of white skates tied together and red mittens on it. */
export function paintBenchWithSkates(): PixelBuffer {
  const art = benchBase();
  const things = new PixelBuffer(34, 18);
  skatePair(things, 5, 0, WHITE.light, WHITE.shade);
  // The laces tying them together, trailing over the seat.
  things.set(15, 2, METAL.light);
  things.set(16, 3, METAL.light);
  things.set(17, 4, METAL.light);
  // Mittens.
  things.fillRect(21, 5, 4, 4, RED.base);
  things.fillRect(21, 5, 4, 1, RED.light);
  things.set(25, 6, RED.base);
  things.fillRect(26, 6, 4, 3, RED.dark);
  things.fillRect(26, 6, 4, 1, RED.base);
  things.fillRect(21, 8, 4, 1, WHITE.base);
  composite(art, things);
  art.outline(OUTLINE);
  return art;
}

/** A row of three lockers, 2 tiles wide. */
export function paintLockers(): PixelBuffer {
  const art = new PixelBuffer(34, 44);
  art.fillRect(1, 1, 32, 2, METAL.light);
  for (let i = 0; i < 3; i++) {
    const x = 1 + i * 11;
    const width = i === 2 ? 10 : 11;
    art.fillRect(x, 3, width, 38, BLUE.base);
    art.fillRect(x, 3, 1, 38, BLUE.light);
    art.fillRect(x + width - 1, 3, 1, 38, BLUE.dark);
    for (let y = 6; y <= 10; y += 2) art.fillRect(x + 2, y, width - 4, 1, BLUE.deep);
    art.fillRect(x + width - 4, 20, 2, 4, METAL.light);
    art.set(x + width - 4, 23, METAL.dark);
    art.fillRect(x + 3, 14, 4, 2, WHITE.base);
  }
  art.fillRect(1, 41, 32, 2, METAL.deep);
  art.outline(OUTLINE);
  return art;
}

/** A decorated evergreen with lights, baubles and a star, 2 tiles wide. */
export function paintWinterTree(): PixelBuffer {
  const art = new PixelBuffer(36, 60);
  const cx = 18;
  // Tiers of branches, widest at the bottom.
  const tiers = [
    { top: 6, bottom: 20, half: 8 },
    { top: 15, bottom: 33, half: 12 },
    { top: 26, bottom: 46, half: 16 },
  ];
  for (const tier of tiers) {
    for (let y = tier.top; y <= tier.bottom; y++) {
      const half = Math.round(((y - tier.top + 1) / (tier.bottom - tier.top + 1)) * tier.half);
      art.fillRect(cx - half, y, half * 2, 1, PINE.base);
      // Lit on the left, shaded on the right, darker underneath each tier.
      art.fillRect(cx - half, y, Math.max(1, Math.floor(half / 2)), 1, PINE.light);
      art.fillRect(
        cx + half - Math.max(1, Math.floor(half / 3)),
        y,
        Math.max(1, Math.floor(half / 3)),
        1,
        PINE.dark,
      );
    }
    art.fillRect(cx - tier.half, tier.bottom, tier.half * 2, 1, PINE.deep);
    // Needle tips along the hem.
    for (let x = cx - tier.half + 1; x < cx + tier.half; x += 3)
      art.set(x, tier.bottom + 1, PINE.dark);
  }
  art.set(cx - 2, 9, PINE.highlight);
  art.set(cx - 6, 21, PINE.highlight);
  art.set(cx - 9, 34, PINE.highlight);
  // A garland of lights draped in swags.
  const rng = createRng(17);
  for (const [y0, from, to] of [
    [14, -5, 5],
    [25, -9, 9],
    [38, -13, 13],
  ] as const) {
    for (let x = from; x <= to; x++) {
      const y = y0 + Math.round(((x - from) / (to - from)) * 4);
      if ((x - from) % 3 === 0)
        art.set(cx + x, y, BULBS[randomInt(rng, 0, BULBS.length)] ?? GOLD.base);
    }
  }
  // Baubles.
  for (const [x, y, color] of [
    [cx - 3, 18, RED.base],
    [cx + 4, 30, '#7fc4ff'],
    [cx - 7, 31, GOLD.base],
    [cx + 9, 43, RED.base],
    [cx - 2, 42, '#e3a6ff'],
    [cx - 12, 44, '#7fc4ff'],
  ] as const) {
    art.fillRect(x, y, 2, 2, color);
    art.set(x, y, WHITE.light);
  }
  // The star.
  grid(art, cx - 3, 0, ['...#...', '..###..', '#######', '.#####.', '.##.##.', '#.....#'], {
    '#': GOLD.base,
  });
  art.set(cx - 1, 2, GOLD.light);
  // Trunk, stand and two presents.
  art.fillRect(cx - 2, 47, 4, 4, WOOD.deep);
  art.fillRect(cx - 6, 51, 12, 6, RED.dark);
  art.fillRect(cx - 6, 51, 12, 1, RED.base);
  art.fillRect(cx - 15, 51, 8, 7, BLUE.base);
  art.fillRect(cx - 15, 51, 8, 1, BLUE.light);
  art.fillRect(cx - 12, 51, 2, 7, GOLD.base);
  art.fillRect(cx + 8, 53, 7, 5, WHITE.base);
  art.fillRect(cx + 8, 55, 7, 1, RED.base);
  art.fillRect(cx + 11, 53, 1, 5, RED.base);
  art.outline(OUTLINE);
  return art;
}

/** A photo spot: a painted winter scene in a frame on legs, 2 tiles wide. */
export function paintPhotoSpot(): PixelBuffer {
  const art = new PixelBuffer(34, 46);
  // The frame.
  art.fillRect(1, 4, 32, 30, WHITE.base);
  art.fillRect(1, 4, 32, 1, WHITE.light);
  // The scene: sky, a hill of snow, a little pine and falling snowflakes.
  const scene = new PixelBuffer(34, 46);
  scene.fillRect(4, 7, 26, 24, SKY.base);
  scene.fillRect(4, 7, 26, 6, SKY.light);
  scene.fillEllipse(27, 34, 12, 8, SNOW.shade);
  scene.fillEllipse(11, 35, 15, 9, SNOW.base);
  // Only what shows through the frame's opening.
  for (let y = 7; y < 31; y++) {
    for (let x = 4; x < 30; x++) art.set(x, y, scene.get(x, y));
  }
  grid(art, 21, 15, ['..#..', '.###.', '..#..', '.###.', '#####', '..#..'], { '#': PINE.base });
  for (const [x, y] of [
    [7, 10],
    [13, 14],
    [26, 9],
    [9, 19],
    [17, 11],
  ] as const) {
    art.set(x, y, SNOW.light);
  }
  art.fillRect(1, 31, 32, 3, WHITE.base);
  art.fillRect(1, 33, 32, 1, WHITE.shade);
  // Snowflakes on the frame's corners and a garland along the top.
  for (const [x, y] of [
    [2, 5],
    [29, 5],
  ] as const) {
    grid(art, x, y, ['.#.', '###', '.#.'], { '#': SKY.dark });
  }
  for (let x = 1; x < 33; x++) art.set(x, 3 + ((x >> 2) % 2), PINE.base);
  for (let x = 3; x < 33; x += 6) art.set(x, 2, RED.base);
  // Legs.
  for (const x of [5, 27]) {
    art.fillRect(x, 34, 2, 10, WOOD.dark);
    art.set(x, 34, WOOD.light);
  }
  art.outline(OUTLINE);
  return art;
}

/** A hot cocoa stand with a striped awning, 3 tiles wide. */
export function paintCocoaStand(): PixelBuffer {
  const art = new PixelBuffer(52, 46);
  // Awning, scalloped at the front.
  for (let x = 1; x < 51; x++) {
    const stripe = Math.floor((x - 1) / 5) % 2 === 0 ? RED.base : WHITE.light;
    art.fillRect(x, 1, 1, 8, stripe);
    if (x % 5 !== 0) art.set(x, 9, stripe);
  }
  art.fillRect(1, 1, 50, 1, RED.light);
  // Posts.
  for (const x of [3, 47]) art.fillRect(x, 9, 2, 14, WOOD.dark);
  // Behind the counter: a big dispenser and a menu with a mug on it.
  art.fillRect(8, 11, 9, 12, METAL.base);
  art.fillRect(8, 11, 2, 12, METAL.light);
  art.fillRect(10, 19, 3, 2, METAL.deep);
  art.fillRect(30, 11, 14, 10, '#2f3a33');
  art.fillRect(30, 11, 14, 1, '#4a5a4f');
  grid(art, 33, 13, ['#####..', '#####.#', '######.', '#####..', '.###...'], { '#': '#f0e3cd' });
  // Steam.
  for (const [x, y] of [
    [11, 8],
    [12, 6],
    [11, 4],
  ] as const) {
    art.set(x, y, '#ffffff');
  }
  // Counter with mugs on it.
  art.fillRect(1, 23, 50, 1, '#ecc89c');
  art.fillRect(1, 24, 50, 2, '#ddb486');
  art.fillRect(1, 26, 50, 1, WOOD.dark);
  for (const [x, color] of [
    [20, RED.base],
    [26, WHITE.base],
    [32, BLUE.base],
  ] as const) {
    art.fillRect(x, 19, 4, 4, color);
    art.set(x + 4, 20, color);
    art.set(x + 4, 21, color);
    art.fillRect(x, 19, 4, 1, '#6b3f2a');
  }
  art.fillRect(2, 27, 48, 15, WOOD.base);
  art.fillRect(2, 27, 48, 1, WOOD.light);
  for (let x = 2; x < 50; x += 6) art.fillRect(x, 28, 1, 14, WOOD.dark);
  art.fillRect(2, 42, 48, 2, WOOD.deep);
  art.outline(OUTLINE);
  return art;
}

/** A penguin skating aid for beginners to hold on to. */
export function paintSkateAid(): PixelBuffer {
  const art = new PixelBuffer(18, 26);
  // The handle bar.
  art.fillRect(2, 1, 14, 2, METAL.light);
  art.fillRect(2, 1, 2, 9, METAL.base);
  art.fillRect(14, 1, 2, 9, METAL.base);
  // The penguin.
  art.fillEllipse(9, 10, 4.5, 4, '#2b2d3a');
  art.fillEllipse(9, 17, 6, 6.5, '#2b2d3a');
  art.fillEllipse(9.5, 18, 3.8, 5, WHITE.light);
  art.fillRect(7, 9, 1, 1, WHITE.light);
  art.fillRect(11, 9, 1, 1, WHITE.light);
  art.fillRect(8, 11, 3, 1, '#f2a33a');
  art.set(5, 6, '#43465a');
  // Feet on a little runner.
  art.fillRect(6, 22, 3, 1, '#f2a33a');
  art.fillRect(10, 22, 3, 1, '#f2a33a');
  art.fillRect(2, 23, 14, 2, BLUE.base);
  art.fillRect(2, 23, 14, 1, BLUE.light);
  art.outline(OUTLINE);
  return art;
}

/** The ice resurfacer, parked, 3 tiles wide. */
export function paintResurfacer(): PixelBuffer {
  const art = new PixelBuffer(52, 38);
  // The box at the back (holds the shaved snow).
  art.fillRect(20, 3, 30, 22, BLUE.base);
  art.fillRect(20, 3, 30, 2, BLUE.light);
  art.fillRect(48, 5, 2, 20, BLUE.dark);
  art.fillRect(24, 9, 22, 9, WHITE.base);
  art.fillRect(24, 9, 22, 1, WHITE.light);
  for (let x = 26; x < 45; x += 4) art.fillRect(x, 12, 2, 3, BLUE.light);
  // The driver's seat and steering wheel at the front.
  art.fillRect(4, 14, 17, 11, WHITE.base);
  art.fillRect(4, 14, 17, 1, WHITE.light);
  art.fillRect(10, 7, 7, 8, '#33384a');
  art.fillRect(10, 7, 7, 1, '#4a5066');
  art.fillRect(3, 9, 6, 2, '#2b2d3a');
  art.fillRect(5, 11, 1, 4, METAL.dark);
  // A light on the roof bar.
  art.fillRect(32, 1, 4, 2, '#f2a33a');
  // Body skirt and wheels.
  art.fillRect(2, 25, 48, 5, BLUE.dark);
  art.fillRect(2, 25, 48, 1, BLUE.base);
  for (const x of [10, 38]) {
    art.fillEllipse(x, 31, 5, 5, '#23242c');
    art.fillEllipse(x, 31, 2, 2, METAL.base);
  }
  // The conditioner that smooths the ice, trailing behind.
  art.fillRect(44, 30, 7, 5, METAL.base);
  art.fillRect(44, 30, 7, 1, METAL.light);
  art.outline(OUTLINE);
  return art;
}

/** Three tiers of aluminum bleachers, 4 tiles wide. */
export function paintBleachers(): PixelBuffer {
  const art = new PixelBuffer(66, 36);
  for (let tier = 0; tier < 3; tier++) {
    const y = 2 + tier * 10;
    // Seat plank, then the riser below it.
    art.fillRect(1, y, 64, 3, METAL.light);
    art.fillRect(1, y, 64, 1, '#e2e7eb');
    art.fillRect(1, y + 3, 64, 1, METAL.dark);
    art.fillRect(1, y + 4, 64, 6, '#6d747d');
    for (let x = 4; x < 64; x += 12) art.fillRect(x, y + 4, 1, 6, METAL.deep);
  }
  art.fillRect(1, 32, 64, 2, METAL.deep);
  art.outline(OUTLINE);
  return art;
}

/** A felt snowman decoration with a scarf and hat. */
export function paintSnowman(): PixelBuffer {
  const art = new PixelBuffer(20, 32);
  art.fillEllipse(10, 24, 7, 6.5, SNOW.base);
  art.fillEllipse(10, 14, 5, 4.5, SNOW.base);
  art.fillEllipse(10, 7, 4, 3.5, SNOW.base);
  // Shading on the right of each ball.
  art.fillEllipse(12.5, 25, 4, 5, SNOW.shade);
  art.fillEllipse(11.5, 24, 5, 5.5, SNOW.base);
  art.set(6, 21, SNOW.light);
  art.set(8, 12, SNOW.light);
  // Hat, eyes, carrot nose, scarf, buttons and stick arms.
  art.fillRect(6, 3, 8, 1, '#2b2d3a');
  art.fillRect(7, 0, 6, 3, '#2b2d3a');
  art.fillRect(7, 2, 6, 1, RED.base);
  art.set(8, 6, '#2b2d3a');
  art.set(11, 6, '#2b2d3a');
  art.fillRect(10, 8, 3, 1, '#f2a33a');
  art.fillRect(6, 10, 9, 2, RED.base);
  art.fillRect(12, 12, 2, 4, RED.base);
  art.fillRect(6, 10, 9, 1, RED.light);
  art.set(10, 14, '#2b2d3a');
  art.set(10, 16, '#2b2d3a');
  art.set(10, 22, '#2b2d3a');
  for (let i = 0; i < 4; i++) {
    art.set(4 - i, 13 - i, WOOD.deep);
    art.set(15 + i, 13 - i, WOOD.deep);
  }
  art.outline(OUTLINE);
  return art;
}

/** A small sign on the boards beside the gate: a skate on a white plate. */
export function paintRinkSign(): PixelBuffer {
  const art = new PixelBuffer(16, 11);
  art.fillRect(1, 1, 14, 9, BLUE.base);
  art.fillRect(2, 2, 12, 7, WHITE.light);
  skateIcon(art, 4, 2, BLUE.dark);
  art.outline(OUTLINE);
  return art;
}

/** Colored lights on a drooping wire, 3 tiles wide, hung on a wall. */
export function paintStringLights(): PixelBuffer {
  const art = new PixelBuffer(48, 12);
  const sag = (x: number): number => 2 + Math.round(5 * Math.sin((Math.PI * (x % 24)) / 24));
  for (let x = 0; x < 48; x++) art.set(x, sag(x), '#3b3540');
  for (let x = 2, i = 0; x < 48; x += 4, i++) {
    const y = sag(x) + 1;
    const color = BULBS[i % BULBS.length] ?? GOLD.base;
    art.fillRect(x, y, 2, 3, color);
    art.set(x, y, WHITE.light);
  }
  return art;
}

/** Bunting of white flags with blue snowflakes, 3 tiles wide, hung on a wall. */
export function paintSnowflakeBanner(): PixelBuffer {
  const art = new PixelBuffer(48, 14);
  for (let x = 0; x < 48; x++)
    art.set(x, 1 + Math.round(2 * Math.sin((Math.PI * x) / 48)), '#3b3540');
  for (let flag = 0; flag < 5; flag++) {
    const x = 2 + flag * 9;
    const top = 2 + Math.round(2 * Math.sin((Math.PI * (x + 3)) / 48));
    for (let row = 0; row < 9; row++) {
      const half = Math.round(3 * (1 - row / 8));
      art.fillRect(
        x + 3 - half,
        top + row,
        half * 2 + 1,
        1,
        flag % 2 === 0 ? WHITE.light : SKY.light,
      );
    }
    grid(art, x + 2, top + 1, ['#.#', '.#.', '#.#'], { '#': BLUE.base });
  }
  return art;
}

/** A pine wreath with a red bow, hung on a wall. */
export function paintWreath(): PixelBuffer {
  const art = new PixelBuffer(16, 16);
  art.fillEllipse(8, 8, 7, 7, PINE.base);
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      const d = Math.hypot(x + 0.5 - 8, y + 0.5 - 8);
      if (d < 3.6) art.set(x, y, null);
      else if (d < 7 && x + y < 11) art.set(x, y, PINE.light);
    }
  }
  for (const [x, y] of [
    [3, 6],
    [12, 9],
    [6, 12],
    [11, 3],
  ] as const) {
    art.set(x, y, RED.base);
  }
  grid(art, 5, 11, ['##.##', '.###.', '#.#.#'], { '#': RED.base });
  art.outline(OUTLINE);
  return art;
}

// ── The Thornton Park Ice Arena's signs and banners ────────────────────────────

const NAVY = { light: '#3f5a8f', base: '#26375f', dark: '#1a2644' };
const LED = { red: '#ff5a4a', amber: '#ffc04a', off: '#3a2a2a' };

/** The arena's name over the ice, 4 tiles wide, hung on the far wall. */
export function paintArenaSign(): PixelBuffer {
  const art = new PixelBuffer(64, 20);
  art.fillRect(1, 1, 62, 18, WHITE.light);
  art.fillRect(2, 2, 60, 16, NAVY.base);
  art.fillRect(2, 2, 60, 1, NAVY.light);
  drawTextCentered(art, 'THORNTON PARK', 32, 4, WHITE.light);
  // "ICE ARENA" between two red stripes, with a skate blade under it.
  const words = 'ICE ARENA';
  const half = Math.ceil(textWidth(words) / 2) + 3;
  drawTextCentered(art, words, 32, 11, WHITE.light);
  art.fillRect(5, 13, 32 - half - 5, 1, RED.base);
  art.fillRect(32 + half, 13, 32 - half - 5, 1, RED.base);
  art.outline(OUTLINE);
  return art;
}

/** A hanging team banner, 2 tiles wide (its cloth a little wider), with a notched bottom. */
function teamBanner(
  lines: readonly string[],
  cloth: string,
  trim: string,
  ink: string,
): PixelBuffer {
  const width = 36;
  const middle = width / 2;
  const height = 9 + lines.length * 6;
  const art = new PixelBuffer(width, height + 4);
  // The pole it hangs from.
  art.fillRect(1, 0, width - 2, 2, METAL.dark);
  art.fillRect(1, 0, width - 2, 1, METAL.light);
  art.fillRect(2, 2, width - 4, height, cloth);
  art.fillRect(2, 2, 1, height, trim);
  art.fillRect(width - 3, 2, 1, height, trim);
  // Notched (swallowtail) bottom edge.
  for (let x = 2; x < width - 2; x++) {
    const notch = Math.max(0, 3 - Math.abs(x + 0.5 - middle));
    art.fillRect(x, height + 2, 1, Math.round(3 - notch), cloth);
  }
  lines.forEach((line, i) => drawTextCentered(art, line, middle, 4 + i * 6, ink));
  art.fillRect(5, 4 + lines.length * 6, width - 10, 1, trim);
  art.outline(OUTLINE);
  return art;
}

/** The Shaker hockey banner, in red and white. */
export function paintHockeyBanner(): PixelBuffer {
  return teamBanner(['SHAKER', 'HOCKEY'], RED.base, WHITE.light, WHITE.light);
}

/** The Shaker figure skating banner, in navy and white. */
export function paintSkatingBanner(): PixelBuffer {
  return teamBanner(['SHAKER', 'FIGURE', 'SKATING'], NAVY.base, WHITE.shade, WHITE.light);
}

/** A hockey scoreboard (clock, home, guest, period), 3 tiles wide, hung on the far wall. */
export function paintHockeyScoreboard(): PixelBuffer {
  const art = new PixelBuffer(52, 32);
  const panel = '#151116';
  art.fillRect(1, 1, 50, 30, '#2b2530');
  art.fillRect(1, 1, 50, 1, '#4a4250');
  // The game clock across the top.
  art.fillRect(16, 3, 20, 7, panel);
  drawTextCentered(art, '20:00', 26, 4, LED.amber);
  // Home on the left and guest on the right, each over its score; the period between.
  drawTextCentered(art, 'HOME', 11, 12, WHITE.light);
  drawTextCentered(art, 'GUEST', 41, 12, WHITE.light);
  for (const middle of [11, 41]) {
    art.fillRect(middle - 5, 18, 11, 10, panel);
    drawTextCentered(art, '0', middle + 0.5, 20, LED.red);
  }
  drawTextCentered(art, 'PER', 26, 16, WHITE.shade);
  art.fillRect(23, 22, 7, 7, panel);
  drawTextCentered(art, '1', 26.5, 23, LED.amber);
  art.fillRect(1, 30, 50, 1, RED.base);
  art.outline(OUTLINE);
  return art;
}

/** A sandwich board in the lobby announcing the Friday night skate, 2 tiles wide. */
export function paintSkateNightSign(): PixelBuffer {
  const art = new PixelBuffer(34, 30);
  // Legs of the A-frame.
  art.fillRect(4, 20, 2, 9, WOOD.dark);
  art.fillRect(28, 20, 2, 9, WOOD.dark);
  art.fillRect(2, 1, 30, 22, WOOD.base);
  art.fillRect(2, 1, 30, 1, WOOD.light);
  art.fillRect(4, 3, 26, 18, WHITE.light);
  drawTextCentered(art, 'FRIDAY', 17, 4, RED.base);
  drawTextCentered(art, 'NIGHT', 17, 10, NAVY.base);
  drawTextCentered(art, 'SKATE', 17, 16, NAVY.base);
  art.outline(OUTLINE);
  return art;
}
