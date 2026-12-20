import { describe, expect, it } from 'vitest';
import { Loop, clampToRect, insetRect } from '../src/game/maps/ice';
import { LapTracker, companionTarget } from '../src/game/minigames/skating/lap';
import { SKATING, SWERVE, skateVelocity, swerveAround } from '../src/game/utils/skating';
import type { Vector2Like } from '../src/game/utils/movement';

const speed = (v: Vector2Like): number => Math.hypot(v.x, v.y);

/** Runs the ice physics for `seconds` in steps of `step`, returning velocity and distance. */
function skate(
  seconds: number,
  direction: Vector2Like,
  start: Vector2Like = { x: 0, y: 0 },
  step = 1 / 60,
  options: { braking?: boolean } = {},
): { velocity: Vector2Like; distance: number } {
  let velocity = start;
  let distance = 0;
  for (let t = 0; t < seconds - 1e-9; t += step) {
    velocity = skateVelocity(velocity, direction, step, options);
    distance += speed(velocity) * step;
  }
  return { velocity, distance };
}

describe('ice physics', () => {
  const right = { x: 1, y: 0 };

  it('builds up speed over most of a second, never past the top speed', () => {
    expect(speed(skate(0.1, right).velocity)).toBeLessThan(SKATING.maxSpeed * 0.35);
    expect(speed(skate(0.8, right).velocity)).toBeGreaterThan(SKATING.maxSpeed * 0.9);
    expect(speed(skate(10, right).velocity)).toBeLessThanOrEqual(SKATING.maxSpeed);
    // Diagonals are no faster.
    const diagonal = { x: Math.SQRT1_2, y: Math.SQRT1_2 };
    expect(speed(skate(10, diagonal).velocity)).toBeLessThanOrEqual(SKATING.maxSpeed + 1e-9);
  });

  it('glides to a stop within about three tiles when the keys are let go', () => {
    const full = { x: SKATING.maxSpeed, y: 0 };
    const coast = skate(3, { x: 0, y: 0 }, full);
    expect(coast.velocity).toEqual({ x: 0, y: 0 });
    expect(coast.distance).toBeGreaterThan(16);
    expect(coast.distance).toBeLessThan(48);
    expect(skate(2, { x: 0, y: 0 }, full).velocity).toEqual({ x: 0, y: 0 });
  });

  it('turns around in well under a second', () => {
    const full = { x: SKATING.maxSpeed, y: 0 };
    expect(skate(0.25, { x: -1, y: 0 }, full).velocity.x).toBeLessThan(0);
  });

  it('stops quickly while something holds her still', () => {
    const full = { x: SKATING.maxSpeed, y: 0 };
    const held = skate(0.6, right, full, 1 / 60, { braking: true });
    expect(held.velocity).toEqual({ x: 0, y: 0 });
    expect(held.distance).toBeLessThan(12);
  });

  it('is the same at any frame rate', () => {
    const fast = skate(0.5, right, { x: 0, y: 0 }, 1 / 120).velocity;
    const slow = skate(0.5, right, { x: 0, y: 0 }, 1 / 20).velocity;
    expect(slow.x).toBeCloseTo(fast.x, 6);
  });
});

describe('the loop around the rink', () => {
  const rect = { x: 100, y: 50, width: 200, height: 100 };
  const loop = new Loop(rect, 30);

  it('measures its length', () => {
    expect(loop.length).toBeCloseTo(2 * 140 + 2 * 40 + 2 * Math.PI * 30, 6);
  });

  it('runs counterclockwise around the rectangle without jumps', () => {
    expect(loop.at(0)).toMatchObject({ x: 270, y: 50 });
    expect(loop.at(0).heading).toBeCloseTo(Math.PI, 6);
    let previous = loop.at(0);
    for (let d = 1; d <= loop.length + 1; d += 1) {
      const point = loop.at(d);
      expect(Math.hypot(point.x - previous.x, point.y - previous.y)).toBeLessThanOrEqual(1.0001);
      // Always on or inside the rectangle.
      expect(point.x).toBeGreaterThanOrEqual(rect.x - 1e-9);
      expect(point.x).toBeLessThanOrEqual(rect.x + rect.width + 1e-9);
      expect(point.y).toBeGreaterThanOrEqual(rect.y - 1e-9);
      expect(point.y).toBeLessThanOrEqual(rect.y + rect.height + 1e-9);
      // The heading points from the previous point to this one.
      const travel = Math.atan2(point.y - previous.y, point.x - previous.x);
      const diff = Math.atan2(Math.sin(travel - point.heading), Math.cos(travel - point.heading));
      expect(Math.abs(diff)).toBeLessThan(0.05);
      previous = point;
    }
    // Down the left side, along the bottom to the right.
    const left = loop.at(140 + 15 * Math.PI + 20);
    expect(left.x).toBeCloseTo(100, 6);
    expect(left.y).toBeCloseTo(100, 6);
    expect(loop.at(loop.length / 2 + 70).y).toBeCloseTo(150, 6);
  });

  it('copes with a corner radius too big for the rectangle', () => {
    const round = new Loop({ x: 0, y: 0, width: 40, height: 20 }, 50);
    expect(round.radius).toBe(10);
    expect(Number.isFinite(round.at(13).x)).toBe(true);
  });
});

