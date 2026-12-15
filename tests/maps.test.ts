import { describe, expect, it } from 'vitest';
import { IssueList, type ContentIssue } from '../src/game/content/issues';
import { checkMapReferences } from '../src/game/content/loadContent';
import { LOCATIONS, mapFile } from '../src/game/content/locations';
import type { LocationContent } from '../src/game/content/types';
import type { MapDefinition } from '../src/game/maps/mapTypes';
import { parseMap } from '../src/game/maps/parseMap';
import { tileIndex } from '../src/game/maps/tilesets';
import { readPublicJson } from './support/publicContent';

const characters = ['her', 'him'];

function parse(json: unknown): { map: MapDefinition | undefined; list: ContentIssue[] } {
  const list: ContentIssue[] = [];
  return { map: parseMap(json, new IssueList('maps/test.json', list), 'test', characters), list };
}

const messages = (list: readonly ContentIssue[]): string[] =>
  list.map((issue) => `${issue.level} ${issue.path}: ${issue.message}`);

const small = {
  id: 'test',
  tileset: 'sandbox',
  legend: { '.': 'grass', '#': 'path' },
  ground: ['..#', '..#'],
  props: [{ kind: 'tree', x: 0, y: 0, interaction: 'tree' }],
  areas: [{ interaction: 'bed', x: 0, y: 1, width: 2, height: 1 }],
  player: { x: 2, y: 0, facing: 'up' },
  characters: [{ character: 'him', x: 2, y: 1, facing: 'left', interaction: 'him' }],
};

describe('map references in chapters', () => {
  it('treats a required interaction missing from the map as an error', () => {
    const { map } = parse(small);
    const content: LocationContent = {
      id: 'test',
      displayName: 'Test',
      intro: [],
      interactions: ['tree', 'him', 'bed'].map((id) => ({
        id,
        type: 'object',
        required: false,
        visits: [[{ type: 'effect', effect: 'shake' }]],
      })),
    };
    const withMemory: LocationContent = {
      ...content,
      interactions: [
        ...content.interactions,
        {
          id: 'lost-memory',
          type: 'memory',
          required: true,
          visits: [[{ type: 'effect', effect: 'shake' }]],
        },
      ],
    };
    const list: ContentIssue[] = [];
    const issues = (file: string): IssueList => new IssueList(file, list);
    checkMapReferences(map!, withMemory, issues('maps/test.json'), issues('content.json'), true);
    expect(list.map((issue) => issue.level)).toEqual(['error']);
    expect(list[0]?.message).toMatch(/required to finish the chapter but is not placed/);
  });
});

