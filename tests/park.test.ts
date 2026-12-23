import { describe, expect, it } from 'vitest';
import { FOOTBRIDGE, paintFootbridge } from '../src/game/art/parkDecals';
import { paintParkTileset } from '../src/game/art/parkTileset';
import {
  coverage,
  emptyImage,
  paintCanopy,
  paintMapTerrain,
  paintPaths,
  paintWater,
  type TerrainGrid,
} from '../src/game/art/terrain';
import {
  BIRD_FRAME,
  BIRD_KINDS,
  BIRD_POSES,
  DUCK_FRAME,
  DUCK_KINDS,
  DUCK_POSES,
  LEAF_COLORS,
  LEAF_FRAME,
  paintBirdSheet,
  paintDuckSheet,
  paintLeafSheet,
} from '../src/game/art/wildlifeArt';
import { IssueList, type ContentIssue } from '../src/game/content/issues';
import { DECAL_SPECS } from '../src/game/maps/decals';
import { MAX_BIRDS, MAX_DUCKS, type MapDefinition } from '../src/game/maps/mapTypes';
import { parseMap } from '../src/game/maps/parseMap';
import { SIDE_BY_SIDE, findBlockedRoutes, mapRoute, sideBySide } from '../src/game/maps/routes';
import {
  TILESETS,
  solidTileIndices,
  terrainTileIndices,
  tileIndex,
} from '../src/game/maps/tilesets';
import {
  DUCK,
  birdPerches,
  duckWaters,
  fleeDirection,
  isStartled,
  nextPaddle,
  pickSpot,
} from '../src/game/maps/wildlife';
import { readingTime } from '../src/game/ui/dialogue';
import { createRng } from '../src/game/utils/random';
import { FollowTrail, followSpeed } from '../src/game/utils/followTrail';
import { Route } from '../src/game/utils/route';

/** A grid from rows of '#' (terrain) and '.' (not). */
function grid(rows: string[]): TerrainGrid {
  return {
    width: rows[0]!.length,
    height: rows.length,
    has: (x, y) => rows[y]?.[x] === '#',
  };
}

describe('routes', () => {
  const waypoints = [
    { x: 0, y: 0 },
    { x: 100, y: 0 },
    { x: 100, y: 100 },
  ];

  it('starts and ends on its waypoints, and rounds turns on the inside', () => {
    const route = new Route(waypoints);
    expect(route.start).toMatchObject({ x: 0, y: 0 });
    expect(route.end).toMatchObject({ x: 100, y: 100 });
    const points = route.sample(1);
    // Never outside the waypoints' box: no swinging out before a turn.
    for (const p of points) {
      expect(p.x).toBeGreaterThanOrEqual(-0.001);
      expect(p.x).toBeLessThanOrEqual(100.001);
      expect(p.y).toBeGreaterThanOrEqual(-0.001);
      expect(p.y).toBeLessThanOrEqual(100.001);
    }
    // The bend passes close to the corner, cutting it a little.
    const closest = Math.min(...points.map((p) => Math.hypot(p.x - 100, p.y)));
    expect(closest).toBeGreaterThan(3);
    expect(closest).toBeLessThan(10);
  });

  it('is a little shorter than the straight legs, for the cut corner', () => {
    const route = new Route(waypoints);
    expect(route.length).toBeGreaterThan(185);
    expect(route.length).toBeLessThan(200);
  });

  it('is measured by distance, with a heading along the way', () => {
    const route = new Route(waypoints);
    const points = route.sample(2);
    for (let i = 1; i < points.length; i++) {
      const a = points[i - 1]!;
      const b = points[i]!;
      expect(Math.hypot(b.x - a.x, b.y - a.y)).toBeLessThanOrEqual(2.01);
    }
    expect(route.at(10).heading).toBeCloseTo(0, 1);
    expect(route.at(route.length - 10).heading).toBeCloseTo(Math.PI / 2, 1);
    // Beyond the ends, it stays at the ends.
    expect(route.at(-5)).toEqual(route.start);
    expect(route.at(route.length + 50)).toEqual(route.end);
  });

  it('needs two waypoints', () => {
    expect(() => new Route([{ x: 0, y: 0 }])).toThrow();
  });
});

describe('pages that turn by themselves', () => {
  it('stay long enough to read, longer for longer pages', () => {
    expect(readingTime('Hi')).toBeGreaterThanOrEqual(1500);
    expect(readingTime('A much longer page with plenty to read in it.')).toBeGreaterThan(
      readingTime('Hi') + 2000,
    );
  });
});

