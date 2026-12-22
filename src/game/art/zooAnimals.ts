import type { AnimalKind } from '../maps/animals';
import { PixelBuffer } from './pixelBuffer';

/**
 * Zoo animals as sprite sheets, drawn in code: three frames each (standing, mid-step,
 * and doing their thing: grazing, sitting up, a trunk raised), side by side. All face
 * right; the game mirrors them to face left. Feet rest on the bottom row of the frame.
 */

export const ANIMAL_POSES = ['stand', 'step', 'act'] as const;
export type AnimalPose = (typeof ANIMAL_POSES)[number];

export const ANIMAL_FRAMES: Readonly<Record<AnimalKind, { width: number; height: number }>> = {
  giraffe: { width: 32, height: 46 },
  zebra: { width: 28, height: 26 },
  elephant: { width: 42, height: 32 },
  kangaroo: { width: 22, height: 28 },
  lemur: { width: 24, height: 22 },
  gorilla: { width: 26, height: 24 },
  'red-panda': { width: 24, height: 18 },
  tiger: { width: 36, height: 20 },
  flamingo: { width: 16, height: 30 },
  penguin: { width: 14, height: 18 },
  'lion-dancers': { width: 38, height: 30 },
  'sea-lion': { width: 34, height: 18 },
};

const OUTLINE = '#2a1c18';

/** A thick line from (x0, y0) to (x1, y1), `size` pixels square at every step. */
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

/** A leg from its top down to the ground, the foot `swing` pixels forward or back. */
function leg(
  art: PixelBuffer,
  x: number,
  top: number,
  bottom: number,
  width: number,
  color: string,
  swing: number,
  foot?: string,
): void {
  const length = bottom - top;
  for (let i = 0; i <= length; i++) {
    const dx = Math.round((swing * i) / Math.max(1, length));
    art.fillRect(x + dx, top + i, width, 1, foot && i >= length - 1 ? foot : color);
  }
}

/** Recolors pixels of `from` where `where` says so (spots, stripes). */
function pattern(
  art: PixelBuffer,
  from: string,
  to: string,
  where: (x: number, y: number) => boolean,
): void {
  for (let y = 0; y < art.height; y++) {
    for (let x = 0; x < art.width; x++)
      if (art.get(x, y) === from && where(x, y)) art.set(x, y, to);
  }
}

/** Swings for four legs: standing, or mid-stride (diagonal pairs forward and back). */
function swings(pose: AnimalPose, amount: number): readonly number[] {
  return pose === 'step' ? [amount, -amount, -amount, amount] : [0, 0, 0, 0];
}

function giraffe(pose: AnimalPose): PixelBuffer {
  const art = new PixelBuffer(32, 46);
  const coat = '#e3b65e';
  const belly = '#f3dca4';
  const ground = 45;
  const s = swings(pose, 2);
  [5, 8, 15, 18].forEach((x, i) => leg(art, x, 24, ground, 2, coat, s[i]!, '#4a3020'));
  // Tail with a tuft.
  line(art, 3, 19, 1, 27, 1, coat);
  art.fillRect(0, 27, 2, 3, '#5a3a1c');
  art.fillEllipse(12, 21, 9, 5, coat);
  art.fillRect(6, 24, 12, 1, belly);
  // The long neck, and the head: browsing up high, or bowed low.
  const head = pose === 'act' ? { x: 25, y: 13 } : { x: 23, y: 4 };
  for (let i = 0; i <= 16; i++) {
    const t = i / 16;
    const x = Math.round(17 + (head.x - 2 - 17) * t);
    const y = Math.round(20 + (head.y + 3 - 20) * t);
    art.fillRect(x, y, 4, 2, coat);
    art.set(x, y, '#9a5a2a');
  }
  art.fillRect(head.x - 1, head.y, 6, 4, coat);
  art.fillRect(head.x + 4, head.y + 1, 3, 3, '#d9a65a');
  art.set(head.x + 6, head.y + 2, '#5a3a1c');
  art.set(head.x + 2, head.y + 1, '#1a1010');
  art.fillRect(head.x, head.y - 2, 1, 2, '#6a4422');
  art.fillRect(head.x + 2, head.y - 2, 1, 2, '#6a4422');
  art.set(head.x - 2, head.y + 1, '#d9a65a');
  // Patchy spots over the coat, with pale lines between them.
  pattern(
    art,
    coat,
    '#a2622c',
    (x, y) => x % 4 !== 0 && y % 4 !== 1 && ((x >> 2) * 7 + (y >> 2) * 3) % 3 !== 0,
  );
  art.outline(OUTLINE);
  return art;
}

