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
