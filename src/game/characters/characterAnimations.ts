/**
 * Animation timing, independent of Phaser so the dev character viewer can play the
 * exact same sequences. `column` indexes FRAME_POSES in characterSheet.ts.
 */
export interface AnimationStep {
  readonly column: number;
  /** How long this frame shows, in milliseconds. */
  readonly duration: number;
}

export type CharacterAnimationName = 'idle' | 'walk' | 'skate-idle' | 'skate-glide' | 'skate';

export const CHARACTER_ANIMATIONS: Readonly<
  Record<CharacterAnimationName, readonly AnimationStep[]>
> = {
  // Gentle breathing with an occasional blink.
  idle: [
    { column: 0, duration: 900 },
    { column: 1, duration: 650 },
    { column: 0, duration: 1100 },
    { column: 2, duration: 130 },
    { column: 0, duration: 700 },
    { column: 1, duration: 650 },
  ],
  // Stride, pass, other stride, pass. ~3.5 steps per second at walking speed.
  walk: [
    { column: 3, duration: 145 },
    { column: 0, duration: 145 },
    { column: 4, duration: 145 },
    { column: 0, duration: 145 },
  ],
  // Standing on skates: the same breathing and blinking.
  'skate-idle': [
    { column: 5, duration: 900 },
    { column: 6, duration: 650 },
    { column: 5, duration: 1100 },
    { column: 7, duration: 130 },
    { column: 5, duration: 700 },
    { column: 6, duration: 650 },
  ],
  // Coasting: leaning into the glide, feet together.
  'skate-glide': [{ column: 8, duration: 1000 }],
  // Long, unhurried strides with a glide between: slower steps than walking, faster travel.
  skate: [
    { column: 9, duration: 230 },
    { column: 8, duration: 190 },
    { column: 10, duration: 230 },
    { column: 8, duration: 190 },
  ],
};
