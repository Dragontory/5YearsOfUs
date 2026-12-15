import { describe, expect, it } from 'vitest';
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