describe('following her', () => {
  it('aims for a spot the gap behind her, along the way she went', () => {
    const trail = new FollowTrail(20);
    trail.reset({ x: 0, y: 0 }, { x: 20, y: 0 });
    // She walks right, then down.
    for (let x = 20; x <= 60; x += 2) trail.record({ x, y: 0 });
    for (let y = 2; y <= 10; y += 2) trail.record({ x: 60, y });
    const target = trail.target({ x: 60, y: 10 });
    // 10 px back up, then 10 px back left: around the corner, not across it.
    expect(target.x).toBeCloseTo(50, 0);
    expect(target.y).toBeCloseTo(0, 0);
  });

  it('starts from a straight line between them', () => {
    const trail = new FollowTrail(16);
    trail.reset({ x: 0, y: 0 }, { x: 0, y: 40 });
    const target = trail.target({ x: 0, y: 40 });
    expect(target.y).toBeCloseTo(24, 0);
  });

  it('stays put when the trail is shorter than the gap', () => {
    const trail = new FollowTrail(30);
    trail.reset({ x: 5, y: 5 }, { x: 10, y: 5 });
    expect(trail.target({ x: 10, y: 5 })).toEqual({ x: 5, y: 5 });
  });

  it('only remembers so much trail', () => {
    const trail = new FollowTrail(20);
    trail.reset({ x: 0, y: 0 }, { x: 0, y: 0 });
    for (let x = 0; x <= 3000; x += 3) trail.record({ x, y: 0 });
    // Still finds its spot, and the old footsteps are gone (the target is near her).
    expect(trail.target({ x: 3000, y: 0 }).x).toBeCloseTo(2980, 0);
  });

  it('walks at her pace, catches up a bit faster, and rests when close', () => {
    expect(followSpeed(0.5, 80, 100)).toBe(0);
    expect(followSpeed(4, 80, 100)).toBeGreaterThan(80);
    expect(followSpeed(100, 80, 100)).toBe(100);
    expect(followSpeed(10, 0, 100)).toBe(30);
  });
});

describe('terrain', () => {
  const tile = 16;

  it('cuts straight tile borders exactly on the border', () => {
    const field = coverage(grid(['##..', '##..']), tile, 5);
    const width = 4 * tile;
    const row = 16;
    // The last terrain pixel is in, the first one past the border out.
    expect(field[row * width + 31]!).toBeGreaterThan(0.5);
    expect(field[row * width + 32]!).toBeLessThan(0.5);
    expect(field[row * width + 5]!).toBe(1);
    expect(field[row * width + 60]!).toBe(0);
  });

  it('rounds outer corners and fills inner ones', () => {
    const field = coverage(grid(['#.', '..']), tile, 5);
    const width = 2 * tile;
    // The very corner pixel of the single tile is cut away...
    expect(field[15 * width + 15]!).toBeLessThan(0.5);
    const inner = coverage(grid(['##', '#.']), tile, 5);
    // ...and the corner of the missing tile is filled in.
    expect(inner[16 * width + 16]!).toBeGreaterThan(0.5);
  });

  it('keeps going past the edge of the map', () => {
    const field = coverage(grid(['#.', '#.']), tile, 5);
    // The left edge is the woods' own: no border drawn there.
    expect(field[0]!).toBe(1);
  });

  it('paints paths and water only on their own tiles (and a little rounding)', () => {
    const image = emptyImage(4 * tile, 2 * tile);
    paintPaths(image, grid(['##..', '##..']), tile, 1);
    const alpha = (x: number, y: number): number => image.data[(y * image.width + x) * 4 + 3]!;
    expect(alpha(10, 10)).toBe(255);
    expect(alpha(50, 10)).toBe(0);
    const pond = emptyImage(4 * tile, 4 * tile);
    paintWater(pond, grid(['....', '.##.', '.##.', '....']), tile, 1);
    const at = (x: number, y: number): number => pond.data[(y * pond.width + x) * 4 + 3]!;
    expect(at(32, 32)).toBe(255);
    expect(at(4, 4)).toBe(0);
  });

  it('paints the same picture every time', () => {
    const a = emptyImage(3 * tile, 3 * tile);
    const b = emptyImage(3 * tile, 3 * tile);
    paintCanopy(a, grid(['###', '#..', '###']), tile, 7);
    paintCanopy(b, grid(['###', '#..', '###']), tile, 7);
    expect(a.data).toEqual(b.data);
    // Solid in the middle of the woods, open in the clearing.
    const alpha = (x: number, y: number): number => a.data[(y * a.width + x) * 4 + 3]!;
    expect(alpha(8, 8)).toBe(255);
    expect(alpha(40, 24)).toBe(0);
  });
});

