import { describe, expect, it } from 'vitest';
import { closestPointOnRect, rectAboveBase } from '../src/game/utils/geometry';

describe('closestPointOnRect', () => {
  const rect = { x: 10, y: 20, width: 30, height: 10 };

  it('returns the point itself when inside', () => {
    expect(closestPointOnRect({ x: 15, y: 25 }, rect)).toEqual({ x: 15, y: 25 });
  });

  it('clamps points outside to the nearest edge or corner', () => {
    expect(closestPointOnRect({ x: 20, y: 0 }, rect)).toEqual({ x: 20, y: 20 });
    expect(closestPointOnRect({ x: 100, y: 25 }, rect)).toEqual({ x: 40, y: 25 });
    expect(closestPointOnRect({ x: 0, y: 100 }, rect)).toEqual({ x: 10, y: 30 });
  });
});

describe('rectAboveBase', () => {
  it('centers the rectangle on the base point with its bottom edge on it', () => {
    expect(rectAboveBase({ x: 50, y: 80 }, 10, 6)).toEqual({ x: 45, y: 74, width: 10, height: 6 });
  });
});
