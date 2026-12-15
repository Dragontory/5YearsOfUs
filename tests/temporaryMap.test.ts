import { describe, expect, it } from 'vitest';
import { DEFAULT_CHARACTERS } from '../src/game/config/characters';
import type { ContentIssue } from '../src/game/content/issues';
import { loadLocationData } from '../src/game/content/loadContent';
import { CHAPTERS, nextChapter, previousChapter } from '../src/game/content/locations';
import type { InteractionContent, LocationContent } from '../src/game/content/types';
import type { MapDefinition } from '../src/game/maps/mapTypes';
import {
  exitDirection,
  feetOnTile,
  isUsablePosition,
  placedInteractions,
  startPosition,
} from '../src/game/maps/placement';
import { buildTemporaryMap, COMPANION_INTERACTION } from '../src/game/maps/temporaryMap';
import { tileIndex } from '../src/game/maps/tilesets';
import { publicSource } from './support/publicContent';

const item = (id: string, type: 'memory' | 'object' = 'memory'): InteractionContent => ({
  id,
  type,
  required: type === 'memory',
  visits: [[{ type: 'effect', effect: 'sparkle' }]],
});

function content(interactions: InteractionContent[]): LocationContent {
  return { id: 'test', displayName: 'Test', intro: [], interactions };
}

/** Layout rules every temporary map must follow. */
function expectPlayable(map: MapDefinition): void {
  const path = tileIndex('sandbox', 'path');
  const taken = new Set<string>();
  for (const prop of map.props) {
    expect(prop.x).toBeGreaterThanOrEqual(0);
    expect(prop.x).toBeLessThan(map.width);
    expect(map.tiles[prop.y]?.[prop.x]).not.toBe(path);
    expect(taken.has(`${prop.x},${prop.y}`)).toBe(false);
    taken.add(`${prop.x},${prop.y}`);
  }
  for (const character of [map.player, ...map.characters]) {
    expect(taken.has(`${character.x},${character.y}`)).toBe(false);
  }
  expect(map.tiles[map.player.y]?.[map.player.x]).toBe(path);
  for (const exit of map.exits) {
    expect(map.tiles[exit.y]?.[exit.x]).toBe(path);
    const arrival = { ...feetOnTile(exit.arrive.x, exit.arrive.y), facing: exit.arrive.facing };
    expect(isUsablePosition(map, arrival)).toBe(true);
  }
  // Interactions beside the path are used facing them from the path.
  for (const prop of map.props.filter((candidate) => candidate.interaction)) {
    const side = prop.from?.[0] === 'up' ? prop.y + 1 : prop.y - 1;
    expect(map.tiles[side]?.[prop.x]).toBe(path);
  }
}

describe('temporary maps', () => {
  it('places every interaction, with the companion line on him', () => {
    const map = buildTemporaryMap(
      'test',
      content([item('a'), item(COMPANION_INTERACTION, 'object'), item('b', 'object'), item('c')]),
      { hasPrevious: true, hasNext: true },
    );
    expect([...placedInteractions(map)].sort()).toEqual(['a', 'b', 'c', 'companion']);
    expect(map.characters).toEqual([
      expect.objectContaining({ character: 'him', interaction: COMPANION_INTERACTION }),
    ]);
    expect(map.props.find((prop) => prop.interaction === 'a')?.kind).toBe('board');
    expect(map.props.find((prop) => prop.interaction === 'b')?.kind).toBe('sign');
    expectPlayable(map);
  });

  it('adds exits only where there is somewhere to go', () => {
    const exits = (hasPrevious: boolean, hasNext: boolean): string[] =>
      buildTemporaryMap('t', content([]), { hasPrevious, hasNext }).exits.map((exit) => exit.to);
    expect(exits(false, true)).toEqual(['next']);
    expect(exits(true, true)).toEqual(['previous', 'next']);
    expect(exits(true, false)).toEqual(['previous']);
  });

  it('grows to fit many interactions and is the same every time', () => {
    const many = content(Array.from({ length: 14 }, (_, i) => item(`m${i}`)));
    const map = buildTemporaryMap('many', many, { hasPrevious: true, hasNext: true });
    expect(map.width).toBeGreaterThan(30);
    expect(placedInteractions(map).size).toBe(14);
    expectPlayable(map);
    expect(buildTemporaryMap('many', many, { hasPrevious: true, hasNext: true })).toEqual(map);
  });

  it.each(CHAPTERS.map((chapter) => [chapter.id, chapter] as const))(
    'makes chapter %s playable from its content',
    async (_id, chapter) => {
      const issues: ContentIssue[] = [];
      const { content: chapterContent } = await loadLocationData(
        publicSource.read,
        chapter,
        DEFAULT_CHARACTERS,
        issues,
      );
      const map = buildTemporaryMap(chapter.id, chapterContent, {
        hasPrevious: previousChapter(chapter) !== undefined,
        hasNext: nextChapter(chapter) !== undefined,
      });
      expectPlayable(map);
      const ids = chapterContent.interactions.map((interaction) => interaction.id).sort();
      expect([...placedInteractions(map)].sort()).toEqual(ids);
    },
  );
});

describe('placement', () => {
  const map = buildTemporaryMap('p', content([item('a')]), { hasPrevious: true, hasNext: true });
  const next = map.exits.find((exit) => exit.to === 'next')!;

  it('starts at a saved spot, an arrival exit, or the map start', () => {
    const saved = { x: 100, y: 141, facing: 'up' } as const;
    expect(startPosition(map, { position: saved })).toEqual(saved);
    expect(startPosition(map, { via: 'next' })).toEqual({
      ...feetOnTile(next.arrive.x, next.arrive.y),
      facing: 'left',
    });
    expect(startPosition(map, {})).toEqual({
      ...feetOnTile(map.player.x, map.player.y),
      facing: 'right',
    });
  });

  it('ignores saved spots that are no longer usable', () => {
    const prop = map.props[0]!;
    const onProp = { ...feetOnTile(prop.x, prop.y), facing: 'down' } as const;
    const inExit = { ...feetOnTile(next.x, next.y), facing: 'down' } as const;
    const outside = { x: -5, y: 20, facing: 'down' } as const;
    for (const position of [onProp, inExit, outside]) {
      expect(isUsablePosition(map, position)).toBe(false);
      expect(startPosition(map, { position })).toEqual(startPosition(map, {}));
    }
  });

  it('points exits toward the edge they touch', () => {
    expect(map.exits.map((exit) => exitDirection(map, exit))).toEqual(['left', 'right']);
  });
});
