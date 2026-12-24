import { describe, expect, it } from 'vitest';
import { trailGrids, paintTrailSheet, TRAIL_FRAME } from '../src/game/art/trailArt';
import { IssueList, type ContentIssue } from '../src/game/content/issues';
import { CHAPTERS, mapFile } from '../src/game/content/locations';
import type { MapDefinition } from '../src/game/maps/mapTypes';
import { parseMap } from '../src/game/maps/parseMap';
import { reachableTiles } from '../src/game/maps/collision';
import { startPosition } from '../src/game/maps/placement';
import {
  distanceAt,
  eighth,
  clearLine,
  marksOn,
  placeOnRoute,
  routeBlocked,
  routeField,
  routeFrom,
  routeHidden,
  trailFrom,
  trailMarks,
  type TrailMark,
} from '../src/game/maps/route';
import { DEFAULT_SETTINGS, sanitizeSettings } from '../src/game/save/settings';
import { readPublicJson } from './support/publicContent';

const characters = ['her', 'him'];
const messages = (list: readonly ContentIssue[]) =>
  list.map((issue) => `${issue.level} ${issue.path}: ${issue.message}`);
const TILE = 16;

function parse(json: unknown): MapDefinition {
  const list: ContentIssue[] = [];
  const map = parseMap(json, new IssueList('maps/test.json', list), 'test', characters);
  expect(messages(list).filter((m) => m.startsWith('error'))).toEqual([]);
  return map!;
}

/**
 * A room with a wall across the middle and a gap at its left end; the exit is at the
 * top right, so from the bottom right the way goes left, up through the gap and back.
 */
const room = {
  id: 'test',
  tileset: 'club',
  legend: { '.': 'carpet', '#': 'lobby-wall' },
  ground: [
    '..........',
    '..........',
    '..........',
    '..#######.',
    '..#######.',
    '..........',
    '..........',
    '..........',
  ].map((row) => row.replace(/\.$/, '#')),
  player: { x: 8, y: 7, facing: 'up' },
  exits: [{ to: 'next', x: 8, y: 0, width: 1, height: 1, arrive: { x: 8, y: 1 } }],
};

