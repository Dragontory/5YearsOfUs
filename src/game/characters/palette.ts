import type { Palette } from '../art/pixelGrid';
import { mix, shade } from '../utils/color';
import type { CharacterAppearance } from './types';

/** Shared outline color for all characters, so they read as one cast. */
export const CHARACTER_OUTLINE = '#22161f';

/**
 * Maps the symbols used in the character part grids to colors for one character.
 *
 *   o outline        s/S skin (+shade)        E/e eye (upper/lower pixel)
 *   r blush          m mouth                  h/H/d hair (base/highlight/shade)
 *   t/T top          a/A sleeve (upper arm)   f/F forearm (sleeve or skin)
 *   p/P bottom       l/L lower leg            k/K skirt          x/X shoes
 */
export function buildCharacterPalette(
  appearance: CharacterAppearance,
  options: { blink?: boolean } = {},
): Palette {
  const { skin, eyes, hair, top, bottom, shoes } = appearance;
  const skinShade = shade(skin, -0.1);
  const topShade = shade(top.color, -0.12);
  const bottomShade = shade(bottom.color, -0.12);
  const longSleeves = top.style === 'sweater';
  const coveredLegs = bottom.style === 'pants';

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
  };
}
