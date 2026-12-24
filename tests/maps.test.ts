import { describe, expect, it } from 'vitest';
import { IssueList, type ContentIssue } from '../src/game/content/issues';
import { checkMapReferences } from '../src/game/content/loadContent';
import { LOCATIONS, mapFile } from '../src/game/content/locations';
import type { LocationContent } from '../src/game/content/types';
import type { MapDefinition } from '../src/game/maps/mapTypes';
import {
  blockedTiles,
  findUnreachable,
  propBody,
  isSolidTile,
  isWallTile,
  solidTileRects,
} from '../src/game/maps/collision';
import { DECAL_KINDS } from '../src/game/maps/decals';
import { parseMap } from '../src/game/maps/parseMap';
import { findBlockedRoutes } from '../src/game/maps/routes';
import { PROP_KINDS, isSolidProp, propTiles } from '../src/game/maps/props';
import { isUsablePosition } from '../src/game/maps/placement';
import { TILESETS, solidTileIndices, tileIndex } from '../src/game/maps/tilesets';
import { iceBounds, iceTileRects, isIceAt } from '../src/game/maps/ice';
import { MAX_SKATERS } from '../src/game/maps/mapTypes';
import { RINK_ICE } from '../src/game/art/rinkDecals';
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
      `error props[0].kind: "statue" is not one of: ${PROP_KINDS.join(', ')}.`,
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
      'error exits[3].to: "elsewhere" is not one of: next, previous, secret.',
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

    it('never puts props on each other, on walls or on a character', async () => {
      const map = await load();
      const taken = new Set<string>();
      for (const prop of map.props) {
        // Every tile of the footprint (houses are several rows deep).
        for (const tile of propTiles(prop)) {
          const key = `${tile.x},${tile.y}`;
          expect(taken.has(key), `${prop.kind} at ${key}`).toBe(false);
          taken.add(key);
          // Standing props stand on the floor (or an exhibit's ground); only wall
          // hangings go on walls.
          if (isSolidProp(prop.kind)) {
            expect(isWallTile(map, tile.x, tile.y), `${prop.kind} at ${key}`).toBe(false);
          }
        }
      }
      for (const character of [map.player, ...map.characters]) {
        expect(taken.has(`${character.x},${character.y}`)).toBe(false);
      }
    });

    it('lets the player reach everything from the start', async () => {
      expect(findUnreachable(await load())).toEqual([]);
    });

    it('leaves room to walk every route side by side', async () => {
      expect(findBlockedRoutes(await load())).toEqual([]);
    });
  },
);