describe('the way to the next place', () => {
  const map = parse(room);
  const exit = map.exits[0]!;
  const field = routeField(map, exit);

  it('measures the walk to the exit around walls', () => {
    expect(distanceAt(field, 8, 0)).toBe(0);
    // A step, and a little more beside the edge; a diagonal step costs more than a straight one.
    expect(distanceAt(field, 7, 0)).toBeGreaterThanOrEqual(TILE);
    expect(distanceAt(field, 7, 1)).toBeGreaterThanOrEqual(TILE * Math.SQRT2);
    // A wall tile: no way.
    expect(distanceAt(field, 4, 3)).toBe(Infinity);
    // Just below the wall it's a long way round, through the gap on the left.
    expect(distanceAt(field, 5, 5)).toBeGreaterThan(distanceAt(field, 5, 2) + 6 * TILE);
  });

  it('goes downhill from her, round the wall, to the exit', () => {
    const route = routeFrom(field, { x: 8, y: 7 });
    expect(route[0]).toEqual({ x: 8, y: 7 });
    expect(route[route.length - 1]).toEqual({ x: 8, y: 0 });
    // Through the gap (x 0–1) and never through the wall.
    expect(route.some((step) => step.x <= 1 && (step.y === 3 || step.y === 4))).toBe(true);
    const blocked = routeBlocked(map);
    expect(route.every((step) => !blocked[step.y]![step.x])).toBe(true);
    // Never cuts a corner: each diagonal step has both sides open.
    for (let i = 1; i < route.length; i++) {
      const [a, b] = [route[i - 1]!, route[i]!];
      expect(Math.max(Math.abs(b.x - a.x), Math.abs(b.y - a.y))).toBe(1);
      if (a.x !== b.x && a.y !== b.y) {
        expect(blocked[a.y]![b.x]).toBe(false);
        expect(blocked[b.y]![a.x]).toBe(false);
      }
    }
  });

  it('starts from the nearest open tile when hers has no way', () => {
    const route = routeFrom(field, { x: 4, y: 3 });
    expect(route.length).toBeGreaterThan(1);
    expect(Math.abs(route[0]!.x - 4) + Math.abs(route[0]!.y - 3)).toBeLessThanOrEqual(2);
  });

  it('puts a few marks in front of her, pointing along the way', () => {
    const her = { x: 8.5 * TILE, y: 7.5 * TILE };
    const marks = trailMarks(field, her, { spacing: 24, ahead: 18, count: 5 });
    expect(marks).toHaveLength(5);
    // Fixed spacing, each nearer the exit than the last, the first well ahead of her.
    const herDistance = trailFrom(field, { x: 8, y: 7 }).left[0]!;
    expect(marks[0]!.distance).toBeLessThanOrEqual(herDistance - 18);
    marks.forEach((mark, index) => {
      expect(mark.distance % 24).toBe(0);
      if (index > 0) expect(mark.distance).toBe(marks[index - 1]!.distance - 24);
    });
    // From the bottom right corner the way starts by heading left (west or south-west…
    // north-west): never toward the wall above her.
    expect([3, 4, 5]).toContain(marks[0]!.direction);
  });

  it('straightens the way into a few clean runs with room to walk', () => {
    const trail = trailFrom(field, { x: 8, y: 7 });
    expect(trail.path.length).toBeLessThan(trail.route.length);
    expect(trail.path.length).toBeLessThanOrEqual(6);
    expect(trail.path[0]).toMatchObject({ x: 8.5 * TILE, y: 7.5 * TILE });
    expect(trail.path.at(-1)).toMatchObject({ x: 8.5 * TILE, y: 0.5 * TILE, d: 0 });
    for (let i = 1; i < trail.path.length; i++) {
      expect(clearLine(trail.path[i - 1]!, trail.path[i]!, field.blocked)).toBe(true);
    }
    // Through a wall, never.
    expect(
      clearLine({ x: 5 * TILE, y: 2.5 * TILE }, { x: 5 * TILE, y: 5.5 * TILE }, field.blocked),
    ).toBe(false);
    // Each tile's length left goes down along the way, to 0 at the exit.
    trail.left.forEach((left, i) => {
      if (i > 0) expect(left).toBeLessThanOrEqual(trail.left[i - 1]!);
    });
    expect(trail.left.at(-1)).toBe(0);
  });

  it('keeps the way out from behind props, where their art could hide the marks', () => {
    // A bench in the open top row: the two rows above it may be hidden behind its art.
    const withBench = parse({ ...room, props: [{ kind: 'bench', x: 4, y: 2 }] });
    const hidden = routeHidden(withBench, routeBlocked(withBench));
    expect(hidden[1]?.slice(4, 6)).toEqual([true, true]);
    expect(hidden[0]?.slice(4, 6)).toEqual([true, true]);
    expect(hidden[1]?.[3]).toBe(false);
    expect(hidden[2]?.[4]).toBe(false);
    // A straight run behind it is refused, though nothing solid is in the way.
    const benchField = routeField(withBench, withBench.exits[0]!);
    const a = { x: 3.5 * TILE, y: 1.5 * TILE };
    const b = { x: 6.5 * TILE, y: 1.5 * TILE };
    expect(clearLine(a, b, benchField.blocked)).toBe(true);
    expect(clearLine(a, b, benchField.blocked, benchField.hidden)).toBe(false);
  });

  const options = { spacing: 24, ahead: 18, count: 5 };
  const key = (mark: { x: number; y: number; direction: number }) =>
    `${mark.x},${mark.y},${mark.direction}`;
  /** Every mark of `after` within the first view is one of `before`; returns how many. */
  const sameWhereTheyMeet = (before: TrailMark[], after: TrailMark[]): number => {
    const farthest = Math.min(...before.map((mark) => mark.distance));
    const overlap = after.filter((mark) => mark.distance >= farthest);
    for (const mark of overlap) expect(before.map(key)).toContain(key(mark));
    return overlap.length;
  };

  it('keeps marks where they are as she walks along the way', () => {
    const trail = trailFrom(field, { x: 8, y: 7 });
    const before = marksOn(trail.path, trail.left[0]!, options);
    const later = marksOn(trail.path, trail.left[2]!, options);
    expect(later).toHaveLength(5);
    expect(sameWhereTheyMeet(before, later)).toBeGreaterThanOrEqual(2);
  });

  it('keeps to the way shown while she steps beside it, so the marks stay still', () => {
    const trail = trailFrom(field, { x: 8, y: 7 });
    const before = marksOn(trail.path, trail.left[0]!, options);
    // One tile to the side of the third step: still on this way, the same marks ahead.
    const beside = { x: trail.route[2]!.x, y: trail.route[2]!.y - 1 };
    const index = placeOnRoute(trail.route, beside);
    expect(index).toBeGreaterThanOrEqual(1);
    const after = marksOn(trail.path, trail.left[index]!, options);
    expect(sameWhereTheyMeet(before, after)).toBeGreaterThanOrEqual(2);
    // On a straight way: beside it is on it (the nearest step, further along on a tie);
    // two tiles off she has strayed, and a new way is needed.
    const line = [0, 1, 2, 3, 4].map((x) => ({ x, y: 0 }));
    expect(placeOnRoute(line, { x: 2, y: 0 })).toBe(2);
    expect(placeOnRoute(line, { x: 2, y: 1 })).toBe(2);
    expect(placeOnRoute(line, { x: 5, y: 1 })).toBe(4);
    expect(placeOnRoute(line, { x: 2, y: 2 })).toBe(-1);
  });

  it('shows none right at the exit', () => {
    const marks = trailMarks(field, { x: 8.5 * TILE, y: 1.5 * TILE }, options);
    expect(marks).toEqual([]);
  });

  it('finds a way to the next place from everywhere she can walk, in every chapter', async () => {
    for (const chapter of CHAPTERS) {
      const list: ContentIssue[] = [];
      const real = parseMap(
        await readPublicJson(mapFile(chapter.map!)),
        new IssueList('map', list),
        chapter.map!,
        characters,
      )!;
      const next = real.exits.find((candidate) => candidate.to === 'next');
      if (!next) continue;
      // From every tile she can walk to, there's a way.
      const realField = routeField(real, next);
      const blocked = routeBlocked(real);
      const start = startPosition(real, { via: 'previous' });
      const from = { x: Math.floor(start.x / TILE), y: Math.floor(start.y / TILE) };
      const reached = reachableTiles(real, from, blocked);
      let far = { x: from.x, y: from.y, d: 0 };
      reached.forEach((row, y) =>
        row.forEach((walkable, x) => {
          if (!walkable) return;
          const d = distanceAt(realField, x, y);
          expect(Number.isFinite(d), `${chapter.id} (${x}, ${y})`).toBe(true);
          if (d > far.d) far = { x, y, d };
        }),
      );
      // From the farthest of them, the way ends at the exit, in clear straight runs, with
      // all five marks.
      const route = routeFrom(realField, far);
      expect(distanceAt(realField, route.at(-1)!.x, route.at(-1)!.y), chapter.id).toBe(0);
      const trail = trailFrom(realField, far);
      for (let i = 1; i < trail.path.length; i++) {
        expect(clearLine(trail.path[i - 1]!, trail.path[i]!, realField.blocked), chapter.id).toBe(
          true,
        );
      }
      const her = { x: (far.x + 0.5) * TILE, y: (far.y + 0.5) * TILE };
      expect(trailMarks(realField, her, options), chapter.id).toHaveLength(5);
    }
  });
});

