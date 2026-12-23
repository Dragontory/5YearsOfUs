import { inStory, type LocationEntry } from '../content/locations';
import type { InteractionContent, LocationContent } from '../content/types';
import type { SaveData, SavedPosition } from '../save/saveData';

/**
 * The rules of progression, as pure functions on the save:
 * - each chapter has required interactions (memories by default) that can be reached
 *   on its map;
 * - completing all of them completes the chapter, which unlocks the next one;
 * - completed chapters stay completed, and can always be revisited.
 */

export function interactionKey(locationId: string, interactionId: string): string {
  return `${locationId}/${interactionId}`;
}

/**
 * Required interactions that the player can actually reach. One that isn't on the map
 * can never be completed, so it doesn't count (the validator reports it): the player
 * must never get stuck.
 */
export function requiredInteractions(
  content: LocationContent,
  placed: ReadonlySet<string>,
): string[] {
  return content.interactions
    .filter((interaction) => interaction.required && placed.has(interaction.id))
    .map((interaction) => interaction.id);
}

export function isDone(save: SaveData, locationId: string, interactionId: string): boolean {
  return (save.interactions[interactionKey(locationId, interactionId)] ?? 0) > 0;
}

export function remainingRequired(
  save: SaveData,
  locationId: string,
  required: readonly string[],
): string[] {
  return required.filter((id) => !isDone(save, locationId, id));
}

export function isChapterCompleted(save: SaveData, location: LocationEntry): boolean {
  return save.completedChapters.includes(location.id);
}

/** Chapter 1 is always open; every other chapter opens when the one before is done. */
export function isUnlocked(
  save: SaveData,
  location: LocationEntry,
  chapters: readonly LocationEntry[],
): boolean {
  if (location.chapter === undefined || location.chapter === 1) return true;
  const previous = chapters[location.chapter - 2];
  return previous !== undefined && save.completedChapters.includes(previous.id);
}

export interface RecordResult {
  readonly save: SaveData;
  /** Set when this completed a memory for the first time. */
  readonly memoryCollected?: InteractionContent;
  /** True when this finished the chapter. */
  readonly chapterCompleted: boolean;
}

/** Records one completed interaction in a chapter. */
export function recordInteraction(
  save: SaveData,
  location: LocationEntry,
  content: LocationContent,
  required: readonly string[],
  interactionId: string,
): RecordResult {
  const key = interactionKey(location.id, interactionId);
  const interaction = content.interactions.find((item) => item.id === interactionId);
  const firstMemory =
    interaction?.type === 'memory' && !save.memories.includes(key) ? interaction : undefined;
  const updated: SaveData = {
    ...save,
    interactions: { ...save.interactions, [key]: (save.interactions[key] ?? 0) + 1 },
    memories: firstMemory ? [...save.memories, key] : save.memories,
  };
  // A chapter with an ending (the last one) is finished by seeing it, not by its objects.
  const completion = content.ending
    ? { save: updated, completed: false }
    : completeIfDone(updated, location, required);
  return {
    save: completion.save,
    ...(firstMemory ? { memoryCollected: firstMemory } : {}),
    chapterCompleted: completion.completed,
  };
}

/**
 * Marks the chapter completed if nothing required is left (also on arrival, so a
 * chapter without required interactions never blocks the way).
 */
export function completeIfDone(
  save: SaveData,
  location: LocationEntry,
  required: readonly string[],
): { save: SaveData; completed: boolean } {
  if (location.chapter === undefined || isChapterCompleted(save, location)) {
    return { save, completed: false };
  }
  if (remainingRequired(save, location.id, required).length > 0) {
    return { save, completed: false };
  }
  return {
    save: { ...save, completedChapters: [...save.completedChapters, location.id] },
    completed: true,
  };
}

/**
 * Records arriving in a chapter at a position (the old position belonged to the place
 * the player left). The first visit shows the chapter's intro.
 */
