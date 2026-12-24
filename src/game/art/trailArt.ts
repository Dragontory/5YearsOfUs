import { PixelBuffer } from './pixelBuffer';

/**
 * The trail to the next place: a small chevron on the ground in each of eight
 * directions, pale gold with a soft dark edge so it shows on grass, stone and sand
 * alike. Drawn in code; original art.
 */

/** One frame of the sheet. Frames go 0 east, then clockwise: 1 south-east … 7 north-east. */
export const TRAIL_FRAME = { width: 11, height: 11 } as const;

const FILL = '#fff3d0';
/** A see-through edge: there, but never a hard outline. */
const EDGE = '#4a332c88';

/** Pointing east: a chevron two pixels thick. */
const EAST = [
  '...........',
  '...........',
  '...xx......',
  '....xx.....',
  '.....xx....',
  '......xx...',
  '.....xx....',
  '....xx.....',
  '...xx......',
  '...........',
  '...........',
] as const;

/** Pointing south-east: arms along the edges, the point at the corner. */
const SOUTH_EAST = [
  '...........',
  '...........',
  '...........',
  '.......x...',
  '.......x...',
  '.......x...',
  '.......x...',
  '......xx...',
  '...xxxxx...',
  '...........',
  '...........',
] as const;

type Grid = readonly string[];

/** Turns a square grid a quarter turn clockwise. */
function turn(grid: Grid): string[] {
  const size = grid.length;
  return Array.from({ length: size }, (_, y) =>
    Array.from({ length: size }, (_, x) => grid[size - 1 - x]![y]!).join(''),
  );
}

/** The eight frames' grids, in direction order. */
export function trailGrids(): string[][] {
  const grids: string[][] = [];
  let straight: Grid = EAST;
  let diagonal: Grid = SOUTH_EAST;
  for (let quarter = 0; quarter < 4; quarter++) {
    grids.push([...straight], [...diagonal]);
    straight = turn(straight);
    diagonal = turn(diagonal);
  }
  return grids;
}

/** The sheet: eight frames side by side. */
export function paintTrailSheet(): PixelBuffer {
  const { width, height } = TRAIL_FRAME;
  const sheet = new PixelBuffer(width * 8, height);
  trailGrids().forEach((grid, index) => {
    const frame = new PixelBuffer(width, height);
    grid.forEach((row, y) => {
      [...row].forEach((ch, x) => {
        if (ch === 'x') frame.set(x, y, FILL);
      });
    });
    frame.outline(EDGE);
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const color = frame.get(x, y);
        if (color) sheet.set(index * width + x, y, color);
      }
    }
  });
  return sheet;
}