// ── The park map: its fields, routes, animals and art ─────────────────────────

const characterIds = ['her', 'him'];
function parsePark(json: unknown): { map: MapDefinition | undefined; list: ContentIssue[] } {
  const list: ContentIssue[] = [];
  return { map: parseMap(json, new IssueList('maps/test.json', list), 'test', characterIds), list };
}
const messages = (list: readonly ContentIssue[]): string[] =>
  list.map((issue) => `${issue.level} ${issue.path}: ${issue.message}`);

/** A little park: a 2-wide path down the middle, water on the right with a bridge. */
const park = {
  id: 'test',
  tileset: 'park',
  legend: { '.': 'grass', '=': 'path', '~': 'water', b: 'bridge', W: 'woods' },
  ground: [
    'WWWWWWWWWW',
    'W..==..~~W',
    'W..==~~~~W',
    'W..==~~~~W',
    'W..==~~~~W',
    'W..==bb~~W',
    'W..==~~~~W',
    'WWWWWWWWWW',
  ],
  player: { x: 3, y: 6, facing: 'up' },
  characters: [{ character: 'him', x: 2, y: 1, facing: 'down' }],
};

describe('park map fields', () => {
  it('reads routes through whole and half tiles', () => {
    const { map, list } = parsePark({
      ...park,
      routes: {
        down: [
          { x: 3.5, y: 1 },
          { x: 3.5, y: 6 },
        ],
        short: [{ x: 3, y: 1 }],
        odd: [
          { x: 3.3, y: 1 },
          { x: 3, y: 2 },
        ],
        away: [
          { x: 3, y: 1 },
          { x: 30, y: 2 },
        ],
      },
    });
    expect(map?.routes).toEqual({
      down: [
        { x: 3.5, y: 1 },
        { x: 3.5, y: 6 },
      ],
    });
    expect(messages(list)).toEqual([
      'error routes.short: A route needs at least two tiles to walk between.',
      'error routes.odd[0].x: Expected a whole or half number of tiles (like 8 or 8.5), found 3.3.',
      'error routes.odd: A route needs at least two tiles to walk between.',
      'error routes.away[1]: Position (30, 2) is outside the map.',
      'error routes.away: A route needs at least two tiles to walk between.',
    ]);
  });

  it('reads the light, leaves, birds and ducks', () => {
    const plain = parsePark(park).map!;
    expect([plain.light, plain.leaves, plain.birds, plain.ducks]).toEqual([undefined, false, 0, 0]);
    const lively = parsePark({ ...park, light: 'afternoon', leaves: true, birds: 3, ducks: 2 });
    expect(lively.list).toEqual([]);
    expect(lively.map).toMatchObject({ light: 'afternoon', leaves: true, birds: 3, ducks: 2 });
    const wrong = parsePark({ ...park, light: 'noon', birds: 40, ducks: -1 });
    expect(messages(wrong.list)).toEqual([
      'error light: "noon" is not one of: afternoon, sunny, golden-hour, sunset, sundown, dusk, night, lamplight, starlight, enchanted.',
      `error birds: 40 is out of range (0 to ${MAX_BIRDS}).`,
      `error ducks: -1 is out of range (0 to ${MAX_DUCKS}).`,
    ]);
    // Ducks need water.
    const dry = parsePark({
      ...park,
      tileset: 'sandbox',
      legend: { '.': 'grass', '=': 'path', '~': 'grass', b: 'grass', W: 'grass' },
      ducks: 1,
    });
    expect(messages(dry.list)).toEqual([
      'warning ducks: Ducks need water, and the "sandbox" tileset has none.',
    ]);
  });
});