function zebra(pose: AnimalPose): PixelBuffer {
  const art = new PixelBuffer(28, 26);
  const white = '#f2efe8';
  const black = '#26222a';
  const ground = 25;
  const s = swings(pose, 2);
  [5, 8, 15, 18].forEach((x, i) => leg(art, x, 14, ground, 2, white, s[i]!, black));
  line(art, 3, 10, 1, 16, 1, white);
  art.fillRect(0, 16, 2, 2, black);
  art.fillEllipse(12, 12, 8, 4.5, white);
  const grazing = pose === 'act';
  // Neck with a short upright mane, and the head (down at the grass when grazing).
  const head = grazing ? { x: 21, y: 18 } : { x: 21, y: 3 };
  line(art, 17, 10, head.x - 1, head.y + 2, 4, white);
  if (!grazing) line(art, 17, 8, head.x - 2, head.y, 1, black);
  art.fillRect(head.x - 1, head.y, 5, 4, white);
  art.fillRect(head.x + 3, head.y + 1, 3, 3, '#3a3438');
  art.set(head.x + 1, head.y + 1, '#111');
  art.fillRect(head.x, head.y - 2, 1, 2, white);
  // Stripes: down the body and neck, across the legs.
  pattern(art, white, black, (x, y) => (y >= 14 ? y % 2 === 0 : (x + (y >> 1)) % 3 === 0));
  art.outline(OUTLINE);
  return art;
}

function elephant(pose: AnimalPose): PixelBuffer {
  const art = new PixelBuffer(42, 32);
  const grey = '#9a958f';
  const shade = '#7f7a75';
  const ground = 31;
  const s = swings(pose, 1);
  [6, 12, 23, 29].forEach((x, i) => {
    leg(art, x, 19, ground, 5, i % 2 === 0 ? shade : grey, s[i]!);
    art.fillRect(x + s[i]!, ground, 5, 1, '#e3dccd');
    art.set(x + s[i]! + 2, ground, shade);
  });
  line(art, 4, 10, 2, 17, 1, grey);
  art.set(2, 18, '#4a4440');
  art.fillEllipse(18, 14, 14, 9, grey);
  art.fillRect(8, 20, 22, 1, shade);
  art.fillEllipse(32, 11, 6, 6.5, grey);
  // The big ear, a little pink inside.
  art.fillEllipse(27, 12, 5, 7, shade);
  art.fillEllipse(27.5, 12, 3, 5, '#b39088');
  art.set(34, 9, '#1a1414');
  art.fillRect(34, 16, 3, 1, '#f2ead8');
  // The trunk: hanging down and curling at the tip, or raised high.
  if (pose === 'act') {
    line(art, 36, 11, 39, 4, 3, grey);
    line(art, 39, 4, 37, 1, 2, grey);
  } else {
    line(art, 36, 12, 38, 26, 3, grey);
    art.fillRect(37, 27, 3, 1, grey);
    art.set(40, 26, grey);
  }
  art.outline(OUTLINE);
  return art;
}

