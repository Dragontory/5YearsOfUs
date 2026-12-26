import { describe, expect, it } from 'vitest';
import { IssueList, type ContentIssue } from '../src/game/content/issues';
import { LOCATIONS, locationContentFile, mapFile } from '../src/game/content/locations';
import { buildMemories } from '../src/game/content/memories';
import { parseLocation } from '../src/game/content/parseLocation';
import type { LocationContent } from '../src/game/content/types';
import {
  clampPan,
  closeScale,
  fitScale,
  interactionSpots,
  keepInside,
  panToward,
  regionLabels,
  regionNameAt,
  spreadLabels,
} from '../src/game/maps/areaMap';
import type { MapDefinition } from '../src/game/maps/mapTypes';
import { propBody } from '../src/game/maps/collision';
import { parseMap } from '../src/game/maps/parseMap';
import {
  HINT_CLOSE_TILES,
  circleAround,
  compassDirection,
  distanceWords,
  inSentence,
  memoryHint,
  type HintMemory,
  type HintRequest,
} from '../src/game/progress/hints';
import { UI_TEXT } from '../src/game/ui/strings';
import { readPublicJson } from './support/publicContent';

const characters = ['her', 'him'];
const messages = (list: readonly ContentIssue[]) =>
  list.map((issue) => `${issue.level} ${issue.path}: ${issue.message}`);
const TILE = 16;

async function realMap(id: string): Promise<MapDefinition> {
  const list: ContentIssue[] = [];
  const map = parseMap(
    await readPublicJson(mapFile(id)),
    new IssueList(`maps/${id}.json`, list),
    id,
    characters,
  );
  expect(messages(list)).toEqual([]);
  return map!;
}

async function realContent(entry: (typeof LOCATIONS)[number]): Promise<LocationContent> {
  const list: ContentIssue[] = [];
  const content = parseLocation(
    await readPublicJson(locationContentFile(entry)),
    new IssueList('content.json', list),
    { folder: entry.folder, characterIds: characters },
    { id: entry.id, ...(entry.chapter !== undefined ? { chapter: entry.chapter } : {}) },
  );
  expect(messages(list)).toEqual([]);
  return content;
}

const built = LOCATIONS.filter((entry) => entry.map !== undefined);

