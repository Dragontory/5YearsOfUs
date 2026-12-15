import { migrateSave, MIGRATIONS, type Migration } from './migrations';
import { sanitizeSave, type SaveData } from './saveData';

/** The part of `localStorage` the game uses (also easy to fake in tests). */
export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

/**
 * Every repository on the same `<user>.github.io` site shares one localStorage, so
 * the keys name the project.
 */
export const SAVE_KEY = '5yearsofus:save';
/** The last save that had to be repaired or replaced, kept in case it's ever needed. */
export const BACKUP_KEY = '5yearsofus:save-backup';

export interface LoadResult {
  readonly save: SaveData;
  /** What happened while loading (problems found, repairs made). Empty when all is well. */
  readonly notes: readonly string[];
}

/**
 * Reads and writes the save. If storage is unavailable (blocked cookies, some private
 * modes) or full, the game keeps playing and progress simply lasts until the tab closes.
 */
export class SaveStore {
  private readonly storage: StorageLike | undefined;
  private readonly migrations: Readonly<Record<number, Migration>>;
  private writable: boolean;

  constructor(
    storage: StorageLike | undefined,
    migrations: Readonly<Record<number, Migration>> = MIGRATIONS,
  ) {
    this.storage = storage;
    this.migrations = migrations;
    this.writable = storage !== undefined;
  }

  /** localStorage if the browser allows using it, otherwise nothing. */
  static browserStorage(): StorageLike | undefined {
    try {
      const storage = window.localStorage;
      const probe = '5yearsofus:probe';
      storage.setItem(probe, '1');
      storage.removeItem(probe);
      return storage;
    } catch {
      return undefined;
    }
  }

  /** Whether progress survives closing the page. */
  get persistent(): boolean {
    return this.writable;
  }

  load(firstLocation: string): LoadResult {
    const notes: string[] = [];
    let text: string | null = null;
    try {
      text = this.storage?.getItem(SAVE_KEY) ?? null;
    } catch {
      notes.push('The save could not be read; starting fresh for this session.');
      this.writable = false;
    }
    if (text === null) return { save: sanitizeSave({}, firstLocation).save, notes };

    let raw: unknown;
    try {
      raw = JSON.parse(text);
    } catch {
      this.backup(text);
      notes.push('The save was damaged and could not be read; starting a new adventure.');
      return { save: sanitizeSave({}, firstLocation).save, notes };
    }
    if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) {
      this.backup(text);
      notes.push('The save was not in the expected format; starting a new adventure.');
      return { save: sanitizeSave({}, firstLocation).save, notes };
    }

    const migrated = migrateSave(raw as Record<string, unknown>, this.migrations);
    if (!migrated.ok) notes.push(`${migrated.reason} Kept what could be used.`);
    const { save, problems } = sanitizeSave(migrated.save, firstLocation);
    if (problems.length > 0) notes.push(`Repaired the save: ${problems.join(' ')}`);
    if (notes.length > 0) this.backup(text);
    return { save, notes };
  }

  /** Writes the save; returns false if it could not be stored. */
  write(save: SaveData): boolean {
    if (!this.storage || !this.writable) return false;
    try {
      this.storage.setItem(SAVE_KEY, JSON.stringify(save));
      return true;
    } catch {
      // Full or blocked: keep playing, and stop trying for this session.
      this.writable = false;
      return false;
    }
  }

  /** Deletes the save (and its backup). */
  clear(): void {
    try {
      this.storage?.removeItem(SAVE_KEY);
      this.storage?.removeItem(BACKUP_KEY);
    } catch {
      // Nothing to clear if storage is unavailable.
    }
  }

  private backup(text: string): void {
    try {
      this.storage?.setItem(BACKUP_KEY, text);
    } catch {
      // A backup is a nicety; never let it stop the game.
    }
  }
}
