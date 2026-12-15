import { describe, expect, it } from 'vitest';
import { isHexColor, lightness, mix, parseHex, shade, toHex } from '../src/game/utils/color';

describe('color helpers', () => {
  it('parses 3- and 6-digit hex colors', () => {
    expect(parseHex('#ff8000')).toEqual({ r: 255, g: 128, b: 0 });
    expect(parseHex('#F80')).toEqual({ r: 255, g: 136, b: 0 });
  });

  it('rejects malformed colors with a helpful message', () => {
    expect(() => parseHex('pink')).toThrow(/not a hex color/);
    expect(() => parseHex('#12345')).toThrow();
    expect(isHexColor('#abcdef')).toBe(true);
    expect(isHexColor('abcdef')).toBe(false);
  });

  it('round-trips through hex', () => {
    expect(toHex(parseHex('#3b2c3e'))).toBe('#3b2c3e');
  });

  it('mixes linearly', () => {
    expect(mix('#000000', '#ffffff', 0)).toBe('#000000');
    expect(mix('#000000', '#ffffff', 1)).toBe('#ffffff');
    expect(mix('#000000', '#ffffff', 0.5)).toBe('#808080');
  });

  it('shades darker and lighter while staying valid', () => {
    for (const base of ['#ee9fb3', '#3b2c3e', '#86b3d9', '#f3cfae', '#808080']) {
      const dark = shade(base, -0.12);
      const light = shade(base, 0.12);
      expect(isHexColor(dark) && isHexColor(light)).toBe(true);
      expect(lightness(dark)).toBeLessThan(lightness(base));
      expect(lightness(light)).toBeGreaterThan(lightness(base));
    }
  });

  it('clamps at black and white', () => {
    expect(shade('#000000', -0.5)).toBe('#000000');
    expect(lightness(shade('#ffffff', 0.5))).toBeCloseTo(1);
  });
});
