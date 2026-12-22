import type { Expression } from '../characters/expressions';
import type { AnimalKind } from '../maps/animals';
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
 * Short optional games an interaction can start: a tennis rally, or skating around the
 * rink together (on a map with ice).
 */
export const MINIGAMES = ['tennis', 'skate-together'] as const;
export type MinigameId = (typeof MINIGAMES)[number];

/** Tennis rally: how many balls he feeds (each can be returned or missed). */
export const RALLY_BALLS = { default: 5, min: 1, max: 10 } as const;

/** Skating together: how many laps of the rink. */
export const SKATE_LAPS = { default: 1, min: 1, max: 3 } as const;

/** What a `companion` step tells him to do. */
export const COMPANION_ACTIONS = ['follow', 'stay'] as const;
export type CompanionAction = (typeof COMPANION_ACTIONS)[number];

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
  | { readonly type: 'effect'; readonly effect: InteractionEffect }
  | {
      /**
       * A short, forgiving game, such as returning a few tennis balls he feeds you. It
       * can't be lost, and Escape stops it; the interaction carries on afterwards.
       */
      readonly type: 'minigame';
      readonly game: MinigameId;
      /** Tennis: how many balls (default 5). */
      readonly balls?: number;
      /** Skating together: how many laps (default 1). */
      readonly laps?: number;
    }
  | {
      /**
       * He comes along (`follow`: he walks with her wherever she goes in this place) or
       * waits where he is (`stay`).
       */
      readonly type: 'companion';
      readonly action: CompanionAction;
    }
  | {
      /**
       * Walking side by side along one of the map's routes while the pages play: they
       * turn by themselves as the two of them walk (the interact button turns them
       * sooner, Escape ends the walk). Afterwards he keeps walking with her.
       */
      readonly type: 'walk';
      /** A route in the map's "routes". */
      readonly route: string;
      readonly speaker?: string;
      readonly expression?: Expression;
      readonly pages: readonly (string | DialoguePageDefinition)[];
    }
  | {
      /**
       * Animal spotting: ticks this animal off the chapter's spotting card (optional; the
       * card lists every animal the chapter's spot steps name).
       */
      readonly type: 'spot';
      readonly animal: AnimalKind;
      /** What the card calls it (default: the animal's name, like "Giraffes"). */
      readonly name: string;
    }
  | {
      /**
       * Fireworks over the map's "fireworks" spot: the two of them stand at their
       * fireworks spots (if the map has them), night falls, and the show plays. The
       * pages, if any, turn by themselves during the show. Escape ends it early.
       */
      readonly type: 'fireworks';
      readonly speaker?: string;
      readonly expression?: Expression;
      readonly pages: readonly (string | DialoguePageDefinition)[];
    }
  | {
      /**
       * Sitting down together to watch the view: the two of them sit side by side at
       * their sit spots (the map's "sit-her" and "sit-him"), facing the way her spot
       * faces, and she leans on his shoulder. The pages, if any, turn by themselves. On
       * a map with a horizon the sun goes down while they watch (and stays down). Escape
       * gets them up.
       */
      readonly type: 'sit';
      readonly speaker?: string;
      readonly expression?: Expression;
      readonly pages: readonly (string | DialoguePageDefinition)[];
    };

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