function kangaroo(pose: AnimalPose): PixelBuffer {
  const art = new PixelBuffer(22, 28);
  const fur = '#b07850';
  const light = '#e2bd92';
  const dark = '#7a4e32';
  const ground = 27;
  const leaping = pose === 'step';
  // The long tail along the ground.
  line(art, 6, 19, 1, ground - 1, 3, fur);
  // Big hind legs and long feet.
  art.fillEllipse(8, 20, 5, 4, fur);
  if (leaping) {
    line(art, 8, 23, 2, ground - 1, 2, dark);
  } else {
    art.fillRect(7, ground - 1, 9, 2, dark);
  }
  // Body, upright, or bent over to graze.
  const grazing = pose === 'act';
  art.fillEllipse(grazing ? 11 : 10, grazing ? 15 : 13, 5, grazing ? 5 : 7, fur);
  art.fillEllipse(grazing ? 12 : 11, grazing ? 16 : 15, 2.5, grazing ? 3 : 4.5, light);
  const head = grazing ? { x: 16, y: 18 } : { x: 13, y: 4 };
  art.fillEllipse(head.x, head.y, 3.5, 3, fur);
  art.fillRect(head.x + 2, head.y, 4, 2, fur);
  art.set(head.x + 5, head.y, '#2a1c18');
  art.set(head.x + 1, head.y - 1, '#1a1010');
  art.fillRect(head.x - 2, head.y - 5, 1, 3, fur);
  art.fillRect(head.x, head.y - 5, 1, 3, fur);
  // Little arms held in front.
  if (!grazing) art.fillRect(14, 12, 2, 4, dark);
  art.outline(OUTLINE);
  return art;
}

function lemur(pose: AnimalPose): PixelBuffer {
  const art = new PixelBuffer(24, 22);
  const grey = '#a9a6a4';
  const light = '#e8e5e0';
  const ground = 21;
  const basking = pose === 'act';
  // The striped tail, held up in a curl.
  const tail: Array<[number, number]> = [];
  for (let i = 0; i <= 14; i++) tail.push([5 - Math.round(Math.sin(i / 5) * 4), 14 - i]);
  tail.push([3, 0], [4, 0], [5, 1]);
  tail.forEach(([x, y], i) =>
    art.fillRect(x, y, 2, 1, Math.floor(i / 2) % 2 === 0 ? '#1c1a1c' : light),
  );
  if (basking) {
    // Sunbathing: sitting up, arms out, belly to the sun.
    art.fillEllipse(12, 14, 4, 6, grey);
    art.fillEllipse(12, 15, 2.5, 4, light);
    art.fillRect(6, 12, 4, 1, grey);
    art.fillRect(15, 12, 4, 1, grey);
    art.fillRect(9, ground - 1, 7, 2, grey);
    art.fillEllipse(12, 6, 3, 3, light);
    art.fillRect(11, 5, 1, 1, '#1a1a1a');
    art.fillRect(13, 5, 1, 1, '#1a1a1a');
    art.set(12, 8, '#1a1a1a');
  } else {
    const s = swings(pose, 1);
    [8, 10, 14, 16].forEach((x, i) => leg(art, x, 15, ground, 1, grey, s[i]!));
    art.fillEllipse(12, 13, 6, 3.5, grey);
    art.fillEllipse(18, 10, 3, 3, light);
    art.fillRect(20, 10, 2, 2, '#1a1a1a');
    art.set(18, 9, '#1a1a1a');
    art.set(17, 7, '#1a1a1a');
    art.set(19, 7, '#1a1a1a');
  }
  art.outline(OUTLINE);
  return art;
}

function gorilla(pose: AnimalPose): PixelBuffer {
  const art = new PixelBuffer(26, 24);
  const fur = '#3b3739';
  const silver = '#8f8b90';
  const face = '#7a6866';
  const ground = 23;
  if (pose === 'act') {
    // Sitting: a broad back, arms resting on the knees.
    art.fillEllipse(12, 15, 8, 8, fur);
    art.fillEllipse(10, 13, 5, 5, silver);
    art.fillEllipse(14, 5, 4.5, 4.5, fur);
    art.fillEllipse(16, 6, 2.5, 2.5, face);
    art.fillRect(14, 4, 4, 1, '#252224');
    art.fillRect(13, ground - 2, 9, 3, fur);
    art.fillRect(17, 14, 4, 7, fur);
  } else {
    const s = swings(pose, 1);
    // Knuckle-walking: thick arms in front, short legs behind.
    leg(art, 17, 12, ground, 4, fur, s[0]!);
    leg(art, 21, 12, ground, 3, fur, s[1]!);
    leg(art, 4, 15, ground, 4, fur, s[2]!);
    leg(art, 8, 15, ground, 3, fur, s[3]!);
    art.fillEllipse(12, 11, 10, 6.5, fur);
    art.fillEllipse(9, 9, 6, 3.5, silver);
    art.fillEllipse(21, 8, 4, 4, fur);
    art.fillEllipse(23, 9, 2.5, 2.5, face);
    art.fillRect(21, 6, 4, 1, '#252224');
  }
  art.outline(OUTLINE);
  return art;
}

