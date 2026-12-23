import type { Expression } from './expressions';

/** Body builds. They differ in height (2 px) and shoulder width. */
export type BodyType = 'female' | 'male';

/**
 * `muscular` gives the male body broad shoulders, big arms and a chest you can see
 * through the top. The female body is drawn the same either way.
 */
export type Build = 'regular' | 'muscular';

export type HairStyle = 'long' | 'bob' | 'short' | 'fluffy';

/**
 * `tee` shows the forearms; the others have long sleeves. `hoodie` adds a hood around
 * the neck, drawstrings and a front pocket; `jacket` is worn open over an inner top.
 */
export type TopStyle = 'tee' | 'sweater' | 'hoodie' | 'jacket';

/**
 * `pants`, `joggers` (cuffed at the ankle) and `jeans` (faded denim) cover the legs;
 * `skirt` and `shorts` show the lower legs.
 */
export type BottomStyle = 'pants' | 'skirt' | 'shorts' | 'joggers' | 'jeans';

/**
 * Everything needed to draw a character. Only base colors are given; shading and
 * highlights are derived automatically. Colors are hex strings like "#3a2b3c".
 */
export interface CharacterAppearance {
  readonly body: BodyType;
  readonly build: Build;
  readonly skin: string;
  readonly eyes: string;
  readonly hair: { readonly style: HairStyle; readonly color: string };
  /** `inner` is the top worn under an open jacket. */
  readonly top: { readonly style: TopStyle; readonly color: string; readonly inner?: string };
  readonly bottom: { readonly style: BottomStyle; readonly color: string };
  readonly shoes: string;
  /** Ice skate boots, worn on the ice. Default: white for the female body, blue for the male. */
  readonly skates?: string;
  /** A backpack's color, for someone carrying one (students on campus). Default: none. */
  readonly bag?: string;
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
/**
 * Arms: standing, swinging (walking), around someone in a hug (from the side), or the
 * arm on the left or right of the picture reaching out to hold a hand (from the front or
 * behind). Where a pose doesn't apply to a view, that view stands.
 */
export type ArmPose = 'stand' | 'swingA' | 'swingB' | 'hug' | 'reach-left' | 'reach-right';
