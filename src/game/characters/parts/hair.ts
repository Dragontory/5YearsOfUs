import type { HairStyle, View } from '../types';
import { blankRows } from './gridTransforms';

/**
 * Hair layers, aligned so row 0 sits one pixel above the top of the head.
 * `over` is drawn on top of the head; `behind` (optional) is drawn behind the body,
 * e.g. long hair visible around the neck in the front view.
 */
export interface HairLayers {
  readonly over: readonly string[];
  readonly behind?: readonly string[];
}

const LONG_TOP_FRONT = [
  '.....oooooo.....',
  '...oohhhhhhoo...',
  '..ohhhHHhhhhho..',
  '.ohhHHhhhhhhhho.',
  '.ohHhhhhhhhhhho.',
  '.ohhhhhhhhhhhho.',
  '.ohhhhhhhhhhhho.',
  '.ohhhdhhhhdhhho.',
  '.ohd........dho.',
  '.ohd........dho.',
  '.ohd........dho.',
];

const LONG_TOP_SIDE = [
  '....oooooo......',
  '..oohhhhhhoo....',
  '.ohhhhhHHhhho...',
  '.ohhhhHHhhhhho..',
  '.ohhhhhhhhhhd...',
  '.ohhhhhhhhhhd...',
  '.ohhhhhhhhhhd...',
  '.ohhhhhhhhhdd...',
  '.ohhhhhhhd......',
  '.ohhhhhhhd......',
  '.ohhhhhhhd......',
  '.ohhhhhhhd......',
  '.ohhhhhhho......',
];

const LONG_TOP_BACK = [
  '.....oooooo.....',
  '...oohhhhhhoo...',
  '..ohhhhHHhhhho..',
  '.ohhhhhHHhhhhho.',
  '.ohhhhhhhhhhhho.',
  '.ohhhhhhhhhhhho.',
  '.ohhhhhhhhhhhho.',
  '.ohhhhhhhhhhhho.',
  '.odhhhhhhhhhhdo.',
  '.odhhhhhhhhhhdo.',
  '.odhhhhhhhhhhdo.',
  '.odhhhhhhhhhhdo.',
];

const LONG: Record<View, HairLayers> = {
  front: {
    over: [
      ...LONG_TOP_FRONT,
      '.ohd........dho.',
      '.ohd........dho.',
      '.ohd........dho.',
      '.ohhd......dhho.',
      '.ohhd......dhho.',
      '..ooo......ooo..',
    ],
    behind: [
      ...blankRows(11),
      '..oddddddddddo..',
      '..oddddddddddo..',
      '..oddddddddddo..',
      '..oddddddddddo..',
      '..oddddddddddo..',
      '...oooooooooo...',
    ],
  },
  side: {
    over: [
      ...LONG_TOP_SIDE,
      '.ohhhho.........',
      '.ohhhhho........',
      '.ohhhhho........',
      '..ooooo.........',
    ],
  },
  back: {
    over: [
      ...LONG_TOP_BACK,
      '.oddhhhhhhhhddo.',
      '.oddhhhhhhhhddo.',
      '.oddhhhhhhhhddo.',
      '.odddhhhhhhdddo.',
      '..oooooooooooo..',
    ],
  },
};

const BOB: Record<View, HairLayers> = {
  front: {
    over: [...LONG_TOP_FRONT, '.ohhd......dhho.', '..ohhd....dhho..', '...ooo....ooo...'],
    behind: [...blankRows(11), '..oddddddddddo..', '..oddddddddddo..', '...oooooooooo...'],
  },
  side: {
    over: [...LONG_TOP_SIDE, '..oooo..........'],
  },
  back: {
    over: [...LONG_TOP_BACK, '.oddhhhhhhhhddo.', '..oooooooooooo..'],
  },
};

const SHORT: Record<View, HairLayers> = {
  front: {
    over: [
      '.....oooooo.....',
      '...oohhhhhhoo...',
      '..ohhhHHhhhhho..',
      '..ohhHHhhhhhho..',
      '..ohHhhhhhhhho..',
      '..ohhhhhhhhhho..',
      '..ohhhhhhhhhho..',
      '..ohhdhhhhdhho..',
      '..od........do..',
    ],
  },
  side: {
    over: [
      '....oooooo......',
      '..oohhhhhhoo....',
      '.ohhhhhHHhhho...',
      '.ohhhhHHhhhhho..',
      '.ohhhhhhhhhhd...',
      '.ohhhhhhhhhhd...',
      '.ohhhhhhhhhhd...',
      '.ohhhhhhhhhdd...',
      '.ohhhd..........',
      '.ohhd...........',
      '..od............',
    ],
  },
  back: {
    over: [
      '.....oooooo.....',
      '...oohhhhhhoo...',
      '..ohhhhHHhhhho..',
      '..ohhhhHHhhhho..',
      '..ohhhhhhhhhho..',
      '..ohhhhhhhhhho..',
      '..ohhhhhhhhhho..',
      '..ohhhhhhhhhho..',
      '..ohhhhhhhhhho..',
      '..odhhhhhhhhdo..',
      '..odhhhhhhhhdo..',
      '...odhhhhhhdo...',
      '....oooooooo....',
    ],
  },
};

const FLUFFY: Record<View, HairLayers> = {
  front: {
    over: [
      '....ooo.oooo....',
      '...ohhhohhhhoo..',
      '..ohhHhhhHHhhho.',
      '.ohhHHhhhhhhhho.',
      '.ohhhhhhhhhhhho.',
      '.ohhhhhhhhhhhho.',
      '.ohhhhhhhhhhhho.',
      '.ohdhhhdhhhdhho.',
      '..odh......hdo..',
      '..od........do..',
    ],
  },
  side: {
    over: [
      '...ooo.ooo......',
      '..ohhhohhhoo....',
      '.ohhhHhhHHhho...',
      '.ohhhHHhhhhhho..',
      '.ohhhhhhhhhhhd..',
      '.ohhhhhhhhhhhd..',
      '.ohhhhhhhhhhdd..',
      '.ohhhhhhhhdhd...',
      '.ohhhd..........',
      '.ohhd...........',
      '..od............',
    ],
  },
  back: {
    over: [
      '....ooo.oooo....',
      '...ohhhohhhhoo..',
      '..ohhhhHHhhhhho.',
      '.ohhhhhHHhhhhho.',
      '.ohhhhhhhhhhhho.',
      '.ohhhhhhhhhhhho.',
      '.ohhhhhhhhhhhho.',
      '.ohhhhhhhhhhhho.',
      '.odhhhhhhhhhhdo.',
      '.odhhhhhhhhhhdo.',
      '..odhhhhhhhhdo..',
      '...odhhhhhhdo...',
      '....oooooooo....',
    ],
  },
};

export const HAIR_STYLES: Readonly<Record<HairStyle, Readonly<Record<View, HairLayers>>>> = {
  long: LONG,
  bob: BOB,
  short: SHORT,
  fluffy: FLUFFY,
};
