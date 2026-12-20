import { describe, expect, it } from 'vitest';
import { PixelBuffer } from '../src/game/art/pixelBuffer';
import {
  FONT_CHARACTERS,
  FONT_HEIGHT,
  drawText,
  drawTextCentered,
  textWidth,
} from '../src/game/art/pixelFont';

function inked(art: PixelBuffer): { left: number; right: number; top: number; bottom: number } {
  let [left, right, top, bottom] = [Infinity, -Infinity, Infinity, -Infinity];
  for (let y = 0; y < art.height; y++) {
    for (let x = 0; x < art.width; x++) {
      if (!art.isOpaque(x, y)) continue;
      left = Math.min(left, x);
      right = Math.max(right, x);
      top = Math.min(top, y);
      bottom = Math.max(bottom, y);
    }
  }
  return { left, right, top, bottom };
}

describe('pixel font', () => {
  it('has every letter and digit, each one line high', () => {
    for (const character of 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789') {
      expect(FONT_CHARACTERS).toContain(character);
      const art = new PixelBuffer(8, 8);
      drawText(art, character, 0, 0, '#000000');
      const box = inked(art);
      expect(box.top, character).toBe(0);
      expect(box.bottom, character).toBe(FONT_HEIGHT - 1);
      expect(box.right - box.left + 1, character).toBe(textWidth(character));
    }
  });

  it('measures text exactly as it draws it', () => {
    for (const text of ['THORNTON PARK', 'Beachwood', 'SOLON', '20:00', 'A & B']) {
      const art = new PixelBuffer(120, 8);
      drawText(art, text, 0, 0, '#000000');
      const box = inked(art);
      expect(box.left, text).toBe(0);
      expect(box.right + 1, text).toBe(textWidth(text));
    }
    expect(textWidth('')).toBe(0);
    // Lowercase is drawn as capitals.
    expect(textWidth('solon')).toBe(textWidth('SOLON'));
  });

  it('centers text on a point', () => {
    const art = new PixelBuffer(40, 8);
    drawTextCentered(art, 'HOME', 20, 1, '#000000');
    const box = inked(art);
    expect(Math.abs((box.left + box.right + 1) / 2 - 20)).toBeLessThanOrEqual(0.5);
    expect(box.top).toBe(1);
  });
});
