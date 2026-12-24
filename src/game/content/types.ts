import type { JourneyVehicle } from '../ui/map/journeyPath';
import type { CharacterDefinition } from '../characters/types';
import type {
  DialoguePageDefinition,
  IndicatorIcon,
  InteractionAction,
} from '../interactions/types';
import type { PhotoItem } from '../ui/photos';

/**
 * The shapes of the personal content files in `public/content/`, after loading and
 * checking. CONTENT_GUIDE.md documents the JSON side of each.
 */

/** `content/game-config.json` */
export interface GameConfig {
  /** Shown in the browser tab and on the title screen. */
  readonly title: string;
  /** Shown on the anniversary card, written however you like. */
  readonly anniversaryDate: string;
  /** The personal part of the credits; the technical credits are added after it. */
  readonly credits: readonly CreditSection[];
}

export interface CreditSection {
  readonly heading: string;
  readonly lines: readonly string[];
}

/** `content/characters.json`: every character by id ("her" and "him" are required). */
export type CharacterRegistry = Readonly<Record<string, CharacterDefinition>>;

/** One interaction in a location's content.json. */
export interface InteractionContent {
  readonly id: string;
  /** Memories become journal entries; "object" is everything else. */
  readonly type: 'memory' | 'object';
  /**
   * Must be completed to finish the chapter. Defaults to true for memories and false
   * for everything else.
   */
  readonly required: boolean;
  /** Memory title (memories only). */
  readonly title?: string;
  /** Memory date label (memories only), written however you like. */
  readonly date?: string;
  /** A hint for finding it, said first by the pause menu's Hint (memories only). */
  readonly hint?: string;
  readonly icon?: IndicatorIcon;
  /** What happens on the 1st, 2nd… visit. The last entry repeats. */
  readonly visits: readonly (readonly InteractionAction[])[];
}

/** `content/locations/NN-name/content.json` (and the sandbox's). */
export interface LocationContent {
  readonly id: string;
  /** Chapter number (1–11); none for the development sandbox. */
  readonly chapter?: number;
  readonly displayName: string;
  /** Shown when the chapter begins (from Iteration 6). */
  readonly intro: readonly (string | DialoguePageDefinition)[];
  readonly interactions: readonly InteractionContent[];
  /**
   * Leaving by the way on to the next chapter is a journey across the chapter map (from
   * Ohio to California): by plane or by car. Without it, the next title card shows as
   * usual. Coming back the other way plays the same journey in reverse.
   */
  readonly journeyOn?: JourneyVehicle;
  /**
   * Steps that play once, as the last required interaction finishes (the fireworks at
   * Disneyland), before "Chapter complete".
   */
  readonly finale?: readonly InteractionAction[];
  /**
   * The ending (the anniversary garden): when she comes up to him, they meet, talk, hug
   * and look up at the stars; then the memories, the title and the anniversary card
   * (letter.json). A step `{ "type": "ending" }` offers it again afterwards.
   */
  readonly ending?: EndingContent;
}

/** A dialogue step: who speaks, and the pages. */
export type DialogueAction = Extract<InteractionAction, { readonly type: 'dialogue' }>;

/** What they say in the ending. Each part is optional here (problems were reported). */
export interface EndingContent {
  /** When they meet, before the hug. */
  readonly conversation?: DialogueAction;
  /** While they look up at the stars together: the pages turn by themselves. */
  readonly together?: DialogueAction;
  /** After the anniversary card is closed. */
  readonly afterwards?: DialogueAction;
}

/** `content/locations/11-anniversary/letter.json`: the anniversary card (Iteration 18). */
export interface AnniversaryLetter {
  /** The big title reveal, e.g. "Happy 5 Years!". */
  readonly title: string;
  readonly headline: string;
  /** One entry per paragraph. */
  readonly letter: readonly string[];
  readonly photos: readonly PhotoItem[];
  readonly signature: string;
  /** A handwritten letter that opens after the card (optional). */
  readonly handwritten?: HandwrittenLetterContent;
}

/**
 * A handwritten letter: scanned pages, which arrive in an envelope with a heart seal and
 * open out of a crumpled ball (`"handwritten"` in letter.json or secrets.json).
 */
export interface HandwrittenLetterContent {
  /** One image per page, in order (paths inside public/, or placeholders). */
  readonly pages: readonly string[];
  /** Words written on the envelope (optional). */
  readonly envelope?: string;
  /** What the letter is, for screen readers (optional). */
  readonly description?: string;
}

/** How many hidden stars there are: one for each year. */
export const STAR_COUNT = 5;

/** `content/secrets/secrets.json`: the hidden stars and the secret ending. */
export interface SecretContent {
  readonly stars: readonly { readonly id: string; readonly message: string }[];
  readonly nextChapter: {
    readonly title: string;
    readonly pages: readonly string[];
    readonly photos: readonly PhotoItem[];
    readonly closing: readonly string[];
    /** A handwritten letter after the book (optional). */
    readonly handwritten?: HandwrittenLetterContent;
  };
}

export const DEFAULT_GAME_CONFIG: GameConfig = {
  title: 'Our Little World',
  anniversaryDate: '[INSERT ANNIVERSARY DATE]',
  credits: [
    { heading: 'Made with love by', lines: ['[INSERT YOUR NAME]'] },
    { heading: 'For', lines: ['[INSERT HER NAME]'] },
  ],
};