function redPanda(pose: AnimalPose): PixelBuffer {
  const art = new PixelBuffer(24, 18);
  const rust = '#c4562a';
  const pale = '#e8a070';
  const dark = '#2a1a16';
  const cream = '#f2ece0';
  const ground = 17;
  const standing = pose === 'act';
  // The ringed, bushy tail.
  for (let i = 0; i < 8; i++) {
    art.fillRect(
      5 - i * 0.6 > 0 ? Math.round(5 - i * 0.6) : 0,
      9 + i,
      3,
      1,
      i % 3 === 2 ? pale : rust,
    );
  }
  if (standing) {
    // Up on its hind legs, arms raised: red pandas do this.
    art.fillEllipse(12, 10, 3.5, 5, rust);
    art.fillRect(10, 12, 5, 4, dark);
    art.fillRect(10, ground - 1, 2, 2, dark);
    art.fillRect(13, ground - 1, 2, 2, dark);
    art.fillRect(8, 4, 1, 5, dark);
    art.fillRect(16, 4, 1, 5, dark);
    art.fillEllipse(12, 4, 3.5, 3, rust);
    art.fillRect(10, 4, 5, 2, cream);
    art.set(11, 3, dark);
    art.set(13, 3, dark);
    art.set(9, 1, cream);
    art.set(15, 1, cream);
  } else {
    const s = swings(pose, 1);
    [7, 9, 14, 16].forEach((x, i) => leg(art, x, 11, ground, 2, dark, s[i]!));
    art.fillEllipse(12, 9, 6.5, 3.5, rust);
    art.fillEllipse(19, 7, 3.5, 3, rust);
    art.fillRect(19, 7, 3, 2, cream);
    art.set(21, 8, dark);
    art.set(19, 6, dark);
    art.set(17, 4, cream);
    art.set(20, 4, cream);
  }
  art.outline(OUTLINE);
  return art;
}

function tiger(pose: AnimalPose): PixelBuffer {
  const art = new PixelBuffer(36, 20);
  const orange = '#e08a3a';
  const white = '#f4e8d8';
  const ground = 19;
  const lying = pose === 'act';
  const top = lying ? 4 : 0;
  // Tail, curving up at the end.
  line(art, 5, 9 + top, 1, 13 + top, 2, orange);
  art.fillRect(0, 12 + top, 2, 2, '#2a1c18');
  if (!lying) {
    const s = swings(pose, 2);
    [7, 10, 22, 25].forEach((x, i) => leg(art, x, 12, ground, 2, orange, s[i]!, white));
  } else {
    art.fillRect(24, ground - 2, 9, 2, orange);
  }
  art.fillEllipse(16, 10 + top, 11.5, 4.5, orange);
  art.fillRect(9, 13 + top, 14, 1, white);
  art.fillEllipse(29, 7 + top, 4.5, 4, orange);
  art.fillRect(30, 9 + top, 4, 2, white);
  art.set(33, 8 + top, '#2a1c18');
  art.set(30, 6 + top, '#3a6a2a');
  art.fillRect(26, 3 + top, 2, 1, orange);
  art.fillRect(30, 3 + top, 2, 1, orange);
  pattern(
    art,
    orange,
    '#2a1c18',
    (x, y) => y > 2 + top && y < 13 + top && (x + (y >> 1)) % 5 === 0,
  );
  art.outline(OUTLINE);
  return art;
}

