import { MAP_SIZE } from '../ui/map/mapLayout';
import { createRng, randomInt } from '../utils/random';
import { dither } from './dither';
import { parsePixelGrid } from './pixelGrid';
import { PixelBuffer } from './pixelBuffer';

const COLORS = {
  sea: '#7bb7d0',
  seaLight: '#a9d4e3',
  seaDeep: '#6aa6c2',
  sand: '#f0e0b0',
  desert: '#e7cf98',
  desertDark: '#d9bd84',
  plains: '#d4e09f',
  green: '#a7d18b',
  greenDark: '#8fc178',
  tree: '#6aa75c',
  treeDark: '#4d8547',
  mountain: '#b88d68',
  mountainShade: '#987150',
  snow: '#f7f2e8',
  cactus: '#6f9e5a',
} as const;

/** Where the coast is (x), at height y: it runs from north-west to south-east. */
function coastAt(y: number): number {
  return Math.round(28 + y * 0.16 + 5 * Math.sin(y / 17) + 2 * Math.sin(y / 5 + 1));
}

/**
 * The chapter map's illustration: the Pacific and the California coast in the west,
 * desert, mountains and plains in the middle, and green Ohio with Lake Erie in the east.
 * Decorative only; the route and markers are drawn over it.
 */
export function paintJourneyMap(): PixelBuffer {
  const { width, height } = MAP_SIZE;
  const art = new PixelBuffer(width, height);
  const rng = createRng(2021);

  // Land, west to east: desert → plains → green, blended with dithering.
  for (let y = 0; y < height; y++) {
    const coast = coastAt(y);
    for (let x = 0; x < width; x++) {
      if (x < coast) {
        const deep = x < coast - 14;
        art.set(x, y, deep && dither(x, y, 0.35) ? COLORS.seaDeep : COLORS.sea);
      } else if (x < coast + 2) {
        art.set(x, y, COLORS.sand);
      } else if (x < 210) {
        art.set(x, y, dither(x, y, (x - coast) / 400) ? COLORS.desertDark : COLORS.desert);
      } else if (x < 290) {
        art.set(x, y, dither(x, y, (x - 210) / 80) ? COLORS.plains : COLORS.desert);
      } else {
        art.set(x, y, dither(x, y, Math.min(1, (x - 290) / 40)) ? COLORS.green : COLORS.plains);
      }
    }
  }

  // Little waves on the ocean.
  for (let i = 0; i < 60; i++) {
    const y = randomInt(rng, 2, height - 2);
    const x = randomInt(rng, 2, Math.max(3, coastAt(y) - 8));
    art.fillRect(x, y, 3, 1, COLORS.seaLight);
    art.set(x + 1, y - 1, COLORS.seaLight);
  }

  // Lake Erie, at the top of Ohio.
  art.fillEllipse(372, 12, 48, 10, (_x, y) => (y < 3 ? null : COLORS.sea));
  art.fillEllipse(372, 12, 46, 8, (x, y) => (dither(x, y, 0.2) ? COLORS.seaLight : COLORS.sea));
  for (let x = 324; x <= 420; x++) {
    // A sandy rim under the lake.
    for (let y = 4; y < 24; y++) {
      const inside = art.get(x, y) === COLORS.sea || art.get(x, y) === COLORS.seaLight;
      const below = art.get(x, y + 1);
      if (inside && below !== COLORS.sea && below !== COLORS.seaLight) {
        art.set(x, y + 1, COLORS.sand);
      }
    }
  }

  // Mountains through the middle-west.
  const peaks = [
    [150, 52, 14],
    [168, 64, 18],
    [188, 48, 13],
    [206, 70, 16],
    [174, 96, 12],
    [196, 104, 15],
    [216, 88, 11],
    [160, 124, 10],
  ] as const;
  for (const [cx, cy, size] of peaks) paintMountain(art, cx, cy, size);

  // A few cacti in the desert.
  for (const [x, y] of [
    [118, 62],
    [134, 112],
    [108, 168],
    [240, 140],
  ] as const) {
    art.stamp(cactus, x, y);
  }

  // Trees dotted across Ohio.
  for (let i = 0; i < 70; i++) {
    const x = randomInt(rng, 304, width - 4);
    const y = randomInt(rng, 26, height - 4);
    if (art.get(x, y) !== COLORS.green && art.get(x, y) !== COLORS.plains) continue;
    art.stamp(tree, x - 1, y - 2);
  }
  return art;
}

const cactus = parsePixelGrid(['.c..', '.c.c', 'cccc', '.c..', '.c..'], { c: COLORS.cactus });
const tree = parsePixelGrid(['.t.', 'ttT', '.T.'], { t: COLORS.tree, T: COLORS.treeDark });

function paintMountain(art: PixelBuffer, cx: number, cy: number, size: number): void {
  for (let row = 0; row <= size; row++) {
    const y = cy - size + row;
    const half = Math.round(row * 0.9);
    for (let dx = -half; dx <= half; dx++) {
      const snowy = row < size * 0.3;
      const shaded = dx > 0;
      const color = snowy ? COLORS.snow : shaded ? COLORS.mountainShade : COLORS.mountain;
      art.set(cx + dx, y, color);
    }
  }
}

export type MapMarkerState = 'locked' | 'new' | 'visited' | 'complete';

/** 13×13 round marker for a chapter on the map; the chapter number is written over it. */
export function paintMapMarker(state: MapMarkerState): PixelBuffer {
  const fills: Record<MapMarkerState, [string, string]> = {
    locked: ['#b9aeb1', '#9c9095'],
    new: ['#fff6ec', '#ead8cc'],
    visited: ['#e6a2b4', '#c97b90'],
    complete: ['#ffe08a', '#e8bd52'],
  };
  const [fill, shade] = fills[state];
  const art = new PixelBuffer(13, 13);
  art.fillEllipse(6.5, 6.5, 6.5, 6.5, '#3b2c3e');
  art.fillEllipse(6.5, 6.5, 5.4, 5.4, (x, y) => (x + y > 14 ? shade : fill));
  return art;
}