describe('skating a lap together', () => {
  const center = { x: 0, y: 0 };

  it('counts a lap in either direction, and going back undoes it', () => {
    const lap = new LapTracker(center);
    for (let i = 0; i <= 64; i++) {
      const angle = (i / 64) * 2 * Math.PI;
      lap.update({ x: Math.cos(angle) * 100, y: Math.sin(angle) * 60 });
    }
    expect(lap.laps).toBeCloseTo(1, 6);

    const back = new LapTracker(center);
    for (let i = 0; i <= 32; i++) {
      const angle = -(i / 64) * 2 * Math.PI;
      back.update({ x: Math.cos(angle) * 100, y: Math.sin(angle) * 100 });
    }
    expect(back.laps).toBeCloseTo(0.5, 6);
    for (let i = 32; i >= 16; i--) {
      const angle = -(i / 64) * 2 * Math.PI;
      back.update({ x: Math.cos(angle) * 100, y: Math.sin(angle) * 100 });
    }
    expect(back.laps).toBeCloseTo(0.25, 6);
  });

  it('ignores spinning on the spot in the middle', () => {
    const lap = new LapTracker(center, 24);
    for (let i = 0; i <= 64; i++) {
      const angle = (i / 64) * 2 * Math.PI;
      lap.update({ x: Math.cos(angle) * 10, y: Math.sin(angle) * 10 });
    }
    expect(lap.laps).toBe(0);
  });

  it('puts him beside her on the side toward the middle, clear of the boards', () => {
    const ice = { x: 0, y: 0, width: 400, height: 200 };
    const middle = { x: 200, y: 100 };
    // Skating right along the top: the middle is below her.
    // (Across the screen he drops back further, so she doesn't hide him.)
    expect(companionTarget({ x: 100, y: 40 }, { x: 1, y: 0 }, middle, ice)).toEqual({
      x: 88,
      y: 56,
    });
    // Skating left along the bottom: the middle is above her.
    expect(companionTarget({ x: 300, y: 160 }, { x: -1, y: 0 }, middle, ice)).toEqual({
      x: 312,
      y: 144,
    });
    // Skating up the right side: the middle is to her left; he is just behind.
    expect(companionTarget({ x: 380, y: 100 }, { x: 0, y: -1 }, middle, ice)).toEqual({
      x: 364,
      y: 103,
    });
    // Hugging the boards in a corner, he stays on the ice.
    const target = companionTarget({ x: 4, y: 4 }, { x: 0, y: -1 }, middle, ice);
    expect(target.x).toBeGreaterThanOrEqual(12);
    expect(target.y).toBeGreaterThanOrEqual(12);
  });

  it('insets and clamps rectangles', () => {
    expect(insetRect({ x: 0, y: 0, width: 10, height: 100 }, 8)).toEqual({
      x: 5,
      y: 8,
      width: 0,
      height: 84,
    });
    expect(clampToRect({ x: -5, y: 50 }, { x: 0, y: 0, width: 10, height: 10 })).toEqual({
      x: 0,
      y: 10,
    });
  });
});

describe('background skaters passing people', () => {
  // Skating right along the bottom of the rink: the middle is up (negative y).
  const lane = { x: 100, y: 200 };
  const heading = { x: 1, y: 0 };
  const inward = { x: 0, y: -1 };
  const swerve = (others: { x: number; y: number }[], current = 0): number =>
    swerveAround(lane, heading, inward, current, others);

  it('keeps to its lane when nobody is in the way', () => {
    expect(swerve([])).toBe(0);
    // Behind it, far ahead, or well to the side: no need to swerve.
    expect(swerve([{ x: 60, y: 200 }])).toBe(0);
    expect(swerve([{ x: 200, y: 200 }])).toBe(0);
    expect(swerve([{ x: 110, y: 160 }])).toBe(0);
  });

  it('passes someone in its lane on the inside, with a berth', () => {
    expect(swerve([{ x: 112, y: 200 }])).toBe(SWERVE.berth);
  });

  it('passes on the outside when they are toward the middle and there is room', () => {
    // 10 px toward the middle: passing outside means 10 px toward the boards.
    expect(swerve([{ x: 112, y: 190 }])).toBe(-10);
    // 18 px in: it barely needs to leave its lane.
    expect(swerve([{ x: 112, y: 182 }])).toBe(-2);
    // Only 5 px in: the outside would take it too near the boards, so it goes inside.
    expect(swerve([{ x: 112, y: 195 }])).toBe(5 + SWERVE.berth);
  });

  it('never strays further than allowed', () => {
    const goal = swerve([
      { x: 112, y: 182 },
      { x: 118, y: 170 },
    ]);
    expect(goal).toBeLessThanOrEqual(SWERVE.inward);
  });
});
