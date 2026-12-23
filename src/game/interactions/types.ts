import type { Expression } from '../characters/expressions';
import type { AnimalKind } from '../maps/animals';
import type { DishKind } from '../minigames/meal/dishes';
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
 * Short optional games an interaction can start: a tennis rally, skating around the
 * rink together (on a map with ice), or making a meal together from a menu.
 */
export const MINIGAMES = ['tennis', 'skate-together', 'meal'] as const;
export type MinigameId = (typeof MINIGAMES)[number];

/** Tennis rally: how many balls he feeds (each can be returned or missed). */
export const RALLY_BALLS = { default: 5, min: 1, max: 10 } as const;

/** Skating together: how many laps of the rink. */
export const SKATE_LAPS = { default: 1, min: 1, max: 3 } as const;

/** One dish to choose in the meal game. */
export interface MealChoice {
  readonly dish: DishKind;
  /** What it's called on the menu (default: the dish's own name, like "Ramen"). */
  readonly name: string;
  /** What he says when she picks it (optional). */
  readonly says?: string;
}

/** One course of the meal game: a name ("Something warm") and 2–4 dishes to choose from. */
export interface MealCourse {
  readonly name: string;
  readonly choices: readonly MealChoice[];
}

/** Most photos a gallery shows (a grid of 4 × 3). */
export const GALLERY_PHOTOS = 12;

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
      /** The meal game: its title (default "Make a meal together"). */
      readonly title?: string;
      /** The meal game: the courses, one dish chosen from each. */
      readonly courses?: readonly MealCourse[];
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
       * A gallery: a grid of photographs to pick from, each opening in the photo viewer
       * (and back to the grid when it's closed). Escape closes the gallery.
       */
      readonly type: 'gallery';
      readonly title?: string;
      readonly photos: readonly PhotoItem[];
    }
  | {
      /**
       * Lighting the way on: the lanterns along it (the map's way lights, such as chapter
       * 10's garden lanterns and gate) light up one by one, nearest first, the camera
       * following them to the end and back. The pages, if any, turn by themselves while
       * it does. Escape lights them all at once. They stay lit.
       */
      readonly type: 'light-the-way';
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
    }
  | {
      /**
       * The memories found in one chapter, as a gallery: each memory's photos with its
       * title. Memories not found yet stay hidden; with none found, a line says so.
       */
      readonly type: 'memories';
      /** Which chapter (1–10). */
      readonly chapter: number;
      /** The gallery's title (default: the chapter's name). */
      readonly title?: string;
    }
  | {
      /**
       * The ending (the location's `ending`): the first time, the whole of it, from the
       * two of them meeting to the anniversary card; afterwards, a choice to watch it
       * again, read the card again, or stay a while.
       */
      readonly type: 'ending';
    }
  | {
      /**
       * The secret ending (secrets.json's `nextChapter`): the first time, the two of them
       * sit down under the stars, the five stars light up one by one, and the book opens;
       * then the handwritten letter (if there is one) and the closing words. Afterwards,
       * the book again.
       */
      readonly type: 'secret-ending';
    }
  | {
      /**
       * Looking through a telescope: a circle of night sky in which a constellation of
       * a heart draws itself, star by star, with a caption under it.
       */
      readonly type: 'telescope';
      readonly caption?: string;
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