function flamingo(pose: AnimalPose): PixelBuffer {
  const art = new PixelBuffer(16, 30);
  const pink = '#f08aa2';
  const wing = '#e06a86';
  const legColor = '#e0708e';
  const ground = 29;
  const resting = pose === 'act';
  // Long thin legs: both down, mid-step, or one tucked up while it rests.
  if (resting) {
    leg(art, 7, 14, ground, 1, legColor, 0);
    line(art, 7, 17, 9, 16, 1, legColor);
  } else {
    leg(art, 6, 14, ground, 1, legColor, pose === 'step' ? 2 : 0);
    leg(art, 8, 14, ground, 1, legColor, pose === 'step' ? -1 : 0);
  }
  art.fillEllipse(7, 11, 5, 3.5, pink);
  art.fillEllipse(6, 11, 3, 2, wing);
  if (resting) {
    // Head tucked onto its back.
    art.fillEllipse(9, 8, 2, 2, pink);
    art.fillRect(10, 8, 2, 1, '#1e1a1a');
  } else {
    line(art, 10, 10, 11, 6, 1, pink);
    line(art, 11, 6, 9, 3, 1, pink);
    art.fillEllipse(11, 2, 2, 1.5, pink);
    art.fillRect(12, 2, 2, 1, '#f4e0d0');
    art.fillRect(13, 3, 1, 2, '#1e1a1a');
  }
  art.outline(OUTLINE);
  return art;
}

function penguin(pose: AnimalPose): PixelBuffer {
  const art = new PixelBuffer(14, 18);
  const black = '#1f2532';
  const white = '#f4f4ef';
  const ground = 17;
  const lean = pose === 'step' ? 1 : 0;
  art.fillEllipse(6 + lean, 10, 4.5, 6.5, black);
  art.fillEllipse(7.5 + lean, 11, 2.5, 5, white);
  art.fillRect(9 + lean, 5, 3, 1, '#f0a030');
  art.set(8 + lean, 4, white);
  // Flippers: at its sides, or held out.
  if (pose === 'act') {
    line(art, 2, 9, 0, 12, 1, black);
    line(art, 10, 9, 12, 12, 1, black);
  } else {
    art.fillRect(2 + lean, 9, 1, 4, '#141a24');
  }
  art.fillRect(4, ground, 2, 1, '#f0a030');
  art.fillRect(8, ground - (pose === 'step' ? 1 : 0), 2, 1, '#f0a030');
  art.outline(OUTLINE);
  return art;
}

/**
 * A sea lion, lying on the rocks: a long brown body propped up on its front flippers,
 * the head held up. Mid-step it humps its back to heave along; doing its thing, it
 * lifts its head high and barks.
 */
function seaLion(pose: AnimalPose): PixelBuffer {
  const art = new PixelBuffer(34, 18);
  const base = '#7b5b41';
  const dark = '#5a412f';
  const light = '#9d7b58';
  const ground = 17;
  const hump = pose === 'step' ? 1 : 0;
  const lift = pose === 'act' ? 3 : 0;
  // The body, tapering toward the tail, and the rear flippers splayed behind.
  art.fillEllipse(14, 13.5 - hump, 10, 3.5, base);
  art.fillEllipse(6.5, 14.5, 5, 2.5, base);
  art.fillRect(0, 15, 4, 2, dark);
  art.fillRect(1, 14, 2, 1, dark);
  // The neck up to the head, the snout pointing ahead.
  line(art, 19, 12 - hump, 24, 7 - lift, 4, base);
  art.fillEllipse(26.5, 5.5 - lift, 3.5, 3, base);
  art.fillRect(29, 5 - lift, 3, 2, base);
  art.set(32, 5 - lift, dark);
  art.set(26, 4 - lift, '#1a1010');
  art.set(24, 3 - lift, dark);
  if (pose === 'act') {
    art.fillRect(30, 7 - lift, 3, 1, '#3a1c1c');
  } else {
    art.set(31, 7, light);
  }
  // Sunlight along the back.
  line(art, 6, 11, 18, 10 - hump, 1, light);
  line(art, 21, 9 - hump, 24, 5 - lift, 1, light);
  // A front flipper planted beneath the chest (reaching forward mid-step).
  leg(art, 20, 13, ground, 2, dark, pose === 'step' ? 2 : 1);
  art.outline(OUTLINE);
  return art;
}

