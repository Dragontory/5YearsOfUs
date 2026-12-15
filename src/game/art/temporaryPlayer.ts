import { parsePixelGrid, type PixelGrid } from './pixelGrid';

/**
 * TEMPORARY single-frame stand-in for the player, with a baked-in drop shadow.
 * The real characters (four directions, walk and idle animations, configurable
 * outfits and the height difference) are built in Iteration 2.
 */
export const TEMPORARY_PLAYER: PixelGrid = parsePixelGrid(
  [
    '................',
    '................',
    '.....kkkkkk.....',
    '....khhhhhhk....',
    '...khhHHhhhhk...',
    '...khhhhhhhhk...',
    '...khsssssshk...',
    '...khsesseshk...',
    '...khrssssrhk...',
    '....kssssssk....',
    '.....kksskk.....',
    '....kccsscck....',
    '...kcccccccck...',
    '..kCccccccccCk..',
    '..kCccccccccCk..',
    '..ksccccccccsk..',
    '...kppppppppk...',
    '...kppppppppk...',
    '...kpppkkpppk...',
    '...kppk..kppk...',
    '...kffk..kffk...',
    '..okkkkookkkko..',
    '...oooooooooo...',
    '................',
  ],
  {
    k: '#2b1d2a', // outline
    h: '#3b2b3f', // hair
    H: '#5c4766', // hair highlight
    s: '#f3cfae', // skin
    e: '#2b1d2a', // eyes
    r: '#ec9f9f', // blush
    c: '#e98ea4', // top
    C: '#c86e88', // sleeve shade
    p: '#5a6ca6', // trousers
    f: '#5b3f3f', // shoes
    o: 'rgba(20, 12, 28, 0.28)', // ground shadow
  },
);

/** Feet rest on this row; used as the sprite's vertical origin. */
export const TEMPORARY_PLAYER_FEET_Y = 22;

/** Collision box around the feet (top-down games collide at the feet, not the head). */
export const TEMPORARY_PLAYER_BODY = { width: 10, height: 6, offsetX: 3, offsetY: 16 } as const;
