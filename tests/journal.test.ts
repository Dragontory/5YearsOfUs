import { describe, expect, it } from 'vitest';
import { CHAPTERS } from '../src/game/content/locations';
import type { InteractionContent, LocationContent } from '../src/game/content/types';
import { buildJournal } from '../src/game/journal/journal';
import { emptySave } from '../src/game/save/saveData';
import { dottedLine, MAP_LABELS, MAP_SIZE, MAP_STOPS } from '../src/game/ui/map/mapLayout';

const memory = (id: string): InteractionContent => ({
  id,
  type: 'memory',
  required: true,
  title: `Title ${id}`,
  visits: [[{ type: 'dialogue', pages: [`Words of ${id}`] }]],
});

const contents: LocationContent[] = CHAPTERS.map((chapter, index) => ({
  id: chapter.id,
  ...(chapter.chapter !== undefined ? { chapter: chapter.chapter } : {}),
  displayName: `Place ${index + 1}`,
  intro: [],
  interactions:
    index === 0
      ? [memory('a'), memory('b'), { ...memory('talk'), type: 'object', required: false }]
      : [memory('only')],
}));

describe('buildJournal', () => {
  it('lists every chapter, revealing only places she has been', () => {
    const save = {
      ...emptySave('mvrc'),
      visited: ['mvrc', 'ice-skating'],
      completedChapters: ['mvrc'],
      memories: ['mvrc/a', 'mvrc/b'],
    };
    const journal = buildJournal(save, CHAPTERS, contents);
    expect(journal).toHaveLength(11);
    const [first, second, third] = journal;
    expect(first).toMatchObject({
      name: 'Place 1',
      visited: true,
      unlocked: true,
      completed: true,
      found: 2,
      total: 2,
    });
    expect(first?.memories.map((item) => [item.entry.title, item.collected])).toEqual([
      ['Title a', true],
      ['Title b', true],
    ]);
    expect(second).toMatchObject({ name: 'Place 2', completed: false, found: 0, total: 1 });
    expect(second?.memories[0]?.collected).toBe(false);
    // Not visited: no name and no memories, so nothing is spoiled.
    expect(third).toMatchObject({ name: null, visited: false, unlocked: false, total: 0 });
  });

  it('marks the next chapter unlocked once the one before is complete', () => {
    const save = { ...emptySave('mvrc'), visited: ['mvrc'], completedChapters: ['mvrc'] };
    const [, second] = buildJournal(save, CHAPTERS, contents);
    expect(second).toMatchObject({ unlocked: true, visited: false, name: null });
  });

  it('copes with content that is missing', () => {
    const save = { ...emptySave('mvrc'), visited: ['mvrc'] };
    const [first] = buildJournal(save, CHAPTERS, []);
    expect(first).toMatchObject({ visited: true, name: null, total: 0 });
  });
});

describe('chapter map layout', () => {
  it('places every chapter inside the map', () => {
    for (const chapter of CHAPTERS) {
      const stop = MAP_STOPS[chapter.id];
      expect(stop, chapter.id).toBeDefined();
      expect(stop!.x).toBeGreaterThanOrEqual(8);
      expect(stop!.x).toBeLessThanOrEqual(MAP_SIZE.width - 8);
      expect(stop!.y).toBeGreaterThanOrEqual(8);
      expect(stop!.y).toBeLessThanOrEqual(MAP_SIZE.height - 8);
    }
    expect(Object.keys(MAP_STOPS).sort()).toEqual(CHAPTERS.map((chapter) => chapter.id).sort());
  });

  it('keeps stops apart so their markers do not overlap', () => {
    const stops = Object.values(MAP_STOPS);
    stops.forEach((a, i) =>
      stops
        .slice(i + 1)
        .forEach((b) => expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThan(14)),
    );
    for (const label of MAP_LABELS) {
      expect(label.x).toBeLessThan(MAP_SIZE.width);
      expect(label.y).toBeLessThan(MAP_SIZE.height);
    }
  });

  it('dots a line at even steps, leaving the ends free for markers', () => {
    expect(dottedLine({ x: 0, y: 0 }, { x: 20, y: 0 }, 5)).toEqual([
      { x: 5, y: 0 },
      { x: 10, y: 0 },
      { x: 15, y: 0 },
    ]);
    expect(dottedLine({ x: 0, y: 0 }, { x: 3, y: 0 }, 5)).toEqual([]);
  });
});
