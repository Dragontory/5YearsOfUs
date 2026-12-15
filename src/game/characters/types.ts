import type { Expression } from './expressions';

/** Body builds. They differ in height (2 px) and shoulder width. */
export type BodyType = 'female' | 'male';

export type HairStyle = 'long' | 'bob' | 'short' | 'fluffy';

/** `sweater` has long sleeves; `tee` shows the forearms. */
export type TopStyle = 'tee' | 'sweater';

/** `pants` cover the legs; `skirt` and `shorts` show the lower legs. */
export type BottomStyle = 'pants' | 'skirt' | 'shorts';

/**
 * Everything needed to draw a character. Only base colors are given; shading and
 * highlights are derived automatically. Colors are hex strings like "#3a2b3c".
 */
export interface CharacterAppearance {
  readonly body: BodyType;
  readonly skin: string;
  readonly eyes: string;
  readonly hair: { readonly style: HairStyle; readonly color: string };
  readonly top: { readonly style: TopStyle; readonly color: string };
  readonly bottom: { readonly style: BottomStyle; readonly color: string };
  readonly shoes: string;
}

export interface CharacterDefinition {
  /** Stable identifier used by code and (later) content files. Never shown to the player. */
  readonly id: string;
  /** Name shown in dialogue. */
  readonly name: string;
  readonly appearance: CharacterAppearance;
  /**
   * Optional hand-made portrait images per expression (paths inside `public/`), used
   * instead of the generated portraits. Missing expressions fall back to `neutral`,
   * then to the generated portrait.
   */
  readonly portraits?: Partial<Record<Expression, string>>;
}

/** The three drawn views; "left" is the mirrored side view. */
export type View = 'front' | 'side' | 'back';

export type LegPose = 'stand' | 'stepA' | 'stepB';
export type ArmPose = 'stand' | 'swingA' | 'swingB';
