import { createRng, randomInt } from '../utils/random';
import { dither } from './dither';
import { parsePixelGrid } from './pixelGrid';
import { PixelBuffer } from './pixelBuffer';

/** Sunset sky, top to bottom. */
const SKY = [
  '#231c45',
  '#36265a',
  '#55306b',
  '#83406f',
  '#b85a73',
  '#e2837a',
  '#f6ad86',
  '#fdd39a',
];

/**
 * The title screen's sky: an evening gradient, dithered between bands like classic
 * pixel art, with a low sun sitting just above where the hills will be.
 */
export function paintTitleSky(
  width: number,
  height: number,
  sun: { x: number; y: number },
): PixelBuffer {
  const art = new PixelBuffer(width, height);
  const bands = SKY.length - 1;
  for (let y = 0; y < height; y++) {
    const position = (y / (height - 1)) * bands;
    const band = Math.min(bands - 1, Math.floor(position));
    const t = position - band;
    for (let x = 0; x < width; x++) {
      art.set(x, y, (dither(x, y, t) ? SKY[band + 1] : SKY[band]) ?? '#231c45');
    }
  }
  // The sun, with a soft dithered glow.
  art.fillEllipse(sun.x, sun.y, 34, 34, (x, y) => (dither(x, y, 0.35) ? '#fde3a6' : null));
  art.fillEllipse(sun.x, sun.y, 24, 24, '#fff0c4');
  art.fillEllipse(sun.x, sun.y, 20, 20, '#fff8e0');
  return art;
}

/** A band of rolling hills: color below a wavy ridge, transparent above, a lighter rim. */
export function paintHills(
  width: number,
  height: number,
  colors: { fill: string; rim: string; shade?: string },
  ridge: (x: number) => number,
): PixelBuffer {
  const art = new PixelBuffer(width, height);
  for (let x = 0; x < width; x++) {
    const top = Math.round(ridge(x));
    for (let y = Math.max(0, top); y < height; y++) {
      const depth = y - top;
      let color = depth < 2 ? colors.rim : colors.fill;
      if (colors.shade && depth > 6 && dither(x, y, Math.min(1, (depth - 6) / 30))) {
        color = colors.shade;
      }
      art.set(x, y, color);
    }
  }
  return art;
}

/**
 * The meadow in front, where the two of them stand: a gentle rise in the middle, grass
 * texture and scattered flowers.
 */
export function paintMeadow(width: number, height: number): PixelBuffer {
  const rng = createRng(514);
  const ridge = (x: number): number =>
    10 + 9 * ((x - width / 2) / (width / 2)) ** 2 + 1.5 * Math.sin(x / 13);
  const art = paintHills(
    width,
    height,
    { fill: '#6aa85e', rim: '#93cc78', shade: '#5a9653' },
    ridge,
  );
  for (let i = 0; i < 260; i++) {
    const x = randomInt(rng, 0, width);
    const y = randomInt(rng, 0, height);
    if (art.get(x, y) === null || y < ridge(x) + 3) continue;
    art.set(x, y, '#7dba69');
    art.set(x, y - 1, '#7dba69');
  }
  const flowers = ['#f6b3c7', '#fff3d6', '#f9d77e', '#e98ea4'];
  for (let i = 0; i < 70; i++) {
    const x = randomInt(rng, 2, width - 2);
    const y = randomInt(rng, 0, height - 2);
    if (art.get(x, y) === null || y < ridge(x) + 4) continue;
    const color = flowers[randomInt(rng, 0, flowers.length)] ?? '#fff3d6';
    art.set(x, y, color);
    art.set(x - 1, y + 1, '#4f8a48');
  }
  return art;
}

/** A puffy evening cloud, lit pink from below by the low sun. */
export function paintCloud(width: number, height: number, seed: number): PixelBuffer {
  const rng = createRng(seed);
  const art = new PixelBuffer(width, height);
  const puffs = 3 + randomInt(rng, 0, 3);
  for (let i = 0; i < puffs; i++) {
    const cx = ((i + 0.5) / puffs) * width;
    const rx = width / puffs / 1.4 + randomInt(rng, 0, 4);
    const ry = height / 2 - randomInt(rng, 0, 3);
    art.fillEllipse(cx, height - ry, rx, ry, (x, y) =>
      y > height - 4 ? '#f2a9b4' : dither(x, y, 0.5) ? '#c98cab' : '#b07a9f',
    );
  }
  return art;
}

/** Tiny drifting things for the title screen. */
export function paintPetal(): PixelBuffer {
  const art = new PixelBuffer(3, 2);
  art.stamp(parsePixelGrid(['pp.', '.Pp'], { p: '#f7bfd0', P: '#e58fa8' }), 0, 0);
  return art;
}

export function paintFirefly(): PixelBuffer {
  const art = new PixelBuffer(3, 3);
  art.stamp(parsePixelGrid(['.g.', 'gyg', '.g.'], { g: '#fde3a6', y: '#fffbe8' }), 0, 0);
  return art;
}

export function paintTwinkle(): PixelBuffer {
  const art = new PixelBuffer(3, 3);
  art.stamp(parsePixelGrid(['.s.', 'sSs', '.s.'], { s: '#b9a3d6', S: '#fff6ec' }), 0, 0);
  return art;
}

export function paintFloatingHeart(): PixelBuffer {
  const art = new PixelBuffer(7, 6);
  art.stamp(
    parsePixelGrid(['.hh.hh.', 'hHhhhhh', 'hhhhhhh', '.hhhhh.', '..hhh..', '...h...'], {
      h: '#e98ea4',
      H: '#fff0f3',
    }),
    0,
    0,
  );
  return art;
}
