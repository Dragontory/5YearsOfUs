import type { Facing } from '../utils/facing';

/** Icon in the floating indicator (and on the touch button) hinting what will happen. */
export type IndicatorIcon = 'talk' | 'read' | 'inspect';

/** A small animation played on (or around) the object being interacted with. */
export type InteractionEffect = 'shake' | 'sparkle';

/**
 * One step of an interaction. Interactions are plain data, so from Iteration 5 they can
 * come straight from content JSON. New step types are added here and in actionHandlers.
 */
export type InteractionAction =
  | {
      readonly type: 'dialogue';
      /** A character id from the character config (shows their name), or any name. */
      readonly speaker?: string;
      /** One string per page. */
      readonly pages: readonly string[];
    }
  | { readonly type: 'effect'; readonly effect: InteractionEffect };

export interface InteractionDefinition {
  /** Unique id; also used to remember how many times it has been used. */
  readonly id: string;
  readonly icon: IndicatorIcon;
  /**
   * Which ways the player may face to use it (e.g. a sign is read from the front, so
   * only `['up']`). Default: any direction, as long as the player faces the object.
   */
  readonly from?: readonly Facing[];
  /**
   * What happens on the 1st, 2nd, 3rd… interaction. The last entry repeats, so a single
   * entry means "the same every time" and several let dialogue change on repeat visits.
   */
  readonly variants: readonly (readonly InteractionAction[])[];
}
