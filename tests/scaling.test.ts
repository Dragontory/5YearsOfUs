import { describe, expect, it } from 'vitest';
import { computeScale, type ScaleRequest } from '../src/game/utils/scaling';

const base = {
  baseWidth: 480,
  baseHeight: 270,
  devicePixelRatio: 1,
  mode: 'auto',
  minIntegerFill: 0.8,
} as const satisfies Partial<ScaleRequest>;

function scale(
  overrides: Partial<ScaleRequest> & Pick<ScaleRequest, 'viewportWidth' | 'viewportHeight'>,
) {
  return computeScale({ ...base, ...overrides });
}

describe('computeScale', () => {
  it('scales a 1080p window to exactly 4× with no wasted space', () => {
    const result = scale({ viewportWidth: 1920, viewportHeight: 1080 });
    expect(result.devicePixelsPerGamePixel).toBe(4);
    expect(result.pixelPerfect).toBe(true);
    expect(result.cssWidth).toBe(1920);
    expect(result.cssHeight).toBe(1080);
  });

  it('chooses whole device-pixel steps on a high-DPI laptop', () => {
    // 1440×780 CSS px at 2× DPR: fractional fit would be 5.78 device px per game pixel.
    const result = scale({ viewportWidth: 1440, viewportHeight: 780, devicePixelRatio: 2 });
    expect(result.devicePixelsPerGamePixel).toBe(5);
    expect(result.zoom).toBe(2.5);
    expect(result.cssWidth).toBe(1200);
    expect(result.cssHeight).toBe(675);
  });

  it('handles fractional device pixel ratios such as Windows 125% scaling', () => {
    const result = scale({ viewportWidth: 1536, viewportHeight: 730, devicePixelRatio: 1.25 });
    expect(result.devicePixelsPerGamePixel).toBe(3);
    expect(result.pixelPerfect).toBe(true);
    expect(result.zoom).toBeCloseTo(2.4);
  });

  it('falls back to a fractional fit in auto mode when integer scaling would waste too much space', () => {
    // Fit is 1.9; whole-step scaling (1×) would fill barely half the window.
    const result = scale({ viewportWidth: 912, viewportHeight: 513 });
    expect(result.devicePixelsPerGamePixel).toBeCloseTo(1.9);
    expect(result.pixelPerfect).toBe(false);
  });

  it('always uses whole steps in integer mode when at least 1× fits', () => {
    const result = scale({ viewportWidth: 912, viewportHeight: 513, mode: 'integer' });
    expect(result.devicePixelsPerGamePixel).toBe(1);
    expect(result.pixelPerfect).toBe(true);
  });

  it('fills the viewport in fit mode', () => {
    const result = scale({ viewportWidth: 1366, viewportHeight: 768, mode: 'fit' });
    expect(result.cssWidth).toBeCloseTo(1365.33, 1);
    expect(result.cssHeight).toBeCloseTo(768);
  });

  it('shrinks below 1× on a viewport smaller than the game, even in integer mode', () => {
    const result = scale({ viewportWidth: 240, viewportHeight: 135, mode: 'integer' });
    expect(result.devicePixelsPerGamePixel).toBeCloseTo(0.5);
    expect(result.cssWidth).toBeCloseTo(240);
  });

  it('is limited by the narrower dimension on a portrait phone', () => {
    const result = scale({ viewportWidth: 390, viewportHeight: 844, devicePixelRatio: 3 });
    // 390 × 3 / 480 = 2.4375 → 2 whole steps fill 82% → pixel-perfect in auto mode.
    expect(result.devicePixelsPerGamePixel).toBe(2);
    expect(result.cssWidth).toBeLessThanOrEqual(390);
  });

  it('does not produce a zero or invalid size for an empty container or bad DPR', () => {
    for (const request of [
      { viewportWidth: 0, viewportHeight: 0 },
      { viewportWidth: 800, viewportHeight: 600, devicePixelRatio: 0 },
      { viewportWidth: 800, viewportHeight: 600, devicePixelRatio: Number.NaN },
    ]) {
      const result = scale(request);
      expect(result.zoom).toBeGreaterThan(0);
      expect(Number.isFinite(result.cssWidth)).toBe(true);
    }
  });

  it('never makes the canvas larger than the available space', () => {
    for (const mode of ['integer', 'fit', 'auto'] as const) {
      for (const [w, h, dpr] of [
        [1280, 720, 1],
        [1366, 657, 1],
        [844, 390, 3],
        [1024, 1366, 2],
        [1707, 960, 1.5],
      ] as const) {
        const result = scale({ viewportWidth: w, viewportHeight: h, devicePixelRatio: dpr, mode });
        expect(result.cssWidth).toBeLessThanOrEqual(w + 1e-6);
        expect(result.cssHeight).toBeLessThanOrEqual(h + 1e-6);
      }
    }
  });
});
