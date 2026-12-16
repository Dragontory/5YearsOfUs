import { describe, expect, it } from 'vitest';
import {
  CHAPTERS,
  nextChapter,
  previousChapter,
  SANDBOX,
  type LocationEntry,
} from '../src/game/content/locations';
import type { InteractionContent, LocationContent } from '../src/game/content/types';
import { Progress } from '../src/game/progress/Progress';
import {
  arrive,
  completeIfDone,
  isUnlocked,
  recordInteraction,
  remainingRequired,
  requiredInteractions,
  resolveStart,
  storePosition,
} from '../src/game/progress/rules';
import { emptySave, type SaveData } from '../src/game/save/saveData';
import { DEFAULT_SETTINGS } from '../src/game/save/settings';
import { SaveStore, type StorageLike } from '../src/game/save/SaveStore';

const [MVRC, SKATING, PARK] = CHAPTERS as [LocationEntry, LocationEntry, LocationEntry];

function interaction(
  id: string,
  type: 'memory' | 'object',
  required = type === 'memory',
): InteractionContent {
  return {
    id,
    type,
    required,
    ...(type === 'memory' ? { title: `Title of ${id}` } : {}),
    visits: [[{ type: 'dialogue', pages: [id] }]],
  };
}

const content: LocationContent = {
  id: 'mvrc',
  chapter: 1,
  displayName: 'Club',
  intro: [],
  interactions: [
    interaction('racket', 'memory'),
    interaction('balls', 'memory'),
    interaction('bonus', 'memory', false),
    interaction('companion', 'object'),
    interaction('unplaced', 'memory'),
  ],
};
const placed = new Set(['racket', 'balls', 'bonus', 'companion']);
const required = requiredInteractions(content, placed);
const fresh = (): SaveData => emptySave(MVRC.id);
const spot = { x: 40, y: 141, facing: 'right' } as const;

describe('chapter order', () => {
  it('links every chapter to its neighbours', () => {
    expect(previousChapter(MVRC)).toBeUndefined();
    expect(nextChapter(MVRC)).toBe(SKATING);
    expect(previousChapter(SKATING)).toBe(MVRC);
    expect(nextChapter(CHAPTERS[10]!)).toBeUndefined();
    expect(nextChapter(SANDBOX)).toBeUndefined();
    expect(previousChapter(SANDBOX)).toBeUndefined();
  });
});

describe('progression rules', () => {
  it('requires memories by default, never unplaced ones', () => {
    expect(required).toEqual(['racket', 'balls']);
  });

  it('collects each memory once and counts every visit', () => {
    let { save, memoryCollected } = recordInteraction(fresh(), MVRC, content, required, 'racket');
    expect(memoryCollected?.id).toBe('racket');
    ({ save, memoryCollected } = recordInteraction(save, MVRC, content, required, 'racket'));
    expect(memoryCollected).toBeUndefined();
    expect(save.interactions['mvrc/racket']).toBe(2);
    expect(save.memories).toEqual(['mvrc/racket']);
    const optional = recordInteraction(save, MVRC, content, required, 'companion');
    expect(optional.memoryCollected).toBeUndefined();
    expect(optional.save.interactions['mvrc/companion']).toBe(1);
  });

  it('completes the chapter when every required interaction is done', () => {
    let save = fresh();
    const steps = ['bonus', 'companion', 'racket', 'balls'].map((id) => {
      const result = recordInteraction(save, MVRC, content, required, id);
      save = result.save;
      return result.chapterCompleted;
    });
    expect(steps).toEqual([false, false, false, true]);
    expect(save.completedChapters).toEqual(['mvrc']);
    expect(remainingRequired(save, 'mvrc', required)).toEqual([]);
    // Completing it again later changes nothing.
    expect(recordInteraction(save, MVRC, content, required, 'balls').chapterCompleted).toBe(false);
  });

  it('unlocks each chapter after the previous one', () => {
    const save = { ...fresh(), completedChapters: ['mvrc'] };
    expect(isUnlocked(fresh(), MVRC, CHAPTERS)).toBe(true);
    expect(isUnlocked(fresh(), SKATING, CHAPTERS)).toBe(false);
    expect(isUnlocked(save, SKATING, CHAPTERS)).toBe(true);
    expect(isUnlocked(save, PARK, CHAPTERS)).toBe(false);
    expect(isUnlocked(fresh(), SANDBOX, CHAPTERS)).toBe(true);
  });

  it('never blocks a chapter with nothing required', () => {
    expect(completeIfDone(fresh(), MVRC, [])).toMatchObject({ completed: true });
    expect(completeIfDone(fresh(), MVRC, required)).toMatchObject({ completed: false });
    expect(completeIfDone(fresh(), SANDBOX, [])).toMatchObject({ completed: false });
  });

  it('remembers visits and positions per chapter', () => {
    const first = arrive(fresh(), SKATING, spot);
    expect(first.firstVisit).toBe(true);
    expect(first.save).toMatchObject({
      location: 'ice-skating',
      position: spot,
      visited: ['ice-skating'],
    });
    expect(arrive(first.save, SKATING, spot).firstVisit).toBe(false);
    const moved = storePosition(first.save, SKATING, { ...spot, x: 99 });
    expect(moved.position?.x).toBe(99);
    // Only the current chapter's position is kept, and the sandbox is never saved.
    expect(storePosition(first.save, MVRC, spot)).toBe(first.save);
    expect(arrive(fresh(), SANDBOX, spot)).toEqual({ save: fresh(), firstVisit: false });
  });

  it('continues at the saved spot, or at the furthest unlocked chapter', () => {
    const saved = {
      ...fresh(),
      location: 'ice-skating',
      position: spot,
      completedChapters: ['mvrc'],
    };
    expect(resolveStart(saved, CHAPTERS)).toEqual({ location: SKATING, position: spot });
    expect(resolveStart(fresh(), CHAPTERS)).toEqual({ location: MVRC });
    // A chapter that isn't unlocked (or no longer exists) falls back safely.
    const locked = { ...fresh(), location: 'park', completedChapters: ['mvrc'] };
    expect(resolveStart(locked, CHAPTERS)).toEqual({ location: SKATING });
    expect(resolveStart({ ...fresh(), location: 'beachwood-park' }, CHAPTERS)).toEqual({
      location: MVRC,
    });
  });
});

