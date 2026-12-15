import { describe, expect, it } from 'vitest';
import { PixelBuffer } from '../src/game/art/pixelBuffer';
import { parsePixelGrid } from '../src/game/art/pixelGrid';
import {
  paintBush,
  paintFence,
  paintRock,
  paintMemoryBoard,
  paintSign,
  paintTree,
} from '../src/game/art/sandboxObjects';

const OUTLINE = '#000';

function opaqueRows(buffer: PixelBuffer): number[] {
  const rows: number[] = [];
  for (let y = 0; y < buffer.height; y++) {
    for (let x = 0; x < buffer.width; x++) {
      if (buffer.isOpaque(x, y)) {
        rows.push(y);
        break;
      }
    }
  }
  return rows;
}

describe('PixelBuffer', () => {
  it('ignores writes outside its bounds', () => {
    const buffer = new PixelBuffer(2, 2);
    buffer.set(-1, 0, '#fff');
    buffer.set(2, 2, '#fff');
    expect(buffer.get(-1, 0)).toBeNull();
    expect(opaqueRows(buffer)).toEqual([]);
  });

  it('fills symmetric ellipses', () => {
    const buffer = new PixelBuffer(10, 10);
    buffer.fillEllipse(5, 5, 4, 4, '#fff');
    for (let y = 0; y < 10; y++) {
      for (let x = 0; x < 10; x++) {
        expect(buffer.isOpaque(x, y)).toBe(buffer.isOpaque(9 - x, y));
      }
    }
  });

  it('outlines shapes without painting over them', () => {
    const buffer = new PixelBuffer(4, 4);
    buffer.fillRect(1, 1, 2, 2, '#fff');
    buffer.outline(OUTLINE);
    expect(buffer.get(1, 1)).toBe('#fff');
    expect(buffer.get(0, 1)).toBe(OUTLINE);
    expect(buffer.get(1, 0)).toBe(OUTLINE);
    expect(buffer.get(0, 0)).toBeNull(); // corners stay open: the classic rounded look
  });

  it('stamps pixel grids at an offset', () => {
    const buffer = new PixelBuffer(4, 4);
    buffer.stamp(parsePixelGrid(['a'], { a: '#abc' }), 2, 3);
    expect(buffer.get(2, 3)).toBe('#abc');
  });
});

describe('sandbox props', () => {
  const OBJECT_OUTLINE = '#22161f';

  /** Colors found on one edge of the art, other than transparency and the outline. */
  function fillOnEdge(art: PixelBuffer, edge: 'top' | 'bottom' | 'left' | 'right'): string[] {
    const found: string[] = [];
    const length = edge === 'top' || edge === 'bottom' ? art.width : art.height;
    for (let i = 0; i < length; i++) {
      const [x, y] =
        edge === 'top'
          ? [i, 0]
          : edge === 'bottom'
            ? [i, art.height - 1]
            : edge === 'left'
              ? [0, i]
              : [art.width - 1, i];
      const color = art.get(x, y);
      if (color !== null && color !== OBJECT_OUTLINE) found.push(color);
    }
    return found;
  }

  it.each([
    ['tree', paintTree()],
    ['bush', paintBush()],
    ['rock', paintRock()],
    ['sign', paintSign()],
    ['memory board', paintMemoryBoard()],
  ])('%s has a complete outline (no fill clipped at the canvas edge)', (_name, art) => {
    for (const edge of ['top', 'bottom', 'left', 'right'] as const) {
      expect(fillOnEdge(art, edge)).toEqual([]);
    }
  });

  it('fence rails reach both sides so neighbouring fence pieces join up', () => {
    const fence = paintFence();
    expect(fillOnEdge(fence, 'left').length).toBeGreaterThan(0);
    expect(fillOnEdge(fence, 'right').length).toBeGreaterThan(0);
    expect(fillOnEdge(fence, 'top')).toEqual([]);
  });

  it.each([
    ['tree', paintTree()],
    ['bush', paintBush()],
    ['rock', paintRock()],
    ['fence', paintFence()],
    ['sign', paintSign()],
    ['memory board', paintMemoryBoard()],
  ])('%s rests on its bottom row', (_name, art) => {
    expect(opaqueRows(art).at(-1)).toBe(art.height - 1);
  });
});
