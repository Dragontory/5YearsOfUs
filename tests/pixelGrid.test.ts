import { describe, expect, it } from 'vitest';
import { TEMPORARY_PLAYER, TEMPORARY_PLAYER_BODY } from '../src/game/art/temporaryPlayer';
import { parsePixelGrid } from '../src/game/art/pixelGrid';

describe('parsePixelGrid', () => {
  it('maps symbols to colors and skips transparent pixels', () => {
    const grid = parsePixelGrid(['.a', 'b.'], { a: '#111111', b: '#222222' });
    expect(grid.width).toBe(2);
    expect(grid.height).toBe(2);
    expect(grid.pixels).toEqual([
      { x: 1, y: 0, color: '#111111' },
      { x: 0, y: 1, color: '#222222' },
    ]);
  });

  it('rejects rows of different widths', () => {
    expect(() => parsePixelGrid(['aa', 'a'], { a: '#000' })).toThrow(/row 1 is 1 px wide/);
  });

  it('rejects symbols missing from the palette', () => {
    expect(() => parsePixelGrid(['az'], { a: '#000' })).toThrow(/no palette color for "z"/);
  });

  it('rejects empty grids', () => {
    expect(() => parsePixelGrid([], {})).toThrow();
    expect(() => parsePixelGrid([''], {})).toThrow();
  });
});

describe('temporary player sprite', () => {
  it('is a valid 16×24 grid with its collision box inside the frame', () => {
    expect(TEMPORARY_PLAYER.width).toBe(16);
    expect(TEMPORARY_PLAYER.height).toBe(24);
    const body = TEMPORARY_PLAYER_BODY;
    expect(body.offsetX + body.width).toBeLessThanOrEqual(TEMPORARY_PLAYER.width);
    expect(body.offsetY + body.height).toBeLessThanOrEqual(TEMPORARY_PLAYER.height);
  });
});