export function arrive(
  save: SaveData,
  location: LocationEntry,
  position: SavedPosition,
): { save: SaveData; firstVisit: boolean } {
  if (!inStory(location)) return { save, firstVisit: false };
  const firstVisit = !save.visited.includes(location.id);
  // The secret place is remembered as visited, but "continue" goes back to the garden.
  if (location.secret) {
    return {
      save: firstVisit ? { ...save, visited: [...save.visited, location.id] } : save,
      firstVisit,
    };
  }
  return {
    save: {
      ...save,
      location: location.id,
      position,
      visited: firstVisit ? [...save.visited, location.id] : save.visited,
    },
    firstVisit,
  };
}

/** Remembers where the player is standing in the chapter they are in. */
export function storePosition(
  save: SaveData,
  location: LocationEntry,
  position: SavedPosition,
): SaveData {
  if (location.chapter === undefined || save.location !== location.id) return save;
  const old = save.position;
  if (old && old.x === position.x && old.y === position.y && old.facing === position.facing) {
    return save;
  }
  return { ...save, position };
}

/**
 * Where "continue" starts: the saved chapter and position if that chapter is still
 * unlocked, otherwise the furthest unlocked chapter.
 */
export function resolveStart(
  save: SaveData,
  chapters: readonly LocationEntry[],
): { location: LocationEntry; position?: SavedPosition } {
  const saved = chapters.find((chapter) => chapter.id === save.location);
  if (saved && isUnlocked(save, saved, chapters)) {
    return save.position ? { location: saved, position: save.position } : { location: saved };
  }
  const unlocked = chapters.filter((chapter) => isUnlocked(save, chapter, chapters));
  const furthest = unlocked[unlocked.length - 1] ?? chapters[0];
  if (!furthest) throw new Error('There are no chapters.');
  return { location: furthest };
}

/** The save key of an animal spotted in a place. */
export function spottedKey(locationId: string, animal: string): string {
  return `${locationId}/${animal}`;
}

/** Records spotting an animal (once). `isNew` is false if it was spotted before. */
export function spotAnimal(
  save: SaveData,
  location: LocationEntry,
  animal: string,
): { save: SaveData; isNew: boolean } {
  const key = spottedKey(location.id, animal);
  if (location.chapter === undefined || save.spotted.includes(key)) return { save, isNew: false };
  return { save: { ...save, spotted: [...save.spotted, key] }, isNew: true };
}

/** The animals of `list` spotted so far in a place. */
export function spottedIn(
  save: SaveData,
  locationId: string,
  list: readonly string[],
): readonly string[] {
  return list.filter((animal) => save.spotted.includes(spottedKey(locationId, animal)));
}

/**
 * Records the main ending as seen. In a chapter (the last one), that also completes it:
 * the ending is what finishes the game.
 */
export function seeMainEnding(save: SaveData, location: LocationEntry): SaveData {
  const completed =
    location.chapter === undefined || save.completedChapters.includes(location.id)
      ? save.completedChapters
      : [...save.completedChapters, location.id];
  if (save.endings.main && completed === save.completedChapters) return save;
  return { ...save, endings: { ...save.endings, main: true }, completedChapters: completed };
}

/** Records finding a hidden star (once). `isNew` is false if it was found before. */
export function collectStar(save: SaveData, id: string): { save: SaveData; isNew: boolean } {
  if (save.stars.includes(id)) return { save, isNew: false };
  return { save: { ...save, stars: [...save.stars, id] }, isNew: true };
}

/** Every one of these stars has been found. */
export function allStarsFound(save: SaveData, starIds: readonly string[]): boolean {
  return starIds.length > 0 && starIds.every((id) => save.stars.includes(id));
}

/**
 * The secret path is ready to be revealed: every star found and the main ending seen,
 * and it hasn't been revealed yet.
 */
export function secretPathReady(save: SaveData, starIds: readonly string[]): boolean {
  return !save.secretPath && save.endings.main && allStarsFound(save, starIds);
}

/** Records the secret path as revealed (it stays open from then on). */
export function openSecretPath(save: SaveData): SaveData {
  return save.secretPath ? save : { ...save, secretPath: true };
}

/** Records the secret ending as seen. */
export function seeSecretEnding(save: SaveData): SaveData {
  return save.endings.secret ? save : { ...save, endings: { ...save.endings, secret: true } };
}
