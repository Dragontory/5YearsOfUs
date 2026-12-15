import { describe, expect, it } from 'vitest';
import { centerToScroll, clampCameraCenter, easeToward } from '../src/game/utils/camera';

describe('easeToward', () => {
  it('halves the remaining distance every half-life, regardless of frame rate', () => {
    expect(easeToward(0, 100, 90, 90)).toBeCloseTo(50);
    // Two 45 ms frames land in the same place as one 90 ms frame.
    expect(easeToward(easeToward(0, 100, 45, 90), 100, 45, 90)).toBeCloseTo(50);
  });

  it('snaps with a zero half-life and settles exactly when very close', () => {
    expect(easeToward(0, 100, 16, 0)).toBe(100);
    expect(easeToward(99.995, 100, 16, 90)).toBe(100);
  });

  it('does not move on a zero-length frame', () => {
    expect(easeToward(10, 100, 0, 90)).toBe(10);
  });
});

describe('clampCameraCenter', () => {
  it('leaves centers inside the world alone', () => {
    expect(clampCameraCenter(320, 480, 640)).toBe(320);
  });

  it('stops at the world edges', () => {
    expect(clampCameraCenter(10, 480, 640)).toBe(240);
    expect(clampCameraCenter(630, 480, 640)).toBe(400);
  });

  it('centers worlds smaller than the view', () => {
    expect(clampCameraCenter(50, 480, 320)).toBe(160);
  });
});

describe('centerToScroll', () => {
  it('always returns whole pixels', () => {
    expect(centerToScroll(300.4, 480)).toBe(60);
    expect(centerToScroll(300.6, 480)).toBe(61);
    expect(Number.isInteger(centerToScroll(123.456, 270))).toBe(true);
  });
});