describe('the area map', () => {
  it('finds every memory in every place, so a hint can always point to it', async () => {
    let memories = 0;
    for (const entry of built) {
      const map = await realMap(entry.map!);
      const spots = interactionSpots(map);
      for (const memory of buildMemories(await realContent(entry))) {
        const at = spots.get(memory.id);
        expect(at, `${entry.id}/${memory.id}`).toBeDefined();
        expect(at!.x).toBeGreaterThan(0);
        expect(at!.y).toBeGreaterThan(0);
        expect(at!.x).toBeLessThan(map.width * TILE);
        expect(at!.y).toBeLessThan(map.height * TILE);
        memories++;
      }
    }
    expect(memories).toBeGreaterThan(30);
  });

  it('puts an interaction at the middle of what holds it', async () => {
    const map = await realMap('ohio-state');
    const spots = interactionSpots(map);
    // An area of tiles (13, 37), 2 × 5 tiles.
    expect(spots.get('mirror-lake')).toEqual({ x: 14 * TILE, y: 39.5 * TILE });
    // Him, standing on tile (35, 42).
    expect(spots.get('companion')).toEqual({ x: 35.5 * TILE, y: 42.5 * TILE });
    // A building: the middle of its solid base.
    const stadium = map.props.find((prop) => prop.interaction === 'ohio-stadium')!;
    const base = propBody(stadium);
    expect(spots.get('ohio-stadium')).toEqual({
      x: base.x + base.width / 2,
      y: base.y + base.height / 2,
    });
  });

  it('names each area once, at its biggest part, inside the map', async () => {
    for (const entry of built) {
      const map = await realMap(entry.map!);
      const labels = regionLabels(map);
      const names = new Set(map.regions.map((region) => region.name));
      expect(labels.map((label) => label.text).sort()).toEqual([...names].sort());
      for (const label of labels) {
        expect(label.x).toBeGreaterThan(0);
        expect(label.x).toBeLessThan(map.width * TILE);
        expect(label.y).toBeGreaterThan(0);
        expect(label.y).toBeLessThan(map.height * TILE);
      }
    }
    const newport = await realMap('newport-beach');
    expect(newport.regions.filter((region) => region.name === 'Newport Pier')).toHaveLength(2);
    expect(regionLabels(newport).filter((label) => label.text === 'Newport Pier')).toHaveLength(1);
  });

  it('says which area a point is in', async () => {
    const map = await realMap('ohio-state');
    expect(regionNameAt(map, { x: 14 * TILE, y: 39 * TILE })).toBe('Mirror Lake');
    const nowhere = await realMap('mvrc');
    expect(regionNameAt(nowhere, { x: 40, y: 40 })).toBeUndefined();
  });

  it('fits the whole place, and looks closer without going past life size', () => {
    const view = { width: 440, height: 168 };
    // A theme park, 120 × 84 tiles: limited by its height.
    expect(fitScale({ width: 1920, height: 1344 }, view)).toBeCloseTo(168 / 1344);
    expect(closeScale(168 / 1344)).toBe(0.5);
    // A small club is already big: closer, but never above 1.
    expect(closeScale(0.3)).toBe(0.75);
    expect(closeScale(0.6)).toBe(1);
  });

  it('keeps the closer view inside the picture, and centers a small one', () => {
    const view = { width: 440, height: 168 };
    const world = { width: 1600, height: 1000 };
    // In the middle: her point is in the middle of the view.
    expect(panToward({ x: 800, y: 500 }, 0.5, world, view)).toEqual({ x: -180, y: -166 });
    // At a corner: stopped at the picture's edge.
    expect(panToward({ x: 0, y: 0 }, 0.5, world, view)).toEqual({ x: 0, y: 0 });
    expect(panToward({ x: 1600, y: 1000 }, 0.5, world, view)).toEqual({ x: -360, y: -332 });
    // Narrower than the view: centered, whatever was asked.
    expect(clampPan({ x: -50, y: 0 }, 0.25, { width: 800, height: 400 }, view)).toEqual({
      x: 120,
      y: 34,
    });
  });

  it("keeps area names from overlapping, the first one's first", () => {
    const labels = [
      { text: 'Mirror Lake', x: 100, y: 50, width: 60 },
      { text: 'The Oval', x: 150, y: 54, width: 44 },
      { text: 'High Street', x: 100, y: 80, width: 58 },
      { text: 'Orton Hall', x: 168, y: 50, width: 50 },
    ];
    expect(spreadLabels(labels, 11).map((label) => label.text)).toEqual([
      'Mirror Lake',
      'High Street',
      'Orton Hall',
    ]);
    // Never over her: High Street steps just below her (out of the way of the others).
    const her = { left: 92, right: 108, top: 64, bottom: 84 };
    expect(spreadLabels(labels, 11, [her])).toEqual([
      labels[0],
      { ...labels[2], y: 91 },
      labels[3],
    ]);
    // …unless that's outside the picture: then above, and if neither, left out.
    const picture = { left: 0, right: 200, top: 0, bottom: 95 };
    expect(spreadLabels(labels, 11, [her], 3, picture).map((label) => label.text)).toEqual([
      'Mirror Lake',
      'Orton Hall',
    ]);
    // A heart under a name: the name steps just below it, the heart stays seen.
    const heart = { left: 96, right: 104, top: 76, bottom: 84 };
    const placed = spreadLabels([labels[2]!], 11, [heart]);
    expect(placed).toEqual([{ ...labels[2], y: 91 }]);
    // Stepping aside never puts a name over another name: below taken, it goes above;
    // both taken, it's left out.
    const below = { text: 'Below', x: 100, y: 92, width: 40 };
    const above = { text: 'Above', x: 100, y: 66, width: 40 };
    expect(spreadLabels([below, labels[2]!], 11, [heart]).map((label) => label.y)).toEqual([
      92, 69,
    ]);
    expect(
      spreadLabels([below, above, labels[2]!], 11, [heart]).map((label) => label.text),
    ).toEqual(['Below', 'Above']);
  });

  it('keeps markers whole inside the picture', () => {
    const size = { width: 200, height: 100 };
    const head = { left: 8, right: 8, top: 21, bottom: 1 };
    expect(keepInside({ x: 50, y: 50 }, head, size)).toEqual({ x: 50, y: 50 });
    expect(keepInside({ x: 2, y: 100 }, head, size)).toEqual({ x: 8, y: 99 });
    expect(keepInside({ x: 199, y: 3 }, head, size)).toEqual({ x: 192, y: 21 });
    // Wider than the picture: centered on it.
    expect(keepInside({ x: 10, y: 50 }, { ...head, left: 120, right: 120 }, size).x).toBe(100);
  });
});

