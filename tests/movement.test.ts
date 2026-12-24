import { describe, expect, it } from 'vitest';
import { getMovementVector, type DirectionalInput } from '../src/game/utils/movement';
import { SLIP, SlipPast } from '../src/game/utils/followTrail';
import { GAME_CONFIG } from '../src/game/config/gameConfig';
import { PROP_SPECS, isSolidProp, type PropKind } from '../src/game/maps/props';
import { SKATING } from '../src/game/utils/skating';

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

describe('slipping past him while he follows', () => {
  const her = { x: 100, y: 100 };
  const beside = { x: 110, y: 100 };
  const right = { x: 1, y: 0 };
  const still = { x: 0, y: 0 };

  it('stops her at him for a bump, and lets her through when she pushes on', () => {
    const slip = new SlipPast();
    expect(slip.update(her, beside, right, SLIP.ms - 50)).toBe(true);
    // Letting go, then pushing again, starts over.
    expect(slip.update(her, beside, still, 16)).toBe(true);
    expect(slip.update(her, beside, right, SLIP.ms - 16)).toBe(true);
    expect(slip.update(her, beside, right, 16)).toBe(false);
    expect(slip.isSlipping).toBe(true);
    // Overlapping him, she stays free until their feet are apart again.
    expect(slip.update({ x: 108, y: 100 }, beside, still, 500)).toBe(false);
    expect(slip.update({ x: 122, y: 100 }, beside, right, 16)).toBe(true);
    expect(slip.isSlipping).toBe(false);
  });

  it('only counts pushing into him: walking away, or beside him, is not', () => {
    const slip = new SlipPast();
    expect(slip.update(her, beside, { x: -1, y: 0 }, 5000)).toBe(true);
    expect(slip.update(her, { x: 100, y: 120 }, { x: 0, y: 1 }, 5000)).toBe(true);
    expect(slip.update(her, beside, { x: 0, y: -1 }, 5000)).toBe(true);
    expect(slip.isSlipping).toBe(false);
  });

  it('starts over when reset', () => {
    const slip = new SlipPast();
    slip.update(her, beside, right, SLIP.ms);
    expect(slip.isSlipping).toBe(true);
    slip.reset();
    expect(slip.isSlipping).toBe(false);
    expect(slip.update(her, beside, right, 16)).toBe(true);
  });
});

describe('long frames', () => {
  it('never let anyone step through the thinnest solid thing, even on a struggling phone', () => {
    // The fastest movers: him catching up with her (on foot or skating) and the kitten.
    const fastest = Math.max(GAME_CONFIG.playerSpeed * 1.25, SKATING.maxSpeed * 1.25, 95);
    const longestStep = fastest / GAME_CONFIG.minFps;
    const solid = Object.entries(PROP_SPECS).filter(([kind]) => isSolidProp(kind as PropKind));
    const shallowest = Math.min(...solid.map(([, spec]) => spec.body.height));
    const narrowest = Math.min(...solid.map(([, spec]) => spec.body.width));
    // While the feet overlap something, the physics pushes them back the way they came.
    expect(longestStep).toBeLessThan(shallowest + GAME_CONFIG.feetBody.height);
    expect(longestStep).toBeLessThan(narrowest + GAME_CONFIG.feetBody.width);
    // Ordinary phones (20 frames a second and up) still play in real time.
    expect(GAME_CONFIG.minFps).toBeLessThanOrEqual(20);
  });
});
