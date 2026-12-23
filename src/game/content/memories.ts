import type { PhotoItem } from '../ui/photos';
import type { LocationContent } from './types';

/** A memory as it will appear in the journal (Iteration 7). */
export interface MemoryEntry {
  /** Unique across the game: "<location>/<interaction>". */
  readonly key: string;
  readonly id: string;
  readonly locationId: string;
  readonly chapter?: number;
  readonly locationName: string;
  readonly title: string;
  readonly date?: string;
  /** All photos shown by the memory, in order. */
  readonly photos: readonly PhotoItem[];
  /** The memory's dialogue text, in order (the journal's written part). */
  readonly text: readonly string[];
}

/**
 * The memories of a location: every interaction with `"type": "memory"`. Photos and
 * text come from its first visit, which is what the player experiences first.
 */
export function buildMemories(location: LocationContent): MemoryEntry[] {
  return location.interactions.flatMap((interaction) => {
    if (interaction.type !== 'memory') return [];
    const steps = interaction.visits[0] ?? [];
    const photos = steps.flatMap((step) => (step.type === 'photos' ? step.photos : []));
    const text = steps.flatMap((step) =>
      step.type === 'dialogue'
        ? step.pages.map((page) => (typeof page === 'string' ? page : page.text))
        : [],
    );
    return [
      {
        key: `${location.id}/${interaction.id}`,
        id: interaction.id,
        locationId: location.id,
        ...(location.chapter !== undefined ? { chapter: location.chapter } : {}),
        locationName: location.displayName,
        title: interaction.title ?? '[INSERT MEMORY TITLE]',
        ...(interaction.date !== undefined ? { date: interaction.date } : {}),
        photos,
        text,
      },
    ];
  });
}

/** A memory in the ending's montage: where it was, its title, and one photo. */
export interface MontageCard {
  readonly key: string;
  readonly chapter?: number;
  readonly place: string;
  readonly title: string;
  readonly date?: string;
  /** Its first photo (none: the "photo coming soon" picture). */
  readonly photo?: PhotoItem;
}

/** At most this many memories in the montage, so it never drags on. */
export const MONTAGE_LIMIT = 24;

/**
 * The memories for the ending's montage: every memory she found, in story order
 * (chapter by chapter), each with its first photo. With more than `limit`, an even
 * selection from first to last.
 */
export function montageCards(
  found: readonly string[],
  locations: readonly LocationContent[],
  limit = MONTAGE_LIMIT,
): MontageCard[] {
  const have = new Set(found);
  const cards = locations.flatMap((location) =>
    buildMemories(location)
      .filter((memory) => have.has(memory.key))
      .map((memory): MontageCard => ({
        key: memory.key,
        ...(memory.chapter !== undefined ? { chapter: memory.chapter } : {}),
        place: memory.locationName,
        title: memory.title,
        ...(memory.date !== undefined ? { date: memory.date } : {}),
        ...(memory.photos[0] ? { photo: memory.photos[0] } : {}),
      })),
  );
  if (cards.length <= limit || limit < 2) return cards.slice(0, Math.max(0, limit));
  return Array.from({ length: limit }, (_, i) => {
    const index = Math.round((i * (cards.length - 1)) / (limit - 1));
    return cards[index]!;
  });
}

/**
 * The photos of the memories she found in one place, for a gallery: each memory's
 * photos captioned with its title (a memory without photos shows the "coming soon"
 * picture), up to `limit`.
 */
export function foundMemoryPhotos(
  found: readonly string[],
  location: LocationContent,
  limit: number,
): PhotoItem[] {
  const have = new Set(found);
  return buildMemories(location)
    .filter((memory) => have.has(memory.key))
    .flatMap((memory) =>
      memory.photos.length > 0
        ? memory.photos.map((photo) => ({ ...photo, caption: photo.caption ?? memory.title }))
        : [{ src: '', caption: memory.title }],
    )
    .slice(0, limit);
}