describe('the trail art', () => {
  it('points in each of eight directions, every quarter turn the same shape', () => {
    const grids = trailGrids();
    expect(grids).toHaveLength(8);
    const count = (grid: string[]) => grid.join('').split('x').length - 1;
    expect(new Set(grids.filter((_, i) => i % 2 === 0).map(count)).size).toBe(1);
    expect(new Set(grids.filter((_, i) => i % 2 === 1).map(count)).size).toBe(1);
    // East's point is on the right, halfway down; south's is near the bottom.
    let tip = { x: -1, y: -1 };
    grids[0]!.forEach((row, y) =>
      [...row].forEach((ch, x) => {
        if (ch === 'x' && x > tip.x) tip = { x, y };
      }),
    );
    expect(tip.y).toBe(5);
    const rows = grids[2]!.map((row, y) => (row.includes('x') ? y : -1));
    expect(Math.max(...rows)).toBeGreaterThan(5);
  });

  it('is one sheet of eight frames with a soft edge', () => {
    const sheet = paintTrailSheet();
    expect(sheet.width).toBe(TRAIL_FRAME.width * 8);
    expect(sheet.height).toBe(TRAIL_FRAME.height);
    const colors = new Set<string>();
    for (let y = 0; y < sheet.height; y++) {
      for (let x = 0; x < sheet.width; x++) {
        const color = sheet.get(x, y);
        if (color) colors.add(color);
      }
    }
    expect(colors.size).toBe(2);
    // The edge is see-through (#rrggbbaa).
    expect([...colors].some((color) => color.length === 9)).toBe(true);
  });

  it('turns an angle into one of eight directions', () => {
    expect(eighth(0)).toBe(0);
    expect(eighth(Math.PI / 2)).toBe(2);
    expect(eighth(Math.PI)).toBe(4);
    expect(eighth(-Math.PI / 2)).toBe(6);
    expect(eighth(-Math.PI / 4)).toBe(7);
  });
});

describe('the "Show the way" setting', () => {
  it('is on unless turned off, and kept as a yes or no', () => {
    expect(DEFAULT_SETTINGS.wayTrail).toBe(true);
    expect(sanitizeSettings({}).settings.wayTrail).toBe(true);
    expect(sanitizeSettings({ wayTrail: false })).toEqual({
      settings: { ...DEFAULT_SETTINGS, wayTrail: false },
      problems: [],
    });
    expect(sanitizeSettings({ wayTrail: 'no' })).toEqual({
      settings: DEFAULT_SETTINGS,
      problems: ['Setting "wayTrail" is invalid.'],
    });
  });
});
