import { describe, expect, it } from 'vitest';
import { resolveFacing } from '../src/game/utils/facing';

describe('resolveFacing', () => {
  it('keeps the previous facing when not moving', () => {
    expect(resolveFacing({ x: 0, y: 0 }, 'left')).toBe('left');
  });

  it('faces the direction of straight movement', () => {
    expect(resolveFacing({ x: 1, y: 0 }, 'down')).toBe('right');
    expect(resolveFacing({ x: -1, y: 0 }, 'down')).toBe('left');
    expect(resolveFacing({ x: 0, y: -1 }, 'down')).toBe('up');
    expect(resolveFacing({ x: 0, y: 1 }, 'up')).toBe('down');
  });

  it('keeps a facing that matches one of the diagonal directions (no flicker)', () => {
    const diagonal = { x: Math.SQRT1_2, y: -Math.SQRT1_2 };
    expect(resolveFacing(diagonal, 'up')).toBe('up');
    expect(resolveFacing(diagonal, 'right')).toBe('right');
  });

  it('prefers the side view when a diagonal starts from an unrelated facing', () => {
    expect(resolveFacing({ x: -Math.SQRT1_2, y: Math.SQRT1_2 }, 'up')).toBe('left');
  });
});