describe('walking side by side', () => {
  it('puts her on the right of the way, him on the left and a step behind', () => {
    // Walking down the screen: her right is the screen's left.
    const down = sideBySide({ x: 100, y: 100, heading: Math.PI / 2 });
    expect(down.her.x).toBeCloseTo(100 - SIDE_BY_SIDE.apart / 2);
    expect(down.him.x).toBeCloseTo(100 + SIDE_BY_SIDE.apart / 2);
    expect(down.him.y).toBeCloseTo(100 - SIDE_BY_SIDE.lag);
    // Walking across, he drops back further so both stay in view.
    const right = sideBySide({ x: 100, y: 100, heading: 0 });
    expect(right.her.y).toBeCloseTo(100 + SIDE_BY_SIDE.apart / 2);
    expect(right.him.y).toBeCloseTo(100 - SIDE_BY_SIDE.apart / 2);
    expect(right.him.x).toBeCloseTo(100 - SIDE_BY_SIDE.lag - SIDE_BY_SIDE.stagger);
  });

  it('routes run through the middles of tiles, or between two on halves', () => {
    const map = parsePark({
      ...park,
      routes: {
        down: [
          { x: 3.5, y: 1 },
          { x: 3.5, y: 6 },
        ],
      },
    }).map!;
    const route = mapRoute(map, 'down')!;
    expect(route.start).toMatchObject({ x: 64, y: 24 });
    expect(route.length).toBe(80);
    expect(mapRoute(map, 'nowhere')).toBeUndefined();
  });

  it('checks that both of them can walk the whole route', () => {
    const clear = parsePark({
      ...park,
      routes: {
        down: [
          { x: 3.5, y: 1 },
          { x: 3.5, y: 6 },
        ],
      },
    }).map!;
    expect(findBlockedRoutes(clear)).toEqual([]);
    // One tile over, he would be walking in the grass; she on the water's edge.
    const wet = parsePark({
      ...park,
      routes: {
        bank: [
          { x: 4.5, y: 1 },
          { x: 4.5, y: 6 },
        ],
      },
    }).map!;
    expect(findBlockedRoutes(wet)).toEqual([
      {
        path: 'routes.bank',
        message:
          'Walking "bank" side by side, he would bump into something near tile (5, 2). Move the route away from it, or give the two of them more room.',
      },
    ]);
  });
});

describe('birds and ducks', () => {
  const map = parsePark({ ...park, exits: [] }).map!;

  it('birds land on open ground, clear of water, woods and people', () => {
    const perches = birdPerches(map);
    expect(perches.length).toBeGreaterThan(0);
    for (const perch of perches) {
      const x = Math.floor(perch.x / 16);
      const y = Math.floor(perch.y / 16);
      // A tile clear all round: only the path and the grass beside it.
      expect(x === 2 || x === 3, `${x},${y}`).toBe(true);
    }
    const rng = createRng(1);
    const spot = pickSpot(perches, rng, [{ x: 56, y: 40 }], 30);
    expect(Math.hypot(spot!.x - 56, spot!.y - 40)).toBeGreaterThanOrEqual(30);
  });

  it('a bird is startled by anyone close, and flies away and up', () => {
    const bird = { x: 100, y: 100 };
    expect(isStartled(bird, [{ x: 150, y: 100 }])).toBe(false);
    expect(isStartled(bird, [{ x: 120, y: 100 }])).toBe(true);
    const away = fleeDirection(bird, [
      { x: 120, y: 100 },
      { x: 300, y: 300 },
    ]);
    expect(away.x).toBeLessThan(0);
    expect(away.y).toBeLessThan(0);
    expect(Math.hypot(away.x, away.y)).toBeCloseTo(1);
  });

  it('ducks paddle on open water, away from the banks and the bridge', () => {
    const ground = [
      'WWWWWWWWWWWW',
      'W..==~~~~~~W',
      'W..==~~~~~~W',
      'W..==~~~~~~W',
      'W..==~~~~~~W',
      'W..==~~~~~~W',
      'W..==bb~~~~W',
      'W..==~~~~~~W',
      'WWWWWWWWWWWW',
    ];
    const pond = parsePark({ ...park, ground }).map!;
    const waters = duckWaters(pond);
    expect(waters.length).toBeGreaterThan(0);
    const at = (x: number, y: number): string => ground[y]?.[x] ?? 'W';
    for (const spot of waters) {
      const x = Math.floor(spot.x / 16);
      const y = Math.floor(spot.y / 16);
      // Water all round…
      for (let dy = -1; dy <= 1; dy++) {
        for (let dx = -1; dx <= 1; dx++) expect(at(x + dx, y + dy), `${x},${y}`).toBe('~');
      }
      // …and never within two tiles of the bridge, so nobody swims under its deck.
      for (let dy = -2; dy <= 2; dy++) {
        for (let dx = -2; dx <= 2; dx++) expect(at(x + dx, y + dy), `${x},${y}`).not.toBe('b');
      }
    }
    const rng = createRng(2);
    const from = waters[0]!;
    let paddled = 0;
    for (let i = 0; i < 20; i++) {
      const next = nextPaddle(from, waters, rng);
      if (!next) continue;
      paddled++;
      expect(Math.hypot(next.x - from.x, next.y - from.y)).toBeLessThanOrEqual(DUCK.reach + 6);
      expect(at(Math.floor(next.x / 16), Math.floor(next.y / 16))).toBe('~');
    }
    expect(paddled).toBeGreaterThan(0);
    // No water, no ducks.
    const dry = parsePark({ ...park, ground: ground.map((row) => row.replace(/[~b]/g, '.')) });
    expect(duckWaters(dry.map!)).toEqual([]);
  });
});

