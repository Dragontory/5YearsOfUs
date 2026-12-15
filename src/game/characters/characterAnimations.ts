/**
 * Animation timing, independent of Phaser so the dev character viewer can play the
 * exact same sequences. `column` indexes FRAME_POSES in characterSheet.ts.
 */
export interface AnimationStep {
  readonly column: number;
  /** How long this frame shows, in milliseconds. */
  readonly duration: number;
}

export type CharacterAnimationName = 'idle' | 'walk';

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
};
