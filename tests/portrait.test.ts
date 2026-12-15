import { describe, expect, it } from 'vitest';
import {
  paintIcon,
  paintPanel,
  paintPhotoPlaceholder,
  paintPlate,
  paintPortraitFrame,
  UI_ICONS,
  type UiIcon,
} from '../src/game/art/uiArt';
import { EXPRESSIONS, isExpression } from '../src/game/characters/expressions';
import { composePortrait, PORTRAIT_SIZE } from '../src/game/characters/portrait';
import type { CharacterAppearance, HairStyle } from '../src/game/characters/types';
import { CHARACTERS } from '../src/game/config/characters';
import type { PixelBuffer } from '../src/game/art/pixelBuffer';

const HAIR_STYLES: readonly HairStyle[] = ['long', 'bob', 'short', 'fluffy'];

function pixels(art: PixelBuffer): (string | null)[] {
  const out: (string | null)[] = [];
  for (let y = 0; y < art.height; y++) for (let x = 0; x < art.width; x++) out.push(art.get(x, y));
  return out;
}

function differs(a: PixelBuffer, b: PixelBuffer): boolean {
  const pa = pixels(a);
  const pb = pixels(b);
  return pa.some((value, i) => value !== pb[i]);
}

describe('portraits', () => {
  const appearances = Object.values(CHARACTERS).map((c) => c.appearance as CharacterAppearance);
  const variants = appearances.flatMap((appearance) =>
    HAIR_STYLES.map((style) => ({ ...appearance, hair: { ...appearance.hair, style } })),
  );

  it.each(EXPRESSIONS)(
    '%s: every body and hairstyle composes a full-size portrait',
    (expression) => {
      for (const appearance of variants) {
        for (const frame of [{}, { blink: true }, { talking: true }]) {
          const art = composePortrait(appearance, expression, frame);
          expect(art.width).toBe(PORTRAIT_SIZE);
          expect(art.height).toBe(PORTRAIT_SIZE);
          // The bust reaches the bottom edge (the frame crops it there).
          expect(art.isOpaque(PORTRAIT_SIZE / 2, PORTRAIT_SIZE - 1)).toBe(true);
        }
      }
    },
  );

  it('each expression looks different, and so do blink and talking frames', () => {
    const appearance = CHARACTERS.her.appearance;
    const neutral = composePortrait(appearance, 'neutral', {});
    for (const expression of EXPRESSIONS.filter((e) => e !== 'neutral')) {
      expect(differs(composePortrait(appearance, expression, {}), neutral)).toBe(true);
    }
    expect(differs(composePortrait(appearance, 'neutral', { blink: true }), neutral)).toBe(true);
    expect(differs(composePortrait(appearance, 'neutral', { talking: true }), neutral)).toBe(true);
  });

  it('uses the configured colors', () => {
    const art = composePortrait(CHARACTERS.him.appearance, 'neutral', {});
    const colors = new Set(pixels(art));
    expect(colors.has(CHARACTERS.him.appearance.skin)).toBe(true);
    expect(colors.has(CHARACTERS.him.appearance.hair.color)).toBe(true);
  });

  it('recognizes expression names', () => {
    expect(isExpression('happy')).toBe(true);
    expect(isExpression('angry')).toBe(false);
    expect(isExpression(3)).toBe(false);
  });
});

describe('UI art', () => {
  // Nine-slice art is stretched between its corners, so the middle of every edge must
  // look the same all along (otherwise stretching smears a detail).
  it.each([
    ['panel', paintPanel(), 4],
    ['name plate', paintPlate(), 3],
    ['portrait frame', paintPortraitFrame(), 2],
  ])('%s stretches cleanly (border %i)', (_name, art, border) => {
    for (let y = 0; y < art.height; y++) {
      for (let x = border; x < art.width - border; x++) {
        expect(art.get(x, y)).toBe(art.get(border, y));
      }
    }
    for (let x = 0; x < art.width; x++) {
      for (let y = border; y < art.height - border; y++) {
        expect(art.get(x, y)).toBe(art.get(x, border));
      }
    }
  });

  it('portrait frame has a transparent middle (the portrait shows through)', () => {
    const frame = paintPortraitFrame();
    expect(frame.isOpaque(2, 2)).toBe(false);
    expect(frame.isOpaque(0, 2)).toBe(true);
  });

  it('draws every icon and the missing-photo picture', () => {
    for (const icon of Object.keys(UI_ICONS) as UiIcon[]) {
      expect(pixels(paintIcon(icon, '#fff')).some((p) => p !== null)).toBe(true);
    }
    const placeholder = paintPhotoPlaceholder();
    expect(pixels(placeholder).every((p) => p !== null)).toBe(true);
  });
});
