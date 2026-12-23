import type { ExitTarget } from '../maps/mapTypes';

/**
 * Every place in the game, in chapter order. The order is fixed by the story; each
 * chapter's personal content lives in `public/content/locations/NN-id/`.
 */
export interface LocationEntry {
  readonly id: string;
  /** Chapter number (1–11); none for the development sandbox. */
  readonly chapter?: number;
  /** Folder inside public/ that holds content.json and photos/. */
  readonly folder: string;
  /** Map file `public/maps/<map>.json`, once the location has been built. */
  readonly map?: string;
  /** The secret place after the last chapter, reached by the garden's hidden path. */
  readonly secret?: boolean;
}

const CHAPTER_IDS = [
  'mvrc',
  'ice-skating',
  'beachwood-park',
  'cleveland',
  'zoo',
  'ohio-state',
  'ucsd-san-diego',
  'disneyland',
  'newport-beach',
  'food',
  'anniversary',
] as const;

/** Chapters whose real map has been built (`public/maps/<id>.json`); the rest use temporary maps. */
const BUILT_MAPS: ReadonlySet<string> = new Set([
  'mvrc',
  'ice-skating',
  'beachwood-park',
  'cleveland',
  'zoo',
  'ohio-state',
  'ucsd-san-diego',
  'disneyland',
  'newport-beach',
  'food',
  'anniversary',
]);

export const CHAPTERS: readonly LocationEntry[] = CHAPTER_IDS.map((id, index) => ({
  id,
  chapter: index + 1,
  folder: `content/locations/${String(index + 1).padStart(2, '0')}-${id}`,
  ...(BUILT_MAPS.has(id) ? { map: id } : {}),
}));

/**
 * The secret place, "The Next Chapter": up the starlit stair that appears in the garden
 * once all five hidden stars are found and the main ending seen. Not a chapter: it
 * isn't on the chapter map or in the journal.
 */
export const NEXT_CHAPTER: LocationEntry = {
  id: 'next-chapter',
  folder: 'content/secrets',
  map: 'next-chapter',
  secret: true,
};

/** Development test area. Not part of the story. */
export const SANDBOX: LocationEntry = { id: 'sandbox', folder: 'content/sandbox', map: 'sandbox' };

export const LOCATIONS: readonly LocationEntry[] = [...CHAPTERS, NEXT_CHAPTER, SANDBOX];

/** Part of the story (a chapter or the secret place), so its progress is saved. */
export function inStory(location: LocationEntry): boolean {
  return location.chapter !== undefined || location.secret === true;
}

export function findLocation(id: string): LocationEntry | undefined {
  return LOCATIONS.find((location) => location.id === id);
}

/** The chapter after this one (none after the last chapter or outside the story). */
export function nextChapter(location: LocationEntry): LocationEntry | undefined {
  return location.chapter === undefined ? undefined : CHAPTERS[location.chapter];
}

/**
 * The chapter before this one (none before chapter 1 or outside the story). Back from
 * the secret place is the last chapter, the garden.
 */
export function previousChapter(location: LocationEntry): LocationEntry | undefined {
  if (location.secret) return CHAPTERS[CHAPTERS.length - 1];
  return location.chapter === undefined || location.chapter < 2
    ? undefined
    : CHAPTERS[location.chapter - 2];
}

/** Where a place's secret way leads: from the last chapter, the secret place. */
export function secretPlace(location: LocationEntry): LocationEntry | undefined {
  return location.chapter === CHAPTERS.length ? NEXT_CHAPTER : undefined;
}

/** Content files outside the locations. */
export const ContentFiles = {
  gameConfig: 'content/game-config.json',
  characters: 'content/characters.json',
  /** The anniversary card (Iteration 18). */
  letter: 'content/locations/11-anniversary/letter.json',
  /** The hidden stars and the secret ending's book (and its handwritten letter, if any). */
  secrets: 'content/secrets/secrets.json',
} as const;

export function locationContentFile(location: LocationEntry): string {
  return `${location.folder}/content.json`;
}

export function mapFile(map: string): string {
  return `maps/${map}.json`;
}

/**
 * Which exit of the new place she arrives through, leaving this one by an exit to `to`:
 * walking on to the next chapter she comes in from its "previous" side, and back the
 * other way; up the garden's secret path she arrives at the secret place's way back
 * ("previous"), and coming back down she arrives at the top of the path ("secret").
 */
export function arrivalVia(from: LocationEntry, to: ExitTarget): ExitTarget {
  if (to === 'secret') return 'previous';
  if (to === 'previous' && from.secret) return 'secret';
  return to === 'next' ? 'previous' : 'next';
}