describe('park art', () => {
  it('paints every park tile, fully opaque, side by side', () => {
    const sheet = paintParkTileset(16);
    expect(sheet.width).toBe(16 * TILESETS.park.tiles.length);
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < sheet.width; x++) expect(sheet.isOpaque(x, y), `${x},${y}`).toBe(true);
    }
  });

  it('knows which tiles are paths, water and woods', () => {
    const terrains = terrainTileIndices('park');
    expect([...terrains.keys()]).toEqual(['path', 'water', 'woods']);
    // The bridge has water beneath it and a path over it, but is walkable.
    const bridge = tileIndex('park', 'bridge');
    expect(terrains.get('water')?.has(bridge)).toBe(true);
    expect(terrains.get('path')?.has(bridge)).toBe(true);
    expect(solidTileIndices('park').has(bridge)).toBe(false);
    expect(terrainTileIndices('club').size).toBe(0);
  });

  it('paints a map’s terrain in one picture, or nothing without terrain', () => {
    const map = parsePark(park).map!;
    const image = paintMapTerrain(map)!;
    expect([image.width, image.height]).toEqual([160, 128]);
    const alpha = (x: number, y: number): number => image.data[(y * image.width + x) * 4 + 3]!;
    // Path, water and woods are painted; open grass is left to the tiles.
    expect(alpha(64, 60)).toBe(255);
    expect(alpha(120, 50)).toBe(255);
    expect(alpha(5, 5)).toBe(255);
    expect(alpha(40, 60)).toBe(0);
    const club = parsePark({
      ...park,
      tileset: 'sandbox',
      legend: { '.': 'grass', '=': 'path', '~': 'grass', b: 'grass', W: 'grass' },
    }).map!;
    expect(paintMapTerrain(club)).toBeNull();
  });

  it('fits the footbridge to a crossing 2 tiles wide and 3 long', () => {
    const art = paintFootbridge();
    expect(art.width).toBe(FOOTBRIDGE.deck + FOOTBRIDGE.rail * 2 + 3);
    expect(art.height).toBe(FOOTBRIDGE.span + FOOTBRIDGE.overhang * 2);
    expect(DECAL_SPECS.footbridge.offset).toEqual({ x: -FOOTBRIDGE.rail, y: -FOOTBRIDGE.overhang });
    expect(FOOTBRIDGE.deck).toBe(2 * 16);
    expect(FOOTBRIDGE.span).toBe(3 * 16);
  });

  it('paints animal and leaf sheets in whole frames', () => {
    const birds = paintBirdSheet();
    expect(birds.width).toBe(BIRD_FRAME.width * BIRD_POSES.length);
    expect(birds.height).toBe(BIRD_FRAME.height * BIRD_KINDS.length);
    const ducks = paintDuckSheet();
    expect(ducks.width).toBe(DUCK_FRAME.width * DUCK_POSES.length);
    expect(ducks.height).toBe(DUCK_FRAME.height * DUCK_KINDS.length);
    const leaves = paintLeafSheet();
    expect(leaves.height).toBe(LEAF_FRAME.height * LEAF_COLORS.length);
    // Every frame has something in it.
    for (const [sheet, frame] of [
      [birds, BIRD_FRAME],
      [ducks, DUCK_FRAME],
      [leaves, LEAF_FRAME],
    ] as const) {
      for (let fy = 0; fy < sheet.height; fy += frame.height) {
        for (let fx = 0; fx < sheet.width; fx += frame.width) {
          let pixels = 0;
          for (let y = fy; y < fy + frame.height; y++) {
            for (let x = fx; x < fx + frame.width; x++) if (sheet.isOpaque(x, y)) pixels++;
          }
          expect(pixels, `${fx},${fy}`).toBeGreaterThan(2);
        }
      }
    }
  });
});
