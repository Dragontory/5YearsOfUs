import type { LocationEntry } from '../content/locations';
import { buildMemories, type MemoryEntry } from '../content/memories';
import type { LocationContent } from '../content/types';
import { isChapterCompleted, isUnlocked } from '../progress/rules';
import type { SaveData } from '../save/saveData';

export interface JournalMemory {
  readonly entry: MemoryEntry;
  readonly collected: boolean;
}

/** One chapter as the journal and the chapter map show it. */
export interface JournalChapter {
  readonly location: LocationEntry;
  /** Its name, once she has been there (unvisited places stay a surprise). */
  readonly name: string | null;
  readonly visited: boolean;
  /** She can travel there (the previous chapter is complete). */
  readonly unlocked: boolean;
  readonly completed: boolean;
  /** Its memories, in content order (empty until visited, so nothing is spoiled). */
  readonly memories: readonly JournalMemory[];
  readonly found: number;
  readonly total: number;
}

/**
 * What the journal shows, from the save and every chapter's content. Places she hasn't
 * been to show neither their name nor their memories.
 */
export function buildJournal(
  save: SaveData,
  chapters: readonly LocationEntry[],
  contents: readonly LocationContent[],
): JournalChapter[] {
  const collected = new Set(save.memories);
  return chapters.map((location) => {
    const content = contents.find((candidate) => candidate.id === location.id);
    const visited = save.visited.includes(location.id);
    const memories = (content && visited ? buildMemories(content) : []).map((entry) => ({
      entry,
      collected: collected.has(entry.key),
    }));
    return {
      location,
      name: visited ? (content?.displayName ?? null) : null,
      visited,
      unlocked: isUnlocked(save, location, chapters),
      completed: isChapterCompleted(save, location),
      memories,
      found: memories.filter((memory) => memory.collected).length,
      total: memories.length,
    };
  });
}
