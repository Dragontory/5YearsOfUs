import { tileIndex } from '../maps/tilesets';
import { createRng, randomInt, type Rng } from '../utils/random';
import { drawPixelGrid, parsePixelGrid, type PixelGrid } from './pixelGrid';

/**
 * TEMPORARY placeholder tileset for the development sandbox, painted at runtime.
 * Replaced by real per-chapter tilesets starting in Iteration 8.
 */

const GRASS = { base: '#7ab55f', dark: '#65a052', light: '#95c97a' };
const PATH = { base: '#dbbb8b', dark: '#c6a272', light: '#ecd3a8', pebble: '#a88763' };

const TUFT: PixelGrid = parsePixelGrid(['l...l', 'b.l.b', '.bbb.'], {
  l: '#a7d78a',
  b: '#4f8a43',
});

const FLOWER_PINK: PixelGrid = parsePixelGrid(['.p.', 'pcp', '.p.'], {
  p: '#f29bb8',
  c: '#f6cd5b',
});

const FLOWER_WHITE: PixelGrid = parsePixelGrid(['.w.', 'wcw', '.w.'], {
  w: '#fff3e3',
  c: '#f6cd5b',
});

const PEBBLE: PixelGrid = parsePixelGrid(['lp', 'pp'], { l: PATH.light, p: PATH.pebble });

export const SANDBOX_TILESET_SEED = 1234;

/** Paints the sandbox tiles side by side, in the order listed in maps/tilesets.ts. */
export function paintSandboxTileset(ctx: CanvasRenderingContext2D, tileSize: number): void {
  const rng = createRng(SANDBOX_TILESET_SEED);
  const origin = (name: string): number => tileIndex('sandbox', name) * tileSize;

  paintGrass(ctx, origin('grass'), tileSize, rng);

  paintGrass(ctx, origin('grass-tuft'), tileSize, rng);
  drawPixelGrid(ctx, TUFT, origin('grass-tuft') + 2, 4);
  drawPixelGrid(ctx, TUFT, origin('grass-tuft') + 9, 10);

  paintGrass(ctx, origin('flowers'), tileSize, rng);
  drawPixelGrid(ctx, FLOWER_PINK, origin('flowers') + 2, 2);
  drawPixelGrid(ctx, FLOWER_WHITE, origin('flowers') + 10, 5);
  drawPixelGrid(ctx, FLOWER_PINK, origin('flowers') + 5, 11);

  paintPath(ctx, origin('path'), tileSize, rng);
}

function paintGrass(ctx: CanvasRenderingContext2D, x: number, size: number, rng: Rng): void {
  ctx.fillStyle = GRASS.base;
  ctx.fillRect(x, 0, size, size);
  speckle(ctx, x, size, rng, GRASS.dark, 18);
  speckle(ctx, x, size, rng, GRASS.light, 10);
}

function paintPath(ctx: CanvasRenderingContext2D, x: number, size: number, rng: Rng): void {
  ctx.fillStyle = PATH.base;
  ctx.fillRect(x, 0, size, size);
  speckle(ctx, x, size, rng, PATH.dark, 20);
  speckle(ctx, x, size, rng, PATH.light, 12);
  drawPixelGrid(ctx, PEBBLE, x + randomInt(rng, 1, size - 3), randomInt(rng, 1, size - 3));
  drawPixelGrid(ctx, PEBBLE, x + randomInt(rng, 1, size - 3), randomInt(rng, 1, size - 3));
}

function speckle(
  ctx: CanvasRenderingContext2D,
  x: number,
  size: number,
  rng: Rng,
  color: string,
  count: number,
): void {
  ctx.fillStyle = color;
  for (let i = 0; i < count; i++) {
    ctx.fillRect(x + randomInt(rng, 0, size), randomInt(rng, 0, size), 1, 1);
  }
}
