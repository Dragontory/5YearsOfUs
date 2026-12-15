import { describe, expect, it } from 'vitest';
import { getMovementVector, type DirectionalInput } from '../src/game/utils/movement';

const none: DirectionalInput = { up: false, down: false, left: false, right: false };

describe('getMovementVector', () => {
  it('is zero when nothing is held', () => {
    expect(getMovementVector(none)).toEqual({ x: 0, y: 0 });
  });

  it.each([
    ['up', { x: 0, y: -1 }],
    ['down', { x: 0, y: 1 }],
    ['left', { x: -1, y: 0 }],
    ['right', { x: 1, y: 0 }],
  ] as const)('moves %s at full speed', (direction, expected) => {
    expect(getMovementVector({ ...none, [direction]: true })).toEqual(expected);
  });

  it('normalizes diagonals so they are not faster than straight lines', () => {
    const vector = getMovementVector({ ...none, up: true, right: true });
    expect(Math.hypot(vector.x, vector.y)).toBeCloseTo(1);
    expect(vector.x).toBeCloseTo(Math.SQRT1_2);
    expect(vector.y).toBeCloseTo(-Math.SQRT1_2);
  });

  it('cancels opposite directions', () => {
    expect(getMovementVector({ up: true, down: true, left: true, right: true })).toEqual({
      x: 0,
      y: 0,
    });
    expect(getMovementVector({ ...none, left: true, right: true, down: true })).toEqual({
      x: 0,
      y: 1,
    });
  });
});
