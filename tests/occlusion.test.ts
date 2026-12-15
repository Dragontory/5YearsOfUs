import { describe, expect, it } from 'vitest';
import { stepAlpha } from '../src/game/utils/fade';
import { isHiddenBehind } from '../src/game/utils/occlusion';

const tree = { left: 0, right: 32, top: 0, bottom: 48 };

describe('isHiddenBehind', () => {
  it('is true when overlapping and standing behind the base', () => {
    expect(isHiddenBehind({ left: 8, right: 24, top: 10, bottom: 42 }, 42, tree, 48)).toBe(true);
  });

  it('is false when standing in front of the base', () => {
    expect(isHiddenBehind({ left: 8, right: 24, top: 20, bottom: 52 }, 52, tree, 48)).toBe(false);
  });

  it('is false when not overlapping', () => {
    expect(isHiddenBehind({ left: 40, right: 56, top: 10, bottom: 42 }, 42, tree, 48)).toBe(false);
  });
});

describe('stepAlpha', () => {
  it('moves toward the target without overshooting', () => {
    expect(stepAlpha(1, 0.5, 100, 4)).toBeCloseTo(0.6);
    expect(stepAlpha(0.6, 0.5, 100, 4)).toBe(0.5);
    expect(stepAlpha(0.5, 1, 1000, 4)).toBe(1);
  });
});
