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

/** Development test area. Not part of the story. */
export const SANDBOX: LocationEntry = { id: 'sandbox', folder: 'content/sandbox', map: 'sandbox' };

export const LOCATIONS: readonly LocationEntry[] = [...CHAPTERS, SANDBOX];

export function findLocation(id: string): LocationEntry | undefined {
  return LOCATIONS.find((location) => location.id === id);
}

/** The chapter after this one (none after the last chapter or outside the story). */
export function nextChapter(location: LocationEntry): LocationEntry | undefined {
  return location.chapter === undefined ? undefined : CHAPTERS[location.chapter];
}

/** The chapter before this one (none before chapter 1 or outside the story). */
export function previousChapter(location: LocationEntry): LocationEntry | undefined {
  return location.chapter === undefined || location.chapter < 2
    ? undefined
    : CHAPTERS[location.chapter - 2];
}

/** Content files outside the locations. */
export const ContentFiles = {
  gameConfig: 'content/game-config.json',
  characters: 'content/characters.json',
  /** The anniversary card (Iteration 18). */
  letter: 'content/locations/11-anniversary/letter.json',
  /** Hidden stars and the secret ending (Iteration 19). */
  secrets: 'content/secrets/secrets.json',
} as const;

export function locationContentFile(location: LocationEntry): string {
  return `${location.folder}/content.json`;
}

export function mapFile(map: string): string {
  return `maps/${map}.json`;
}