describe('Progress', () => {
  const storage = (): StorageLike & { items: Map<string, string> } => {
    const items = new Map<string, string>();
    return {
      items,
      getItem: (key) => items.get(key) ?? null,
      setItem: (key, value) => void items.set(key, value),
      removeItem: (key) => void items.delete(key),
    };
  };

  it('saves as it goes, so a new session continues where this one stopped', () => {
    const memory = storage();
    const progress = new Progress(new SaveStore(memory));
    expect(progress.arrive(MVRC, spot)).toBe(true);
    progress.record(MVRC, content, required, 'racket');
    const done = progress.record(MVRC, content, required, 'balls');
    expect(done.chapterCompleted).toBe(true);
    progress.arrive(SKATING, spot);
    progress.storePosition(SKATING, { ...spot, x: 200 });

    const next = new Progress(new SaveStore(memory));
    expect(next.start()).toEqual({ location: SKATING, position: { ...spot, x: 200 } });
    expect(next.isCompleted(MVRC)).toBe(true);
    expect(next.isUnlocked(SKATING)).toBe(true);
    expect(next.counts(MVRC)).toEqual([
      ['racket', 1],
      ['balls', 1],
    ]);
    expect(next.save.memories).toEqual(['mvrc/racket', 'mvrc/balls']);
  });

  it('does not track the sandbox', () => {
    const memory = storage();
    const progress = new Progress(new SaveStore(memory));
    expect(progress.record(SANDBOX, content, [], 'racket')).toEqual({ chapterCompleted: false });
    expect(progress.arrive(SANDBOX, spot)).toBe(false);
    expect(memory.items.size).toBe(0);
  });

  it('starts over after a reset, keeping the settings', () => {
    const memory = storage();
    const progress = new Progress(new SaveStore(memory));
    progress.arrive(MVRC, spot);
    progress.record(MVRC, content, required, 'racket');
    progress.updateSettings({ textSpeed: 'fast' });
    expect(progress.hasProgress).toBe(true);
    progress.reset();
    expect({ ...progress.save, savedAt: '' }).toEqual({
      ...emptySave(MVRC.id, { ...DEFAULT_SETTINGS, textSpeed: 'fast' }),
      savedAt: '',
    });
    expect(progress.hasProgress).toBe(false);
    // The fresh save (with the settings) is what a new session loads.
    expect(new Progress(new SaveStore(memory)).settings.textSpeed).toBe('fast');
    expect(memory.items.has('5yearsofus:save-backup')).toBe(false);
  });

  it('saves settings and tells listeners', () => {
    const memory = storage();
    const progress = new Progress(new SaveStore(memory));
    const heard: string[] = [];
    const stop = progress.onSettingsChange((settings) => heard.push(settings.textSpeed));
    progress.updateSettings({ textSpeed: 'slow' });
    stop();
    progress.updateSettings({ textSpeed: 'instant' });
    expect(heard).toEqual(['slow']);
    expect(new Progress(new SaveStore(memory)).settings).toEqual({
      ...DEFAULT_SETTINGS,
      textSpeed: 'instant',
    });
  });

  it('works without storage', () => {
    const progress = new Progress(new SaveStore(undefined));
    expect(progress.persistent).toBe(false);
    progress.arrive(MVRC, spot);
    progress.record(MVRC, content, required, 'racket');
    expect(progress.save.memories).toEqual(['mvrc/racket']);
  });
});