function lionDancers(pose: AnimalPose): PixelBuffer {
  const art = new PixelBuffer(38, 30);
  const red = '#d8382e';
  const gold = '#f2c24a';
  const fur = '#f6f0e4';
  const trousers = '#f0c030';
  const ground = 29;
  const rearing = pose === 'act';
  const s = swings(pose, 2);
  // Two dancers' legs: the tail end at the back, the head end in front.
  [7, 10, 24, 27].forEach((x, i) => leg(art, x, 19, ground, 2, trousers, s[i]!, '#2a1c18'));
  // The cloth body: red scales and a golden fringe.
  for (let x = 3; x < 27; x++) {
    const sag = Math.round(Math.sin((x - 3) / 7) * 2);
    art.fillRect(x, 10 + sag - (rearing ? Math.round((x - 3) / 6) : 0), 1, 9, red);
    art.set(x, 18 + sag - (rearing ? Math.round((x - 3) / 6) : 0), gold);
    if (x % 3 === 0) art.set(x, 14 + sag - (rearing ? Math.round((x - 3) / 6) : 0), gold);
  }
  // The tail: a golden plume.
  line(art, 3, 11, 0, 8, 2, gold);
  // The big head with its fur trim, eyes and mouth.
  const head = rearing ? { x: 30, y: 7 } : { x: 30, y: 12 };
  art.fillEllipse(head.x, head.y, 7, 7, red);
  art.fillEllipse(head.x - 1, head.y + 4, 7.5, 2.5, fur);
  art.fillRect(head.x - 6, head.y - 7, 12, 2, fur);
  art.fillEllipse(head.x + 1, head.y - 2, 2, 2, '#ffffff');
  art.set(head.x + 2, head.y - 2, '#1a1010');
  art.fillRect(head.x + 3, head.y + 1, 4, 2, '#1a1010');
  art.fillRect(head.x - 1, head.y - 6, 2, 3, gold);
  art.set(head.x - 5, head.y - 1, gold);
  art.outline(OUTLINE);
  return art;
}

const PAINTERS: Readonly<Record<AnimalKind, (pose: AnimalPose) => PixelBuffer>> = {
  giraffe,
  zebra,
  elephant,
  kangaroo,
  lemur,
  gorilla,
  'red-panda': redPanda,
  tiger,
  flamingo,
  penguin,
  'lion-dancers': lionDancers,
  'sea-lion': seaLion,
};

/** One frame of an animal. */
export function paintAnimal(kind: AnimalKind, pose: AnimalPose): PixelBuffer {
  return PAINTERS[kind](pose);
}

/** An animal's frames side by side: standing, mid-step, doing its thing. */
export function paintAnimalSheet(kind: AnimalKind): PixelBuffer {
  const { width, height } = ANIMAL_FRAMES[kind];
  const sheet = new PixelBuffer(width * ANIMAL_POSES.length, height);
  ANIMAL_POSES.forEach((pose, column) => {
    const frame = paintAnimal(kind, pose);
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const color = frame.get(x, y);
        if (color !== null) sheet.set(column * width + x, y, color);
      }
    }
  });
  return sheet;
}

/**
 * A small picture of an animal for the spotting card: its standing frame cropped to the
 * animal, or (not yet spotted) the same shape in one dark color.
 */
export function paintAnimalIcon(kind: AnimalKind, silhouette: boolean): PixelBuffer {
  const frame = paintAnimal(kind, 'stand');
  let left = frame.width;
  let right = -1;
  let top = frame.height;
  let bottom = -1;
  for (let y = 0; y < frame.height; y++) {
    for (let x = 0; x < frame.width; x++) {
      if (!frame.isOpaque(x, y)) continue;
      left = Math.min(left, x);
      right = Math.max(right, x);
      top = Math.min(top, y);
      bottom = Math.max(bottom, y);
    }
  }
  const icon = new PixelBuffer(Math.max(1, right - left + 1), Math.max(1, bottom - top + 1));
  for (let y = top; y <= bottom; y++) {
    for (let x = left; x <= right; x++) {
      const color = frame.get(x, y);
      if (color !== null) icon.set(x - left, y - top, silhouette ? '#3a2e44' : color);
    }
  }
  return icon;
}

/** Texture key of an animal's sheet. */
export function animalTextureKey(kind: AnimalKind): string {
  return `animal-${kind}`;
}
