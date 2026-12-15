import type { Expression } from '../characters/expressions';
import type { PhotoItem } from '../ui/photos';
import type { Facing } from '../utils/facing';

/** Icon in the floating indicator (and on the touch button) hinting what will happen. */
export type IndicatorIcon = 'talk' | 'read' | 'inspect' | 'memory';

/** A dialogue page that names its own speaker or expression (for conversations). */
export interface DialoguePageDefinition {
  readonly text: string;
  /** Character id (shows their name and portrait) or any other name. */
  readonly speaker?: string;
  readonly expression?: Expression;
}

/** A small animation played on (or around) the object being interacted with. */
export type InteractionEffect = 'shake' | 'sparkle';

/**
 * One step of an interaction. Interactions are plain data, read from each location's
 * content.json (content/parseLocation.ts). A new step type is added here, in
 * actionHandlers, in the parser and in CONTENT_GUIDE.md.
 */
export type InteractionAction =
  | {
      readonly type: 'dialogue';
      /**
       * Who is talking: a character id from the character config (shows their name and
       * portrait), any other name (name only), or nothing for narration.
       */
      readonly speaker?: string;
      /** Portrait expression for `speaker`; default "neutral". */
      readonly expression?: Expression;
      /**
       * Plain strings use the speaker above. Objects can switch speaker or expression
       * mid-conversation. Long pages are split to fit the box automatically.
       */
      readonly pages: readonly (string | DialoguePageDefinition)[];
    }
  | {
      /** A memory's photographs in the photo viewer. */
      readonly type: 'photos';
      readonly title?: string;
      readonly date?: string;
      readonly photos: readonly PhotoItem[];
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