describe('map sandbox', () => {
  it('starts the characters on a path that reaches the map edges', async () => {
    const list: ContentIssue[] = [];
    const map = parseMap(
      await readPublicJson(mapFile('sandbox')),
      new IssueList('sandbox', list),
      'sandbox',
      characters,
    )!;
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
});

describe('club maps: walls, wide props, decals and spots', () => {
  const club = {
    id: 'test',
    tileset: 'club',
    legend: { '#': 'wall-top', '.': 'runoff', W: 'lobby-wall' },
    ground: ['#######', '#.....#', '#.....#', '#WWWWW#', '#.....#', '#######'],
    player: { x: 1, y: 1, facing: 'down' },
  };

  it('merges solid tiles into a few rectangles covering exactly the walls', () => {
    const { map, list } = parse(club);
    expect(list).toEqual([]);
    const rects = solidTileRects(map!);
    const covered = new Map<string, number>();
    for (const rect of rects) {
      for (let y = rect.y; y < rect.y + rect.height; y++) {
        for (let x = rect.x; x < rect.x + rect.width; x++) {
          covered.set(`${x},${y}`, (covered.get(`${x},${y}`) ?? 0) + 1);
        }
      }
    }
    map!.tiles.forEach((row, y) =>
      row.forEach((_, x) => {
        expect(covered.get(`${x},${y}`) ?? 0, `${x},${y}`).toBe(isSolidTile(map!, x, y) ? 1 : 0);
      }),
    );
    // Top, bottom, the lobby wall and two side columns between them.
    expect(rects.length).toBeLessThanOrEqual(7);
  });

  it('reads wide props, wall hangings, decals and named spots', () => {
    const { map, list } = parse({
      ...club,
      props: [
        { kind: 'bench', x: 2, y: 2 },
        { kind: 'photo-frame', x: 3, y: 3 },
        { kind: 'net', x: 0, y: 1 },
        { kind: 'reception-desk', x: 4, y: 1 },
      ],
      decals: [
        { kind: 'court-lines', x: 1, y: 1 },
        { kind: 'spotlight', x: 1, y: 1 },
      ],
      spots: { 'rally-her': { x: 2, y: 1, facing: 'up' }, nowhere: { x: 40, y: 1 } },
    });
    expect(map?.props.map((prop) => prop.kind)).toEqual(['bench', 'photo-frame']);
    expect(map?.decals).toEqual([{ kind: 'court-lines', x: 1, y: 1 }]);
    expect(map?.spots).toEqual({ 'rally-her': { x: 2, y: 1, facing: 'up' } });
    expect(messages(list)).toEqual([
      `error decals[1].kind: "spotlight" is not one of: ${DECAL_KINDS.join(', ')}.`,
      'error props[2]: A net is 10 tiles wide, so at x = 0 it reaches outside the map.',
      'error props[3]: A reception-desk is 4 tiles wide, so at x = 4 it reaches outside the map.',
      'error spots.nowhere: Position (40, 1) is outside the map.',
    ]);
  });

  it('blocks solid tiles and solid props, but not wall hangings', () => {
    const { map } = parse({
      ...club,
      props: [
        { kind: 'bench', x: 2, y: 2 },
        { kind: 'photo-frame', x: 3, y: 3 },
        { kind: 'doorway', x: 1, y: 4 },
      ],
      characters: [{ character: 'him', x: 5, y: 1 }],
    });
    const blocked = blockedTiles(map!);
    expect(blocked[2]?.slice(1, 6)).toEqual([false, true, true, false, false]);
    expect(blocked[4]?.slice(1, 3)).toEqual([false, false]);
    expect(blocked[1]?.[5]).toBe(true);
    expect(blocked[0]?.[3]).toBe(true);
  });

  it('finds what the player cannot get to', () => {
    const { map } = parse({
      ...club,
      props: [
        { kind: 'ball-basket', x: 3, y: 4, interaction: 'behind-the-wall' },
        { kind: 'photo-frame', x: 3, y: 3, interaction: 'on-the-wall' },
        { kind: 'bench', x: 2, y: 1, interaction: 'reachable' },
      ],
      exits: [{ to: 'next', x: 6, y: 4, width: 1, height: 1, arrive: { x: 5, y: 4 } }],
      spots: { wall: { x: 3, y: 3 }, fine: { x: 1, y: 2 } },
    });
    // The basket is in the walled-off room; the photo hangs on that room's side of the
    // wall, so it can't be read from the courts above either.
    expect(findUnreachable(map!).map((problem) => problem.path)).toEqual([
      'props[0]',
      'props[1]',
      'exits[0]',
      'spots.wall',
    ]);
    const blockedStart = parse({ ...club, player: { x: 0, y: 0, facing: 'down' } }).map!;
    expect(findUnreachable(blockedStart)).toEqual([
      { path: 'player', message: 'The player starts on a wall or an object.' },
    ]);
  });

  it('never restores a saved spot on a wall or a wide prop', () => {
    const { map } = parse({ ...club, props: [{ kind: 'bench', x: 2, y: 2 }] });
    const spot = (x: number, y: number) => ({
      x: x * 16 + 8,
      y: y * 16 + 13,
      facing: 'down' as const,
    });
    expect(isUsablePosition(map!, spot(1, 1))).toBe(true);
    expect(isUsablePosition(map!, spot(0, 1))).toBe(false);
    expect(isUsablePosition(map!, spot(3, 2))).toBe(false);
  });

  it('restores a spot close beside a prop, in its tile but clear of its collision box', () => {
    // A flower bed: three tiles (48 px) wide, its box 44 × 8 at the bottom of the row.
    const { map } = parse({ ...club, props: [{ kind: 'flower-bed', x: 1, y: 1 }] });
    const bed = propBody(map!.props[0]!);
    expect(bed).toEqual({ x: 18, y: 24, width: 44, height: 8 });
    // Feet above the box, in the bed's top half: where she can walk, so it's kept.
    expect(isUsablePosition(map!, { x: 40, y: 23, facing: 'down' })).toBe(true);
    // Feet overlapping the box: not.
    expect(isUsablePosition(map!, { x: 40, y: 30, facing: 'down' })).toBe(false);
    // Just past its right end, on the floor: kept; past its left end is the wall.
    expect(isUsablePosition(map!, { x: 64 + 5, y: 30, facing: 'down' })).toBe(true);
    expect(isUsablePosition(map!, { x: 18 - 5, y: 30, facing: 'down' })).toBe(false);
  });

  it('counts every club wall tile as solid and every floor tile as walkable', () => {
    const walls = [
      'wall-top',
      'backdrop',
      'backdrop-base',
      'divider',
      'lobby-wall',
      'lobby-wall-base',
      'glass',
      'glass-base',
    ];
    const solid = solidTileIndices('club');
    for (const [index, name] of TILESETS.club.tiles.entries()) {
      expect(solid.has(index), name).toBe(walls.includes(name));
    }
    expect(solidTileIndices('sandbox').size).toBe(0);
  });
});

describe('rink: ice, boards and skaters', () => {
  const rink = {
    id: 'test',
    tileset: 'rink',
    legend: { '.': 'rubber', i: 'ice', j: 'ice-scuffed', H: 'boards', g: 'gate' },
    ground: ['HHHHH', 'HiijH', 'HijiH', 'HHgHH', '.....'],
    player: { x: 2, y: 4, facing: 'up' },
  };

  it('knows where the ice is, by where the feet are', () => {
    const { map, list } = parse(rink);
    expect(list).toEqual([]);
    expect(iceTileRects(map!).length).toBeGreaterThan(0);
    expect(iceBounds(map!)).toEqual({ x: 16, y: 16, width: 48, height: 32 });
    // Feet just inside the ice, on the gate, and on the rubber floor.
    expect(isIceAt(map!, 24, 47)).toBe(true);
    expect(isIceAt(map!, 40, 60)).toBe(false);
    expect(isIceAt(map!, 40, 70)).toBe(false);
    // The boards are solid; the gate is the way in.
    expect(isSolidTile(map!, 0, 1)).toBe(true);
    expect(isSolidTile(map!, 2, 3)).toBe(false);
  });

  it('reads how many skaters there are, within limits', () => {
    expect(parse(rink).map?.skaters).toBe(0);
    expect(parse({ ...rink, skaters: 2 }).map?.skaters).toBe(2);
    const { map, list } = parse({ ...rink, skaters: 40 });
    expect(map?.skaters).toBe(0);
    expect(messages(list)).toEqual([`error skaters: 40 is out of range (0 to ${MAX_SKATERS}).`]);
    // Skaters need ice.
    const grass = parse({ ...small, skaters: 2 });
    expect(messages(grass.list)).toEqual([
      'warning skaters: Skaters need ice, and the "sandbox" tileset has none.',
    ]);
  });

  it('warns when walking with him needs him, or a route, the map does not have', () => {
    const { map } = parse(small);
    const alone = { ...map!, characters: [], areas: [] };
    const content: LocationContent = {
      id: 'test',
      displayName: 'Test',
      intro: [],
      interactions: [
        {
          id: 'tree',
          type: 'object',
          required: false,
          visits: [
            [{ type: 'companion', action: 'follow' }],
            [{ type: 'walk', route: 'pond', pages: ['x'] }],
          ],
        },
      ],
    };
    const list: ContentIssue[] = [];
    const issues = (file: string): IssueList => new IssueList(file, list);
    checkMapReferences(alone, content, issues('maps/test.json'), issues('content.json'));
    expect(messages(list)).toEqual([
      'warning interactions › tree: "tree" walks with him, but he is not on maps/test.json, so those steps are skipped.',
      'warning interactions › tree: "tree" walks the route "pond", but maps/test.json has no such route (it has none), so that walk is skipped.',
    ]);
  });

  it('warns when skating together is on a map without ice', () => {
    const { map } = parse(small);
    const content: LocationContent = {
      id: 'test',
      displayName: 'Test',
      intro: [],
      interactions: ['tree', 'him', 'bed'].map((id) => ({
        id,
        type: 'object',
        required: false,
        visits: [id === 'him' ? [{ type: 'minigame', game: 'skate-together' }] : []],
      })),
    };
    const list: ContentIssue[] = [];
    const issues = (file: string): IssueList => new IssueList(file, list);
    checkMapReferences(map!, content, issues('maps/test.json'), issues('content.json'));
    expect(messages(list)).toEqual([
      'warning interactions › him: "him" skates together, but maps/test.json has no ice, so that step is skipped.',
    ]);
  });

  it('chapter 2: the markings fit the ice, the boards close it in but for the gate', async () => {
    const list: ContentIssue[] = [];
    const map = parseMap(
      await readPublicJson(mapFile('ice-skating')),
      new IssueList('ice-skating', list),
      'ice-skating',
      characters,
    )!;
    expect(list).toEqual([]);
    const ice = iceBounds(map)!;
    // One rectangle of ice, the size the markings are painted for.
    expect(iceTileRects(map)).toHaveLength(1);
    expect({ width: ice.width, height: ice.height }).toEqual(RINK_ICE);
    const markings = map.decals.find((decal) => decal.kind === 'rink-markings')!;
    expect({ x: markings.x * 16, y: markings.y * 16 }).toEqual({ x: ice.x, y: ice.y });
    // Every tile around the ice is solid boards, except the gate.
    const gates: string[] = [];
    const [left, top] = [ice.x / 16 - 1, ice.y / 16 - 1];
    const [right, bottom] = [left + ice.width / 16 + 1, top + ice.height / 16 + 1];
    for (let x = left; x <= right; x++) {
      for (let y = top; y <= bottom; y++) {
        if (x !== left && x !== right && y !== top && y !== bottom) continue;
        if (!isSolidTile(map, x, y)) gates.push(`${x},${y}`);
      }
    }
    expect(gates).toEqual(['10,20', '11,20']);
    expect(map.skaters).toBeGreaterThan(0);
  });
});
