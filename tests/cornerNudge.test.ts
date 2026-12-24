import { describe, expect, it } from 'vitest';
import { cornerNudge } from '../src/game/utils/cornerNudge';
import { rectsOverlap, type Rect } from '../src/game/utils/geometry';

/** Feet 10 × 6, like the characters'. */
const feetAt = (x: number, y: number): Rect => ({ x, y, width: 10, height: 6 });
const world =
  (...solids: Rect[]) =>
  (rect: Rect): boolean =>
    solids.some((solid) => rectsOverlap(rect, solid));

describe('cornerNudge', () => {
  // A post 4 wide and 3 deep, its top-left at (20, 10).
  const post = { x: 20, y: 10, width: 4, height: 3 };

  it('slips her past the corner of a post she walks up into', () => {
    // Walking up, feet just under the post, overlapping its left edge by 2 px.
    const feet = feetAt(12, 13);
    expect(cornerNudge(feet, { x: 0, y: -1 }, world(post))).toEqual({ x: -1, y: 0 });
    // Overlapping its right edge: the other way.
    expect(cornerNudge(feetAt(22, 13), { x: 0, y: -1 }, world(post))).toEqual({ x: 1, y: 0 });
  });

  it('works left and right too', () => {
    // A wall 16 tall at x 40; walking right with feet 3 px above its top.
    const wall = { x: 40, y: 20, width: 16, height: 16 };
    expect(cornerNudge(feetAt(30, 17), { x: 1, y: 0 }, world(wall))).toEqual({ x: 0, y: -1 });
    expect(cornerNudge(feetAt(30, 33), { x: 1, y: 0 }, world(wall))).toEqual({ x: 0, y: 1 });
  });

  it('does nothing when the way is clear, diagonal, or too wide to slip past', () => {
    const wall = { x: 0, y: 0, width: 64, height: 16 };
    expect(cornerNudge(feetAt(100, 16), { x: 0, y: -1 }, world(wall))).toBeNull();
    expect(cornerNudge(feetAt(20, 16), { x: 0, y: -1 }, world(wall))).toBeNull();
    expect(cornerNudge(feetAt(58, 16), { x: 0.7, y: -0.7 }, world(wall))).toBeNull();
    expect(cornerNudge(feetAt(20, 16), { x: 0, y: 0 }, world(wall))).toBeNull();
  });

  it('does not choose when she walks straight at the middle of a post', () => {
    // A post as wide as her feet, dead ahead: both sides are 10 px away (past reach).
    const wide = { x: 20, y: 10, width: 10, height: 3 };
    expect(cornerNudge(feetAt(20, 13), { x: 0, y: -1 }, world(wide))).toBeNull();
    // A thin post exactly centered: both sides equally near.
    const thin = { x: 23, y: 10, width: 4, height: 3 };
    expect(cornerNudge(feetAt(20, 13), { x: 0, y: -1 }, world(thin))).toBeNull();
  });

  it('never nudges her into something beside her or into a gap too narrow', () => {
    // The post's corner is on her left, but a wall stands right beside her on the left.
    const beside = { x: 4, y: 0, width: 8, height: 40 };
    expect(cornerNudge(feetAt(12, 13), { x: 0, y: -1 }, world(post, beside))).toBeNull();
    // Two posts with a 6 px gap between them: her 10 px feet can't pass, so no nudge.
    const left = { x: 0, y: 10, width: 14, height: 3 };
    const right = { x: 20, y: 10, width: 14, height: 3 };
    expect(cornerNudge(feetAt(12, 13), { x: 0, y: -1 }, world(left, right))).toBeNull();
  });
});
