import { beforeAll, describe, expect, it } from 'vitest';
import type { ContentIssue } from '../src/game/content/issues';
import {
  loadCoreContent,
  loadLocationData,
  type LocationData,
} from '../src/game/content/loadContent';
import {
  CHAPTERS,
  NEXT_CHAPTER,
  arrivalVia,
  nextChapter,
  previousChapter,
  secretPlace,
  type LocationEntry,
} from '../src/game/content/locations';
import type { InteractionAction } from '../src/game/interactions/types';
import type { ExitTarget, MapDefinition } from '../src/game/maps/mapTypes';
import { isUsablePosition, placedInteractions, startPosition } from '../src/game/maps/placement';
import { Progress } from '../src/game/progress/Progress';
import { requiredInteractions } from '../src/game/progress/rules';
import { SaveStore, type StorageLike } from '../src/game/save/SaveStore';
import { publicSource } from './support/publicContent';

/**
 * The whole adventure, played through by the game's own rules on the real content and
 * maps: every chapter reached in order through its way out, every required interaction
 * where she can get to it, saved and reloaded as she goes, the ending, and the secret.
 */

const places = new Map<string, LocationData & { map: MapDefinition }>();
const issues: ContentIssue[] = [];

beforeAll(async () => {
  const { characters } = await loadCoreContent(publicSource.read, issues);
  for (const location of [...CHAPTERS, NEXT_CHAPTER]) {
    const data = await loadLocationData(publicSource.read, location, characters, issues);
    if (data.map) places.set(location.id, { ...data, map: data.map });
  }
});

const place = (location: LocationEntry): LocationData & { map: MapDefinition } => {
  const found = places.get(location.id);
  if (!found) throw new Error(`No map for ${location.id}`);
  return found;
};

const memoryStorage = (): StorageLike => {
  const items = new Map<string, string>();
  return {
    getItem: (key) => items.get(key) ?? null,
    setItem: (key, value) => void items.set(key, value),
    removeItem: (key) => void items.delete(key),
  };
};

/** Every step of every visit of an interaction. */
const stepsOf = (data: LocationData, id: string): InteractionAction[] =>
  data.content.interactions.find((interaction) => interaction.id === id)?.visits.flat() ?? [];

/** The interactions on the map whose steps include a given type. */
const placedWithStep = (data: LocationData & { map: MapDefinition }, type: string): string[] => {
  const placed = placedInteractions(data.map);
  return data.content.interactions
    .filter((one) => placed.has(one.id) && stepsOf(data, one.id).some((step) => step.type === type))
    .map((one) => one.id);
};

/** Where she stands arriving through an exit of `to` that leads `via` (its own exit). */
const arriving = (to: LocationEntry, via: ExitTarget) => {
  const { map } = place(to);
  const exit = map.exits.find((candidate) => candidate.to === via);
  return { exit, position: startPosition(map, { via }) };
};

