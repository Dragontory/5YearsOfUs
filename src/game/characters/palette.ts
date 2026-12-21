import type { Palette } from '../art/pixelGrid';
import { lightness, mix, shade } from '../utils/color';
import type { CharacterAppearance } from './types';

/** What is worn under an open jacket when the character file doesn't say. */
export const DEFAULT_INNER_TOP = '#f4ead8';

/** Skate boots when the character file doesn't say: figure skates, or hockey skates. */
export const DEFAULT_SKATES: Readonly<Record<CharacterAppearance['body'], string>> = {
  female: '#f2ede4',
  male: '#4a5d82',
};

/** Steel skate blades, the same for everyone. */
const BLADE = { light: '#b4bec9', dark: '#7d8896' } as const;

/** Shared outline color for all characters, so they read as one cast. */
export const CHARACTER_OUTLINE = '#22161f';

/**
 * Maps the symbols used in the character part grids to colors for one character.
 *
 *   o outline        s/S skin (+shade)        E/e eye (upper/lower pixel)
 *   r blush          m mouth                  h/H/d hair (base/highlight/shade)
 *   t/T top          a/A sleeve (upper arm)   f/F forearm (sleeve or skin)
 *   p/P bottom       l/L lower leg            k/K skirt          x/X shoes
 *   i/I inner top (under a jacket)            w drawstrings (hoodie)
 *   u   cuff (joggers)                        n faded denim (jeans)
 *   v/V skate boot (+shade)                   b/B skate blade (+shade)
 *   g/G backpack (+shade)
 */
export function buildCharacterPalette(
  appearance: CharacterAppearance,
  options: { blink?: boolean } = {},
): Palette {
  const { skin, eyes, hair, top, bottom, shoes } = appearance;
  const skinShade = shade(skin, -0.1);
  const topShade = shade(top.color, -0.12);
  const bottomShade = shade(bottom.color, -0.12);
  const longSleeves = top.style !== 'tee';
  const coveredLegs = bottom.style !== 'skirt' && bottom.style !== 'shorts';
  const inner = top.inner ?? DEFAULT_INNER_TOP;
  const skates = appearance.skates ?? DEFAULT_SKATES[appearance.body];

  return {
    o: CHARACTER_OUTLINE,
    s: skin,
    S: skinShade,
    // Blinking: the upper eye pixel takes the skin color, leaving a closed-eye line.
    E: options.blink ? skinShade : eyes,
    e: eyes,
    r: mix(skin, '#f2788a', 0.4),
    m: mix(skin, '#b5505d', 0.45),
    h: hair.color,
    H: shade(hair.color, 0.12),
    d: shade(hair.color, -0.07),
    t: top.color,
    T: topShade,
    a: top.color,
    A: topShade,
    f: longSleeves ? top.color : skin,
    F: longSleeves ? topShade : skinShade,
    p: bottom.color,
    P: bottomShade,
    l: coveredLegs ? bottom.color : skin,
    L: coveredLegs ? bottomShade : skinShade,
    k: bottom.color,
    K: bottomShade,
    x: shoes,
    X: shade(shoes, -0.12),
    i: inner,
    I: shade(inner, -0.1),
    w: mix(top.color, '#ffffff', 0.6),
    // Cuffs read as a band: lighter on dark fabric, darker on light fabric.
    u: shade(bottom.color, lightness(bottom.color) < 0.25 ? 0.16 : -0.16),
    n: mix(bottom.color, '#dfe8f2', 0.28),
    v: skates,
    V: shade(skates, lightness(skates) > 0.8 ? -0.1 : -0.12),
    b: BLADE.light,
    B: BLADE.dark,
    g: appearance.bag ?? top.color,
    G: shade(appearance.bag ?? top.color, -0.18),
  };
}