describe('memory hints', () => {
  const her = { x: 50 * TILE, y: 50 * TILE };
  const at = (dx: number, dy: number) => ({ x: her.x + dx * TILE, y: her.y + dy * TILE });
  const memory = (id: string, dx: number, dy: number, extra: Partial<HintMemory> = {}) => ({
    id,
    at: at(dx, dy),
    required: true,
    ...extra,
  });
  const ask = (overrides: Partial<HintRequest>) =>
    memoryHint({
      her,
      unfound: [],
      total: 3,
      wayForwardOpen: false,
      regionAt: () => undefined,
      ...overrides,
    });

  it('tells the direction with up the map as north', () => {
    expect(compassDirection(her, at(0, -10))).toBe('north');
    expect(compassDirection(her, at(10, -10))).toBe('north-east');
    expect(compassDirection(her, at(10, 1))).toBe('east');
    expect(compassDirection(her, at(-10, 10))).toBe('south-west');
    expect(compassDirection(her, at(0, 10))).toBe('south');
    expect(compassDirection(her, at(-10, -9))).toBe('north-west');
  });

  it('says how far, in plain words', () => {
    expect(distanceWords(5)).toBe(UI_TEXT.hints.distance.near);
    expect(distanceWords(20)).toBe(UI_TEXT.hints.distance.middle);
    expect(distanceWords(60)).toBe(UI_TEXT.hints.distance.far);
  });

  it('points to the nearest memory needed for the chapter before the extras', () => {
    const hint = ask({
      unfound: [
        memory('extra', 4, 0, { required: false }),
        memory('far', -40, 0),
        memory('near', 0, 20),
      ],
    });
    expect(hint.memoryId).toBe('near');
    expect(hint.lines).toEqual(['A memory is waiting a little way to the south.']);
    // With only extras left, it points to those.
    const extras = ask({ unfound: [memory('extra', 8, -8, { required: false })] });
    expect(extras.memoryId).toBe('extra');
    expect(extras.lines).toEqual(['An extra memory is hiding not far to the north-east.']);
  });

  it("names the memory's area when she isn't in it already", () => {
    const regionAt = (point: { x: number }) =>
      point.x > her.x + TILE ? 'The Oval' : 'High Street';
    expect(ask({ unfound: [memory('m', 20, 0)], regionAt }).lines).toEqual([
      'A memory is waiting a little way to the east, around the Oval.',
    ]);
    // Same area as hers: just the direction.
    const same = () => 'Mirror Lake';
    expect(ask({ unfound: [memory('m', 20, 0)], regionAt: same }).lines).toEqual([
      'A memory is waiting a little way to the east.',
    ]);
    expect(inSentence('Main Street, U.S.A.')).toBe('Main Street, U.S.A.');
  });

  it('says "right here" when it is very close', () => {
    const hint = ask({ unfound: [memory('m', HINT_CLOSE_TILES - 1, 0)] });
    expect(hint.lines).toEqual([UI_TEXT.hints.memoryClose]);
  });

  it('says a hint written in the content first', () => {
    const hint = ask({
      unfound: [memory('m', -20, 0, { hint: '  Where we sat by the water.  ' })],
    });
    expect(hint.lines).toEqual([
      'Where we sat by the water.',
      'A memory is waiting a little way to the west.',
    ]);
  });

  it('rings roughly where it is, the same each time, never exactly on it', () => {
    const target = memory('ohio-stadium', 20, 0);
    const circle = ask({ unfound: [target] }).circle!;
    expect(circle).toEqual(circleAround(target));
    const off = Math.hypot(circle.x - target.at.x, circle.y - target.at.y);
    expect(off).toBeGreaterThan(TILE / 2);
    expect(off).toBeLessThan(circle.radius - TILE);
  });

  it('says when everything here is found, and whether the way forward is open', () => {
    expect(ask({ wayForwardOpen: true })).toEqual({
      lines: [UI_TEXT.hints.allFound, UI_TEXT.hints.wayOpen],
      circle: null,
      memoryId: null,
    });
    expect(ask({ wayForwardOpen: false }).lines).toEqual([UI_TEXT.hints.allFound]);
    expect(ask({ total: 0 }).lines).toEqual([UI_TEXT.hints.none]);
  });

  it('points to him once every memory is found and the ending is waiting', () => {
    const waiting = { name: 'Him', at: at(0, -30) };
    const hint = ask({ waiting });
    expect(hint.lines).toEqual(['Him is waiting for you a long way to the north.']);
    expect(hint.circle).toMatchObject({ x: waiting.at.x, y: waiting.at.y });
    // A memory still to find comes first.
    expect(ask({ waiting, unfound: [memory('m', 5, 0)] }).memoryId).toBe('m');
  });
});

describe('a memory hint in the content', () => {
  const parse = (interaction: Record<string, unknown>) => {
    const list: ContentIssue[] = [];
    const content = parseLocation(
      {
        id: 'zoo',
        chapter: 5,
        displayName: 'Zoo',
        intro: [],
        interactions: [
          {
            id: 'first-snow',
            required: true,
            steps: [{ type: 'dialogue', pages: ['Snow!'] }],
            ...interaction,
          },
        ],
      },
      new IssueList('content.json', list),
      { folder: 'content/locations/05-zoo', characterIds: characters },
      { id: 'zoo', chapter: 5 },
    );
    return { interaction: content.interactions[0]!, list: messages(list) };
  };

  it('is read for memories', () => {
    const { interaction, list } = parse({
      type: 'memory',
      title: 'First snow',
      hint: 'Near the tall trees.',
    });
    expect(interaction.hint).toBe('Near the tall trees.');
    expect(list).toEqual([]);
  });

  it('is left out when empty, and warned about on anything else', () => {
    expect(
      parse({ type: 'memory', title: 'First snow', hint: '' }).interaction.hint,
    ).toBeUndefined();
    const sign = parse({ type: 'sign', hint: 'Over there.' });
    expect(sign.interaction.hint).toBeUndefined();
    expect(sign.list.join('\n')).toContain('"hint" is only used for memories.');
    const long = parse({ type: 'memory', title: 'First snow', hint: 'x'.repeat(120) });
    expect(long.interaction.hint).toHaveLength(120);
    expect(long.list.join('\n')).toContain('This hint is 120 characters');
  });
});
