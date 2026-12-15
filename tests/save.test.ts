import { describe, expect, it } from 'vitest';
import { migrateSave, type Migration } from '../src/game/save/migrations';
import { emptySave, sanitizeSave, SAVE_VERSION, type SaveData } from '../src/game/save/saveData';
import { BACKUP_KEY, SAVE_KEY, SaveStore, type StorageLike } from '../src/game/save/SaveStore';

class MemoryStorage implements StorageLike {
  readonly items = new Map<string, string>();
  getItem(key: string): string | null {
    return this.items.get(key) ?? null;
  }
  setItem(key: string, value: string): void {
    this.items.set(key, value);
  }
  removeItem(key: string): void {
    this.items.delete(key);
  }
}

const sample: SaveData = {
  ...emptySave('mvrc'),
  location: 'zoo',
  position: { x: 120, y: 141, facing: 'left' },
  visited: ['mvrc', 'zoo'],
  completedChapters: ['mvrc'],
  interactions: { 'mvrc/tennis-racket': 2 },
  memories: ['mvrc/tennis-racket'],
  savedAt: '2026-12-15T12:00:00.000Z',
};

describe('sanitizeSave', () => {
  it('keeps a valid save as it is', () => {
    expect(sanitizeSave(JSON.parse(JSON.stringify(sample)), 'mvrc')).toEqual({
      save: sample,
      problems: [],
    });
  });

  it('repairs damaged parts and keeps the rest', () => {
    const { save, problems } = sanitizeSave(
      {
        ...sample,
        visited: ['mvrc', 7, null, 'mvrc'],
        interactions: { 'mvrc/a': 2, 'mvrc/b': -1, 'mvrc/c': 'x' },
        position: { x: 'far', y: 3, facing: 'down' },
        completedChapters: 'mvrc',
      },
      'mvrc',
    );
    expect(save.visited).toEqual(['mvrc']);
    expect(save.interactions).toEqual({ 'mvrc/a': 2 });
    expect(save.position).toBeUndefined();
    expect(save.completedChapters).toEqual([]);
    expect(save.memories).toEqual(sample.memories);
    expect(problems).toHaveLength(5);
  });

  it('starts fresh from something that is not a save', () => {
    expect(sanitizeSave('hello', 'mvrc').save).toEqual(emptySave('mvrc'));
    expect(sanitizeSave([], 'mvrc').problems).toEqual(['The save is not an object.']);
  });
});

describe('migrateSave', () => {
  it('upgrades step by step to the current version', () => {
    const migrations: Record<number, Migration> = {
      1: (save) => ({ ...save, version: 2, settings: {} }),
      2: (save) => ({ ...save, version: 3, stars: save.stars ?? [] }),
    };
    expect(migrateSave({ version: 1, location: 'zoo' }, migrations, 3)).toEqual({
      ok: true,
      from: 1,
      save: { version: 3, location: 'zoo', settings: {}, stars: [] },
    });
  });

  it('refuses saves without a version, from the future, or with a missing step', () => {
    expect(migrateSave({ location: 'zoo' }).ok).toBe(false);
    expect(migrateSave({ version: SAVE_VERSION + 1 })).toMatchObject({ ok: false });
    expect(migrateSave({ version: 1 }, {}, 2)).toMatchObject({
      ok: false,
      reason: 'No way to upgrade a version 1 save.',
    });
  });

  it('leaves current saves alone', () => {
    expect(migrateSave({ version: SAVE_VERSION, location: 'zoo' })).toMatchObject({ ok: true });
  });
});

describe('SaveStore', () => {
  it('starts a new adventure when there is no save', () => {
    const store = new SaveStore(new MemoryStorage());
    expect(store.load('mvrc')).toEqual({ save: emptySave('mvrc'), notes: [] });
    expect(store.persistent).toBe(true);
  });

  it('writes and reads back the same save', () => {
    const storage = new MemoryStorage();
    expect(new SaveStore(storage).write(sample)).toBe(true);
    expect(new SaveStore(storage).load('mvrc')).toEqual({ save: sample, notes: [] });
  });

  it('backs up and replaces a save that is not valid JSON', () => {
    const storage = new MemoryStorage();
    storage.setItem(SAVE_KEY, '{"version":1,"loc');
    const { save, notes } = new SaveStore(storage).load('mvrc');
    expect(save).toEqual(emptySave('mvrc'));
    expect(notes[0]).toMatch(/damaged/);
    expect(storage.getItem(BACKUP_KEY)).toBe('{"version":1,"loc');
  });

  it('repairs a partly broken save and keeps a backup of the original', () => {
    const storage = new MemoryStorage();
    const broken = JSON.stringify({ ...sample, memories: 'oops' });
    storage.setItem(SAVE_KEY, broken);
    const { save, notes } = new SaveStore(storage).load('mvrc');
    expect(save.completedChapters).toEqual(['mvrc']);
    expect(save.memories).toEqual([]);
    expect(notes[0]).toMatch(/^Repaired the save/);
    expect(storage.getItem(BACKUP_KEY)).toBe(broken);
  });

  it('keeps what it understands from a newer version', () => {
    const storage = new MemoryStorage();
    storage.setItem(SAVE_KEY, JSON.stringify({ ...sample, version: SAVE_VERSION + 1, pets: 2 }));
    const { save, notes } = new SaveStore(storage).load('mvrc');
    expect(save.completedChapters).toEqual(['mvrc']);
    expect(notes[0]).toMatch(/newer version/);
  });

  it('keeps the game playable without storage', () => {
    const none = new SaveStore(undefined);
    expect(none.persistent).toBe(false);
    expect(none.load('mvrc').save).toEqual(emptySave('mvrc'));
    expect(none.write(sample)).toBe(false);

    const throwing: StorageLike = {
      getItem: () => {
        throw new Error('SecurityError');
      },
      setItem: () => {
        throw new Error('SecurityError');
      },
      removeItem: () => {
        throw new Error('SecurityError');
      },
    };
    const blocked = new SaveStore(throwing);
    expect(blocked.load('mvrc').notes[0]).toMatch(/could not be read/);
    expect(blocked.persistent).toBe(false);
    expect(blocked.write(sample)).toBe(false);
    expect(() => blocked.clear()).not.toThrow();
  });

  it('stops trying after storage turns out to be full', () => {
    const storage = new MemoryStorage();
    storage.setItem = () => {
      throw new Error('QuotaExceededError');
    };
    const store = new SaveStore(storage);
    expect(store.write(sample)).toBe(false);
    expect(store.persistent).toBe(false);
  });

  it('clears the save and its backup', () => {
    const storage = new MemoryStorage();
    storage.setItem(SAVE_KEY, '{}');
    storage.setItem(BACKUP_KEY, '{}');
    new SaveStore(storage).clear();
    expect(storage.items.size).toBe(0);
  });
});