describe('the whole adventure', () => {
  it('loads every chapter and the secret place, each with its own map, without problems', () => {
    expect(issues).toEqual([]);
    for (const location of [...CHAPTERS, NEXT_CHAPTER]) {
      expect(places.has(location.id), location.id).toBe(true);
    }
  });

  it('joins the chapters in order: each way forward arrives at the way back of the next', () => {
    CHAPTERS.forEach((chapter, index) => {
      const { map } = place(chapter);
      const next = nextChapter(chapter);
      if (index < CHAPTERS.length - 1) {
        expect(next, chapter.id).toBe(CHAPTERS[index + 1]);
        expect(
          map.exits.some((exit) => exit.to === 'next'),
          `${chapter.id} way forward`,
        ).toBe(true);
        const { exit, position } = arriving(next!, arrivalVia(chapter, 'next'));
        expect(exit, `${next!.id} has a way back to ${chapter.id}`).toBeDefined();
        expect(isUsablePosition(place(next!).map, position), `${next!.id} arrival`).toBe(true);
      }
      if (index > 0) {
        const previous = previousChapter(chapter);
        expect(previous).toBe(CHAPTERS[index - 1]);
        expect(
          map.exits.some((exit) => exit.to === 'previous'),
          `${chapter.id} way back`,
        ).toBe(true);
        const { exit, position } = arriving(previous!, arrivalVia(chapter, 'previous'));
        expect(exit, `${previous!.id} has a way forward`).toBeDefined();
        expect(isUsablePosition(place(previous!).map, position)).toBe(true);
      }
    });
  });

  it('leads from the garden up to the secret place, and back down to the top of the stair', () => {
    const garden = CHAPTERS[CHAPTERS.length - 1]!;
    expect(secretPlace(garden)).toBe(NEXT_CHAPTER);
    expect(place(garden).map.exits.some((exit) => exit.to === 'secret')).toBe(true);
    expect(place(garden).map.secretPath).toBeDefined();
    const up = arriving(NEXT_CHAPTER, arrivalVia(garden, 'secret'));
    expect(up.exit).toBeDefined();
    expect(isUsablePosition(place(NEXT_CHAPTER).map, up.position)).toBe(true);
    expect(previousChapter(NEXT_CHAPTER)).toBe(garden);
    const down = arriving(garden, arrivalVia(NEXT_CHAPTER, 'previous'));
    expect(down.exit?.to).toBe('secret');
    expect(isUsablePosition(place(garden).map, down.position)).toBe(true);
  });

  it('gives every chapter but the last something to find before the way forward opens', () => {
    for (const chapter of CHAPTERS.slice(0, -1)) {
      const data = place(chapter);
      const required = requiredInteractions(data.content, placedInteractions(data.map));
      expect(required.length, chapter.id).toBeGreaterThan(0);
      // Required interactions are things to do, never a mini-game she must win.
      for (const id of required) {
        const types = stepsOf(data, id).map((step) => step.type);
        expect(types, `${chapter.id} › ${id}`).not.toContain('ending');
      }
    }
  });

  it('can be finished from a fresh save by the rules, saving and reloading after every chapter', () => {
    const storage = memoryStorage();
    let progress = new Progress(new SaveStore(storage));
    expect(progress.hasProgress).toBe(false);
    CHAPTERS.forEach((chapter, index) => {
      const data = place(chapter);
      const following = CHAPTERS[index + 1];
      // Continue resumes where she stood: the chapter before, until she walks on.
      expect(progress.start().location).toBe(CHAPTERS[Math.max(0, index - 1)]);
      expect(progress.isUnlocked(chapter)).toBe(true);
      if (following) expect(progress.isUnlocked(following)).toBe(false);

      const arrival = index === 0 ? {} : { via: 'previous' as const };
      expect(progress.arrive(chapter, startPosition(data.map, arrival))).toBe(true);
      expect(progress.start().location, `continue at ${chapter.id}`).toBe(chapter);
      const required = requiredInteractions(data.content, placedInteractions(data.map));
      for (const id of required) {
        expect(progress.isCompleted(chapter), `${chapter.id} done before ${id}`).toBe(false);
        progress.record(chapter, data.content, required, id);
      }
      if (data.content.ending) {
        // The last chapter ends with the ending itself, started by talking to him.
        expect(placedWithStep(data, 'ending').length, 'the ending can be started').toBe(1);
        progress.seeMainEnding(chapter);
      }
      expect(progress.isCompleted(chapter), `${chapter.id} completed`).toBe(true);
      if (following) expect(progress.isUnlocked(following)).toBe(true);

      // A new session (a reload) finds everything as it was left.
      const saved = progress.save;
      progress = new Progress(new SaveStore(storage));
      expect(progress.save).toEqual(saved);
    });
    expect(progress.mainEndingSeen).toBe(true);
    expect(progress.save.completedChapters).toEqual(CHAPTERS.map((chapter) => chapter.id));
    // The memories she found are all there, ready for the journal and the montage.
    expect(progress.save.memories.length).toBeGreaterThanOrEqual(CHAPTERS.length - 1);
  });

  it('lets her go back to any chapter, keeping what she found, and count new visits', () => {
    const storage = memoryStorage();
    const progress = new Progress(new SaveStore(storage));
    for (const chapter of CHAPTERS) {
      const data = place(chapter);
      progress.arrive(chapter, startPosition(data.map, {}));
      const required = requiredInteractions(data.content, placedInteractions(data.map));
      for (const id of required) progress.record(chapter, data.content, required, id);
      if (data.content.ending) progress.seeMainEnding(chapter);
    }
    const first = CHAPTERS[0]!;
    const data = place(first);
    const memories = progress.save.memories.length;
    // Back through every way back to chapter 1: not a first visit, nothing lost.
    expect(progress.arrive(first, startPosition(data.map, { via: 'next' }))).toBe(false);
    expect(progress.isCompleted(first)).toBe(true);
    const id = requiredInteractions(data.content, placedInteractions(data.map))[0]!;
    const before = new Map(progress.counts(first)).get(id) ?? 0;
    progress.record(first, data.content, [], id);
    expect(new Map(progress.counts(first)).get(id)).toBe(before + 1);
    expect(progress.save.memories.length).toBe(memories);
    // Continue now starts where she is.
    expect(progress.start().location).toBe(first);
  });

  it('opens the secret once all five stars are found and the ending seen, then saves its ending', () => {
    const storage = memoryStorage();
    let progress = new Progress(new SaveStore(storage));
    const stars = CHAPTERS.flatMap((chapter) => place(chapter).map.stars.map((star) => star.id));
    expect(stars).toHaveLength(5);
    expect(new Set(stars).size).toBe(5);
    for (const id of stars) expect(progress.collectStar(id)).toBe(true);
    expect(progress.secretPathReady(stars)).toBe(false); // not before the ending
    const garden = CHAPTERS[CHAPTERS.length - 1]!;
    progress.seeMainEnding(garden);
    expect(progress.secretPathReady(stars)).toBe(true);
    progress.openSecretPath();
    progress = new Progress(new SaveStore(storage));
    expect(progress.secretPathOpen).toBe(true);
    expect(placedWithStep(place(NEXT_CHAPTER), 'secret-ending')).toHaveLength(1);
    progress.seeSecretEnding();
    progress = new Progress(new SaveStore(storage));
    expect(progress.secretEndingSeen).toBe(true);
    // The secret place is never where Continue goes: that stays in the story.
    progress.arrive(NEXT_CHAPTER, startPosition(place(NEXT_CHAPTER).map, { via: 'previous' }));
    expect(progress.start().location).not.toBe(NEXT_CHAPTER);
  });
});