describe('parseMap', () => {
  it('reads ground through the legend, props, areas and characters', () => {
    const { map, list } = parse(small);
    expect(list).toEqual([]);
    expect(map).toMatchObject({ width: 3, height: 2, tileset: 'sandbox' });
    expect(map?.tiles).toEqual([
      [0, 0, 3],
      [0, 0, 3],
    ]);
    expect(map?.player).toEqual({ x: 2, y: 0, facing: 'up' });
    expect(map?.characters[0]?.character).toBe('him');
  });

  it('reports mistakes and leaves out what it cannot use', () => {
    const { map, list } = parse({
      ...small,
      legend: { '.': 'grass', '#': 'lava', ab: 'path' },
      ground: ['..#', '.?'],
      props: [
        { kind: 'statue', x: 0, y: 0 },
        { kind: 'rock', x: 9, y: 0 },
        { kind: 'rock', x: 1, y: 0 },
      ],
      characters: [{ character: 'grandma', x: 0, y: 0 }],
    });
    expect(map?.props).toEqual([{ kind: 'rock', x: 1, y: 0 }]);
    expect(map?.characters).toEqual([]);
    expect(messages(list)).toEqual([
      'error legend.#: "lava" is not a tile in the "sandbox" tileset (grass, grass-tuft, flowers, path).',
      'error legend.ab: Legend keys must be a single character, not "ab".',
      'error ground[1]: Every ground row must be 3 characters long.',
      'error ground: Symbols not in the legend (drawn as the first tile): "#", "?".',
      'error props[0].kind: "statue" is not one of: tree, bush, rock, fence, sign, board.',
      'error props[1]: Position (9, 0) is outside the map.',
      'error characters[0].character: There is no character "grandma".',
    ]);
  });

  it('reads exits and rejects confusing ones', () => {
    const exit = { x: 0, y: 1, width: 1, height: 1, arrive: { x: 1, y: 1, facing: 'right' } };
    const { map, list } = parse({
      ...small,
      exits: [
        { to: 'previous', ...exit },
        { to: 'previous', ...exit },
        { to: 'next', ...exit, x: 2, arrive: { x: 2, y: 1, facing: 'left' } },
        { to: 'elsewhere', ...exit },
      ],
    });
    expect(map?.exits).toEqual([{ to: 'previous', ...exit }]);
    expect(messages(list)).toEqual([
      'error exits[1]: There is already an exit to "previous"; this one is skipped.',
      'error exits[2].arrive: The arrival point must be outside the exit, or arriving would leave again at once.',
      'error exits[3].to: "elsewhere" is not one of: next, previous.',
    ]);
  });

  it('cannot build a map without a known tileset or ground', () => {
    expect(parse({ ...small, tileset: 'moon' }).map).toBeUndefined();
    expect(parse({ ...small, ground: [] }).map).toBeUndefined();
  });

  it('links map interactions to content both ways', () => {
    const { map } = parse(small);
    const content: LocationContent = {
      id: 'test',
      displayName: 'Test',
      intro: [],
      interactions: ['tree', 'him', 'unplaced'].map((id) => ({
        id,
        type: 'object',
        required: false,
        visits: [[{ type: 'effect', effect: 'shake' }]],
      })),
    };
    const list: ContentIssue[] = [];
    checkMapReferences(
      map!,
      content,
      new IssueList('maps/test.json', list),
      new IssueList('content/test/content.json', list),
    );
    expect(messages(list)).toEqual([
      'error areas[0]: Uses interaction "bed", but content/test/content.json has no interaction with that id.',
      'warning interactions › unplaced: "unplaced" is not placed on the map (maps/test.json), so it can\'t be found in the game.',
    ]);
  });
});

/** Layout checks for every map the game uses. */
describe.each(LOCATIONS.flatMap((location) => (location.map ? [location.map] : [])))(
  'map %s',
  (id) => {
    const load = async (): Promise<MapDefinition> => {
      const list: ContentIssue[] = [];
      const map = parseMap(
        await readPublicJson(mapFile(id)),
        new IssueList(id, list),
        id,
        characters,
      );
      expect(list).toEqual([]);
      return map!;
    };

    it('never puts props on paths, on each other or on a character', async () => {
      const map = await load();
      const path = tileIndex(map.tileset, 'path');
      const taken = new Set<string>();
      for (const prop of map.props) {
        expect(map.tiles[prop.y]?.[prop.x]).not.toBe(path);
        const key = `${prop.x},${prop.y}`;
        expect(taken.has(key)).toBe(false);
        taken.add(key);
      }
      for (const character of [map.player, ...map.characters]) {
        expect(taken.has(`${character.x},${character.y}`)).toBe(false);
      }
    });

    it('starts the characters on a path that reaches the map edges', async () => {
      const map = await load();
      const path = tileIndex(map.tileset, 'path');
      const seen = new Set<string>();
      const queue: [number, number][] = [[map.player.x, map.player.y]];
      while (queue.length > 0) {
        const [x, y] = queue.pop()!;
        if (seen.has(`${x},${y}`) || map.tiles[y]?.[x] !== path) continue;
        seen.add(`${x},${y}`);
        queue.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
      }
      const reached = [...seen].map((key) => key.split(',').map(Number) as [number, number]);
      for (const character of map.characters) {
        expect(seen.has(`${character.x},${character.y}`)).toBe(true);
      }
      expect(reached.some(([, y]) => y === 0)).toBe(true);
      expect(reached.some(([, y]) => y === map.height - 1)).toBe(true);
    });
  },
);
