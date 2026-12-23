import { CHAPTERS, inStory, type LocationEntry } from '../content/locations';
import type { LocationContent } from '../content/types';
import { emptySave, type SaveData, type SavedPosition } from '../save/saveData';
import type { Settings } from '../save/settings';
import type { SaveStore } from '../save/SaveStore';
import {
  arrive,
  collectStar,
  completeIfDone,
  interactionKey,
  isChapterCompleted,
  isUnlocked,
  openSecretPath,
  recordInteraction,
  resolveStart,
  secretPathReady,
  seeMainEnding,
  seeSecretEnding,
  spotAnimal,
  spottedIn,
  storePosition,
  type RecordResult,
} from './rules';

/**
 * The player's progress for this session: applies the rules in rules.ts and saves
 * after every meaningful event. Only chapters are tracked; the development sandbox
 * never touches the save.
 */
export class Progress {
  private readonly store: SaveStore;
  private readonly chapters: readonly LocationEntry[];
  private current: SaveData;
  private readonly settingsListeners = new Set<(settings: Settings) => void>();
  /** Problems found while loading the save (shown in development). */
  readonly loadNotes: readonly string[];

  constructor(store: SaveStore, chapters: readonly LocationEntry[] = CHAPTERS) {
    const first = chapters[0];
    if (!first) throw new Error('There are no chapters.');
    this.store = store;
    this.chapters = chapters;
    const { save, notes } = store.load(first.id);
    this.current = save;
    this.loadNotes = notes;
  }

  get save(): SaveData {
    return this.current;
  }

  /** False when the browser doesn't let the game store anything. */
  get persistent(): boolean {
    return this.store.persistent;
  }

  /** True once the adventure has begun (the title screen then offers "Continue"). */
  get hasProgress(): boolean {
    return this.current.visited.length > 0;
  }

  get settings(): Settings {
    return this.current.settings;
  }

  /** Changes some settings, saves them and tells every listener. */
  updateSettings(changes: Partial<Settings>): void {
    const settings = { ...this.current.settings, ...changes };
    this.commit({ ...this.current, settings });
    for (const listener of this.settingsListeners) listener(settings);
  }

  /** Calls `listener` after every settings change. Returns an unsubscribe function. */
  onSettingsChange(listener: (settings: Settings) => void): () => void {
    this.settingsListeners.add(listener);
    return () => {
      this.settingsListeners.delete(listener);
    };
  }

  /** Where "continue" begins. */
  start(): { location: LocationEntry; position?: SavedPosition } {
    return resolveStart(this.current, this.chapters);
  }

  isUnlocked(location: LocationEntry): boolean {
    return isUnlocked(this.current, location, this.chapters);
  }

  isCompleted(location: LocationEntry): boolean {
    return isChapterCompleted(this.current, location);
  }

  /** Completion counts of a location's interactions, to continue their variants. */
  counts(location: LocationEntry): [string, number][] {
    if (!inStory(location)) return [];
    const prefix = interactionKey(location.id, '');
    return Object.entries(this.current.interactions)
      .filter(([key]) => key.startsWith(prefix))
      .map(([key, count]) => [key.slice(prefix.length), count]);
  }

  /** Records arriving somewhere; true on the first visit to a chapter. */
  arrive(location: LocationEntry, position: SavedPosition): boolean {
    if (!inStory(location)) return false;
    const { save, firstVisit } = arrive(this.current, location, position);
    this.commit(save);
    return firstVisit;
  }

  /** Completes the chapter if nothing required is left; true if that happened now. */
  completeIfDone(location: LocationEntry, required: readonly string[]): boolean {
    const { save, completed } = completeIfDone(this.current, location, required);
    if (completed) this.commit(save);
    return completed;
  }

  record(
    location: LocationEntry,
    content: LocationContent,
    required: readonly string[],
    interactionId: string,
  ): Omit<RecordResult, 'save'> {
    if (!inStory(location)) return { chapterCompleted: false };
    const { save, ...result } = recordInteraction(
      this.current,
      location,
      content,
      required,
      interactionId,
    );
    this.commit(save);
    return result;
  }

  /** True once the main ending (the anniversary card) has been seen. */
  get mainEndingSeen(): boolean {
    return this.current.endings.main;
  }

  /** Records the main ending as seen (completing the last chapter). Outside the story, nothing. */
  seeMainEnding(location: LocationEntry): void {
    if (location.chapter === undefined) return;
    const save = seeMainEnding(this.current, location);
    if (save !== this.current) this.commit(save);
  }

  /** The hidden stars found so far, by id. */
  get stars(): readonly string[] {
    return this.current.stars;
  }

  /** Records finding a hidden star; true the first time. */
  collectStar(id: string): boolean {
    const { save, isNew } = collectStar(this.current, id);
    if (isNew) this.commit(save);
    return isNew;
  }

  /** True once the garden's secret path has been revealed. */
  get secretPathOpen(): boolean {
    return this.current.secretPath;
  }

  /** True when every star is found and the main ending seen, but the path isn't revealed yet. */
  secretPathReady(starIds: readonly string[]): boolean {
    return secretPathReady(this.current, starIds);
  }

  openSecretPath(): void {
    const save = openSecretPath(this.current);
    if (save !== this.current) this.commit(save);
  }

  /** True once the secret ending has been seen. */
  get secretEndingSeen(): boolean {
    return this.current.endings.secret;
  }

  seeSecretEnding(): void {
    const save = seeSecretEnding(this.current);
    if (save !== this.current) this.commit(save);
  }

  /** Records spotting an animal; true the first time. */
  spot(location: LocationEntry, animal: string): boolean {
    const { save, isNew } = spotAnimal(this.current, location, animal);
    if (isNew) this.commit(save);
    return isNew;
  }

  /** Which of `animals` have been spotted in a place. */
  spotted(location: LocationEntry, animals: readonly string[]): readonly string[] {
    return spottedIn(this.current, location.id, animals);
  }

  storePosition(location: LocationEntry, position: SavedPosition): void {
    const save = storePosition(this.current, location, position);
    if (save !== this.current) this.commit(save);
  }

  /**
   * Starts over from the very beginning (the menus ask for confirmation first). The
   * settings are preferences, not progress, so they are kept.
   */
  reset(): void {
    const { settings } = this.current;
    this.store.clear();
    const first = this.chapters[0];
    if (first) this.commit(emptySave(first.id, settings));
  }

  private commit(save: SaveData): void {
    this.current = { ...save, savedAt: new Date().toISOString() };
    this.store.write(this.current);
  }
}
