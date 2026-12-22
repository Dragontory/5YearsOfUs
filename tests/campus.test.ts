import { describe, expect, it } from 'vitest';
import {
  BUILDING_SIGN_WIDTH,
  CAMPUS_GATE_WIDTH,
  CAMPUS_HALL_WIDTH,
  DIRECTION_SIGN_WIDTH,
  LIBRARY_NAME_WIDTH,
  STADIUM_NAME_WIDTH,
} from '../src/game/art/campusProps';
import { paintCampusTileset } from '../src/game/art/campusTileset';
import { paintPlane, paintRoadTripCar } from '../src/game/art/journeyArt';
import { textWidth } from '../src/game/art/pixelFont';
import { LETTERED_PAINTERS, PROP_PAINTERS } from '../src/game/art/proceduralTextures';
import { SQUIRREL_FRAME, SQUIRREL_POSES, paintSquirrelSheet } from '../src/game/art/squirrelArt';
import { brickAt } from '../src/game/art/terrain';
import { composeCharacterFrame, FRAME_POSES } from '../src/game/characters/characterSheet';
import { STUDENTS } from '../src/game/config/students';
import { IssueList, type ContentIssue } from '../src/game/content/issues';
import { mapFile } from '../src/game/content/locations';
import { parseLocation } from '../src/game/content/parseLocation';
import { MAX_STUDENTS, type MapDefinition } from '../src/game/maps/mapTypes';
import { parseMap } from '../src/game/maps/parseMap';
import { PROP_SPECS, type PropKind } from '../src/game/maps/props';
import { regionAt } from '../src/game/maps/regions';
import {
  SQUIRREL,
  dashAway,
  nextBound,
  squirrelSpots,
  startledBy,
} from '../src/game/maps/squirrels';
import {
  STUDENT,
  between,
  headingBetween,
  isBlocked,
  nextNode,
  rightOf,
  sidestep,
} from '../src/game/maps/students';
import { TILESETS, tileIndex } from '../src/game/maps/tilesets';
import {
  distanceToSegment,
  walkwayDoors,
  walkwayField,
  walkwayGraph,
} from '../src/game/maps/walkways';
import {
  JOURNEY_MS,
  easeInOut,
  headingOnPath,
  journeyBetween,
  journeyPath,
  pointOnPath,
  trailDots,
} from '../src/game/ui/map/journeyPath';
import { MAP_STOPS } from '../src/game/ui/map/mapLayout';
import { createRng } from '../src/game/utils/random';
import { readPublicJson } from './support/publicContent';

const characters = ['her', 'him'];
const TILE = 16;

function parse(json: unknown): { map: MapDefinition | undefined; list: ContentIssue[] } {
  const list: ContentIssue[] = [];
  return { map: parseMap(json, new IssueList('maps/test.json', list), 'test', characters), list };
}

const messages = (list: readonly ContentIssue[]): string[] =>
  list.map((issue) => `${issue.level} ${issue.path}: ${issue.message}`);

/** A little quad: lawn, with a brick plaza in the corner. */
const quad = {
  id: 'test',
  tileset: 'campus',
  legend: { '.': 'grass', l: 'lawn', b: 'brick' },
  ground: [
    'llllllll', //
    'llllllll',
    'llllllll',
    'llllllbb',
    'llllllbb',
  ],
  player: { x: 0, y: 4, facing: 'up' },
};

describe('walkways on the map', () => {
  it('reads walkways, in half tiles, two tiles wide by default', () => {
    const { map, list } = parse({
      ...quad,
      walkways: [
        {
          points: [
            { x: 0, y: 2.5 },
            { x: 8, y: 2.5 },
          ],
        },
        {
          points: [
            { x: 4, y: 0 },
            { x: 4, y: 2.5 },
          ],
          width: 1,
          paving: 'concrete',
        },
      ],
      students: 3,
      squirrels: 2,
    });
    expect(list).toEqual([]);
    expect(map?.walkways).toEqual([
      {
        points: [
          { x: 0, y: 2.5 },
          { x: 8, y: 2.5 },
        ],
        width: 2,
        paving: 'brick',
      },
      {
        points: [
          { x: 4, y: 0 },
          { x: 4, y: 2.5 },
        ],
        width: 1,
        paving: 'concrete',
      },
    ]);
    expect(map?.students).toBe(3);
    expect(map?.squirrels).toBe(2);
    expect(parse(quad).map).toMatchObject({ walkways: [], students: 0, squirrels: 0 });
  });

  it('explains a walkway that goes nowhere or off the map, and students with no walkways', () => {
    const { map, list } = parse({
      ...quad,
      walkways: [
        { points: [{ x: 1, y: 1 }] },
        {
          points: [
            { x: 1, y: 1 },
            { x: 9, y: 1 },
          ],
        },
        {
          points: [
            { x: 1.25, y: 1 },
            { x: 2, y: 1 },
          ],
        },
        {
          points: [
            { x: 1, y: 1 },
            { x: 2, y: 1 },
          ],
          width: 5,
        },
        {
          points: [
            { x: 3, y: 1 },
            { x: 4, y: 1 },
          ],
          paving: 'marble',
        },
      ],
    });
    expect(map?.walkways).toEqual([
      {
        points: [
          { x: 1, y: 1 },
          { x: 2, y: 1 },
        ],
        width: 2,
        paving: 'brick',
      },
      {
        points: [
          { x: 3, y: 1 },
          { x: 4, y: 1 },
        ],
        width: 2,
        paving: 'brick',
      },
    ]);
    expect(messages(list)).toEqual([
      'error walkways[0]: A walkway needs at least two points to run between.',
      'error walkways[1].points[1]: Position (9, 1) is outside the map.',
      'error walkways[1]: A walkway needs at least two points to run between.',
      expect.stringMatching(/^error walkways\[2\]\.points\[0\]\.x: /),
      'error walkways[2]: A walkway needs at least two points to run between.',
      expect.stringMatching(/^error walkways\[3\]\.width: /),
      'error walkways[4].paving: "marble" is not one of: brick, concrete.',
    ]);
    const lonely = parse({ ...quad, students: 2 });
    expect(messages(lonely.list)).toEqual([
      'warning students: Students walk along walkways, and this map has none.',
    ]);
    expect(messages(parse({ ...quad, students: MAX_STUDENTS + 1 }).list)).toEqual([
      expect.stringMatching(/^error students: /),
    ]);
  });

  it('joins walkways where they share a point, into a graph with doors at the ends', () => {
    const graph = walkwayGraph([
      {
        points: [
          { x: 0, y: 2 },
          { x: 4, y: 2 },
          { x: 8, y: 2 },
        ],
        width: 2,
        paving: 'brick',
      },
      {
        points: [
          { x: 4, y: 0 },
          { x: 4, y: 2 },
        ],
        width: 2,
        paving: 'brick',
      },
    ]);
    expect(graph.map(({ x, y }) => [x / TILE, y / TILE])).toEqual([
      [0, 2],
      [4, 2],
      [8, 2],
      [4, 0],
    ]);
    expect(graph[1]!.links.sort()).toEqual([0, 2, 3]);
    expect(walkwayDoors(graph)).toEqual([0, 2, 3]);
    // A loop has no doors.
    const ring = walkwayGraph([
      {
        points: [
          { x: 0, y: 0 },
          { x: 2, y: 0 },
          { x: 2, y: 2 },
          { x: 0, y: 0 },
        ],
        width: 2,
        paving: 'brick',
      },
    ]);
    expect(walkwayDoors(ring)).toEqual([]);
  });

  it('measures how far inside a walkway each pixel is', () => {
    expect(distanceToSegment({ x: 5, y: 3 }, { x: 0, y: 0 }, { x: 10, y: 0 })).toBe(3);
    expect(distanceToSegment({ x: 13, y: 4 }, { x: 0, y: 0 }, { x: 10, y: 0 })).toBe(5);
    const field = walkwayField(
      [
        {
          points: [
            { x: 0, y: 1 },
            { x: 2, y: 1 },
          ],
          width: 1,
          paving: 'brick',
        },
      ],
      32,
      32,
      2,
    );
    const at = (x: number, y: number) => field[y * 32 + x]!;
    expect(at(10, 15)).toBeCloseTo(7.5); // on the middle line (8 px either side)
    expect(at(10, 8)).toBeCloseTo(0.5); // at the edge
    expect(at(10, 5)).toBe(-Infinity); // beyond the margin: not worked out at all
  });

  it('lays bricks in running bond, every 8 × 4 pixels, so plazas and walkways join up', () => {
    const mortar = brickAt(3, 3);
    const isMortar = (x: number, y: number) => brickAt(x, y, 7) === mortar;
    expect(brickAt(7, 0)).toBe(mortar);
    expect(brickAt(3, 0)).not.toBe(mortar);
    // The joints repeat every tile, whatever the bricks' colors (tiles and walkways line up).
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        expect(isMortar(x + 16, y)).toBe(isMortar(x, y));
        expect(isMortar(x, y + 16)).toBe(isMortar(x, y));
      }
    }
    expect(isMortar(3, 4)).toBe(true); // the next row is offset by half a brick
    expect(isMortar(7, 4)).toBe(false);
  });
});

describe('students', () => {
  const graph = walkwayGraph([
    {
      points: [
        { x: 0, y: 0 },
        { x: 2, y: 0 },
        { x: 4, y: 0 },
      ],
      width: 2,
      paving: 'brick',
    },
    {
      points: [
        { x: 2, y: 0 },
        { x: 2, y: 2 },
      ],
      width: 2,
      paving: 'brick',
    },
  ]);

  it('walk on at a junction, and turn back only at a dead end', () => {
    const rng = createRng(3);
    const onward = new Set<number | undefined>();
    for (let i = 0; i < 40; i++) onward.add(nextNode(graph, 0, 1, rng));
    expect([...onward].sort()).toEqual([2, 3]);
    expect(nextNode(graph, 1, 2, rng)).toBe(1);
    expect(nextNode([{ x: 0, y: 0, links: [] }], 0, 0, rng)).toBeUndefined();
  });

  it('keep right, and step aside for someone in their way', () => {
    const east = headingBetween({ x: 0, y: 0 }, { x: 10, y: 0 });
    expect(east).toEqual({ x: 1, y: 0 });
    expect(rightOf(east)).toEqual({ x: -0, y: 1 }); // south, on screen
    const lane = { x: 0, y: 0 };
    expect(sidestep(lane, east, 0, [])).toBe(0);
    expect(sidestep(lane, east, 0, [{ x: -20, y: 0 }])).toBe(0); // behind
    expect(sidestep(lane, east, 0, [{ x: 40, y: 0 }])).toBe(0); // far ahead
    // Someone just left of the lane: pass on the right, and the other way round.
    expect(sidestep(lane, east, 0, [{ x: 15, y: -2 }])).toBe(10);
    expect(sidestep(lane, east, 0, [{ x: 15, y: 2 }])).toBe(-10);
    // Never further than STUDENT.sidestep.
    expect(Math.abs(sidestep(lane, east, 0, [{ x: 15, y: -8 }]))).toBeLessThanOrEqual(
      STUDENT.sidestep,
    );
  });

  it('wait for someone right in front, but not for someone beside or behind', () => {
    const east = { x: 1, y: 0 };
    expect(isBlocked({ x: 0, y: 0 }, east, [{ x: 8, y: 2 }])).toBe(true);
    expect(isBlocked({ x: 0, y: 0 }, east, [{ x: 8, y: 10 }])).toBe(false);
    expect(isBlocked({ x: 0, y: 0 }, east, [{ x: -8, y: 0 }])).toBe(false);
    expect(isBlocked({ x: 0, y: 0 }, east, [{ x: STUDENT.tooClose + 1, y: 0 }])).toBe(false);
  });

  it('pause for whole milliseconds in range', () => {
    const rng = createRng(9);
    for (let i = 0; i < 50; i++) {
      const ms = between(STUDENT.pauseMs, rng);
      expect(Number.isInteger(ms)).toBe(true);
      expect(ms).toBeGreaterThanOrEqual(STUDENT.pauseMs.min);
      expect(ms).toBeLessThanOrEqual(STUDENT.pauseMs.max);
    }
  });

  it('each have a look of their own, and a backpack', () => {
    expect(STUDENTS.length).toBe(MAX_STUDENTS);
    expect(new Set(STUDENTS.map((student) => student.id)).size).toBe(STUDENTS.length);
    for (const student of STUDENTS) expect(student.appearance.bag, student.id).toBeDefined();
    const looks = STUDENTS.map((student) => JSON.stringify(student.appearance));
    expect(new Set(looks).size).toBe(STUDENTS.length);
  });

  it('wear the backpack on their back: seen from behind and the side, straps from the front', () => {
    // Short hair, so nothing hides the pack from behind.
    const student = STUDENTS.find((one) => one.appearance.hair.style === 'short')!;
    const { bag, ...rest } = student.appearance;
    const pose = FRAME_POSES[0]!;
    // How many pixels the backpack changes, and how many are the bag's own color.
    const changed = (facing: 'down' | 'up' | 'left') => {
      const worn = composeCharacterFrame(student.appearance, facing, pose);
      const plain = composeCharacterFrame(rest, facing, pose);
      let pixels = 0;
      let colored = 0;
      for (let y = 0; y < worn.height; y++) {
        for (let x = 0; x < worn.width; x++) {
          if (worn.get(x, y) !== plain.get(x, y)) pixels++;
          if (worn.get(x, y) === bag) colored++;
        }
      }
      return { pixels, colored };
    };
    const back = changed('up');
    const front = changed('down');
    const side = changed('left');
    expect(back.colored).toBeGreaterThan(10); // the pack itself
    expect(front.pixels).toBeGreaterThan(0); // its straps
    expect(front.pixels).toBeLessThan(back.pixels);
    expect(side.colored).toBeGreaterThan(0);
  });
});

describe('squirrels', () => {
  const spots = Array.from({ length: 21 }, (_, i) => ({ x: (i - 10) * 10, y: 0 }));

  it('bound a little way, never on the spot', () => {
    const rng = createRng(5);
    for (let i = 0; i < 30; i++) {
      const to = nextBound({ x: 0, y: 0 }, spots, rng)!;
      const distance = Math.hypot(to.x, to.y);
      expect(distance).toBeGreaterThanOrEqual(SQUIRREL.hop.min - 6);
      expect(distance).toBeLessThanOrEqual(SQUIRREL.hop.max + 6);
    }
    expect(nextBound({ x: 0, y: 0 }, [{ x: 500, y: 0 }], rng)).toBeUndefined();
  });

  it('notice the nearest person within range, and dash directly away', () => {
    const at = { x: 0, y: 0 };
    expect(startledBy(at, [{ x: SQUIRREL.wary + 1, y: 0 }])).toBeUndefined();
    expect(
      startledBy(at, [
        { x: 20, y: 0 },
        { x: 10, y: 5 },
        { x: 200, y: 0 },
      ]),
    ).toEqual({
      x: 10,
      y: 5,
    });
    const to = dashAway(at, { x: 20, y: 0 }, spots)!;
    expect(to.x).toBeLessThan(-SQUIRREL.dash.min + 1);
    expect(dashAway(at, { x: 20, y: 0 }, [{ x: 5, y: 0 }])).toBeUndefined();
  });
});

describe('campus art', () => {
  it('paints every campus tile, fully opaque, side by side', () => {
    const sheet = paintCampusTileset(TILE);
    expect(sheet.width).toBe(TILE * TILESETS.campus.tiles.length);
    for (let y = 0; y < sheet.height; y++) {
      for (let x = 0; x < sheet.width; x++) expect(sheet.isOpaque(x, y)).toBe(true);
    }
  });

  it('paints every campus prop, at least as wide as it stands', () => {
    const kinds: PropKind[] = [
      'thompson-library',
      'ohio-stadium',
      'orton-hall',
      'university-hall',
      'campus-hall',
      'building-sign',
      'campus-gate',
      'direction-sign',
      'buckeye',
      'campus-lamp',
      'campus-bench',
      'bike-rack',
      'campus-map',
      'lawn-blanket',
      'lake-fountain',
    ];
    for (const kind of kinds) {
      const spec = PROP_SPECS[kind];
      const lettered = LETTERED_PAINTERS[kind];
      const painter = PROP_PAINTERS[kind];
      expect(lettered ?? painter, kind).toBeDefined();
      const art = lettered ? lettered(spec.lettering!.text) : painter!();
      expect(art.width, kind).toBeGreaterThanOrEqual((spec.width ?? 1) * TILE - 4);
    }
  });

  it('gives every lettered campus prop room for its words', () => {
    const widths: Partial<Record<PropKind, number>> = {
      'thompson-library': LIBRARY_NAME_WIDTH,
      'ohio-stadium': STADIUM_NAME_WIDTH,
      'campus-hall': CAMPUS_HALL_WIDTH,
      'building-sign': BUILDING_SIGN_WIDTH,
      'campus-gate': CAMPUS_GATE_WIDTH,
      'direction-sign': DIRECTION_SIGN_WIDTH,
    };
    for (const [kind, width] of Object.entries(widths)) {
      expect(PROP_SPECS[kind as PropKind].lettering?.width, kind).toBe(width);
    }
    // The names on the map fit.
    expect(textWidth('THOMPSON LIBRARY')).toBeLessThanOrEqual(LIBRARY_NAME_WIDTH);
    expect(textWidth('OHIO STADIUM')).toBeLessThanOrEqual(STADIUM_NAME_WIDTH);
    expect(textWidth('POMERENE HALL')).toBeLessThanOrEqual(CAMPUS_HALL_WIDTH);
    expect(textWidth('UNIVERSITY')).toBeLessThanOrEqual(BUILDING_SIGN_WIDTH);
    expect(textWidth('THE OHIO STATE')).toBeLessThanOrEqual(CAMPUS_GATE_WIDTH);
    expect(textWidth('CALIFORNIA')).toBeLessThanOrEqual(DIRECTION_SIGN_WIDTH);
  });

  it('paints a squirrel in three poses', () => {
    const sheet = paintSquirrelSheet();
    expect(sheet.width).toBe(SQUIRREL_FRAME.width * SQUIRREL_POSES.length);
    expect(sheet.height).toBe(SQUIRREL_FRAME.height);
    const frames = SQUIRREL_POSES.map((_, index) => {
      let pixels = '';
      for (let y = 0; y < sheet.height; y++) {
        for (let x = 0; x < SQUIRREL_FRAME.width; x++) {
          pixels += sheet.get(index * SQUIRREL_FRAME.width + x, y) ?? '.';
        }
      }
      return pixels;
    });
    expect(new Set(frames).size).toBe(SQUIRREL_POSES.length);
    // Standing and sitting up, its feet are on the ground (leaping, they are off it).
    for (const index of [SQUIRREL_POSES.indexOf('stand'), SQUIRREL_POSES.indexOf('sit')]) {
      let feet = false;
      for (let x = 0; x < SQUIRREL_FRAME.width; x++) {
        feet ||= sheet.isOpaque(index * SQUIRREL_FRAME.width + x, SQUIRREL_FRAME.height - 1);
      }
      expect(feet, SQUIRREL_POSES[index]).toBe(true);
    }
  });

  it('paints a plane and a car for the journey', () => {
    expect([paintPlane().width, paintPlane().height]).toEqual([19, 17]);
    expect([paintRoadTripCar().width, paintRoadTripCar().height]).toEqual([22, 13]);
  });
});

describe('the journey to California', () => {
  const content = (journeyOn: unknown) => {
    const list: ContentIssue[] = [];
    const location = parseLocation(
      {
        id: 'ohio-state',
        chapter: 6,
        displayName: 'Ohio State',
        intro: [],
        interactions: [],
        journeyOn,
      },
      new IssueList('content.json', list),
      { folder: 'content/locations/06-ohio-state', characterIds: characters },
      { id: 'ohio-state', chapter: 6 },
    );
    return { location, list };
  };

  it('reads how the way on is travelled: by plane or by car', () => {
    expect(content('plane').location.journeyOn).toBe('plane');
    expect(content('car').location.journeyOn).toBe('car');
    expect(content(undefined).location.journeyOn).toBeUndefined();
    const { location, list } = content('boat');
    expect(location.journeyOn).toBeUndefined();
    expect(messages(list)).toEqual([
      expect.stringMatching(/^error journeyOn: "boat" is not one of: plane, car/),
    ]);
  });

  it('plays the leaving chapter’s journey going on, and the other’s coming back', () => {
    expect(journeyBetween('previous', 'plane', undefined)).toBe('plane');
    expect(journeyBetween('previous', undefined, 'car')).toBeUndefined();
    expect(journeyBetween('next', undefined, 'plane')).toBe('plane');
    expect(journeyBetween('next', 'car', undefined)).toBeUndefined();
    expect(journeyBetween(undefined, 'plane', 'plane')).toBeUndefined();
  });

  it('flies from stop to stop in an arc, higher by plane than by car', () => {
    const from = MAP_STOPS['ohio-state']!;
    const to = MAP_STOPS['ucsd-san-diego']!;
    const flight = journeyPath(from, to, 'plane');
    const drive = journeyPath(from, to, 'car');
    expect(pointOnPath(flight, 0)).toEqual(from);
    expect(pointOnPath(flight, 1)).toEqual(to);
    const middle = pointOnPath(flight, 0.5);
    expect(middle.y).toBeLessThan(Math.min(from.y, to.y)); // up over the map
    expect(pointOnPath(drive, 0.5).y).toBeGreaterThan(middle.y);
    // Heading west, climbing at the start and coming down at the end.
    const start = headingOnPath(flight, 0);
    const end = headingOnPath(flight, 1);
    expect(Math.cos(start)).toBeLessThan(0);
    expect(Math.sin(start)).toBeLessThan(0);
    expect(Math.sin(end)).toBeGreaterThan(0);
    expect(JOURNEY_MS.plane).toBeGreaterThan(2000);
  });

  it('leaves a trail of evenly spaced dots, in order', () => {
    const path = journeyPath({ x: 0, y: 0 }, { x: 100, y: 0 }, 'car');
    const dots = trailDots(path, 5);
    expect(dots.length).toBeGreaterThan(18);
    for (let i = 1; i < dots.length; i++) {
      const a = dots[i - 1]!;
      const b = dots[i]!;
      expect(b.t).toBeGreaterThan(a.t);
      expect(Math.hypot(b.x - a.x, b.y - a.y)).toBeGreaterThan(3);
      expect(Math.hypot(b.x - a.x, b.y - a.y)).toBeLessThan(7);
    }
  });

  it('eases in and out', () => {
    expect(easeInOut(0)).toBe(0);
    expect(easeInOut(1)).toBe(1);
    expect(easeInOut(0.5)).toBeCloseTo(0.5);
    expect(easeInOut(0.1)).toBeLessThan(0.1);
    expect(easeInOut(0.9)).toBeGreaterThan(0.9);
    expect(easeInOut(-1)).toBe(0);
    expect(easeInOut(2)).toBe(1);
  });
});

describe('the Ohio State map', () => {
  const load = async () => {
    const list: ContentIssue[] = [];
    const map = parseMap(
      await readPublicJson(mapFile('ohio-state')),
      new IssueList('ohio-state', list),
      'ohio-state',
      characters,
    );
    return { map: map!, list };
  };

  it('has walkways for its students, every one joined to the rest', async () => {
    const { map, list } = await load();
    expect(list).toEqual([]);
    expect(map.students).toBeGreaterThan(0);
    expect(map.students).toBeLessThanOrEqual(MAX_STUDENTS);
    const graph = walkwayGraph(map.walkways);
    const seen = new Set([0]);
    const queue = [0];
    while (queue.length > 0) {
      for (const link of graph[queue.shift()!]!.links) {
        if (!seen.has(link)) {
          seen.add(link);
          queue.push(link);
        }
      }
    }
    expect(seen.size).toBe(graph.length);
  });

  it('ends every walkway at a building, the gateway or the edge of the trees', async () => {
    const { map } = await load();
    const graph = walkwayGraph(map.walkways);
    const doors = walkwayDoors(graph).map((index) => graph[index]!);
    expect(doors.length).toBeGreaterThanOrEqual(6);
    const buildings = map.props.filter((prop) =>
      [
        'thompson-library',
        'ohio-stadium',
        'orton-hall',
        'university-hall',
        'campus-hall',
        'campus-gate',
      ].includes(prop.kind),
    );
    for (const door of doors) {
      const x = door.x / TILE;
      const y = door.y / TILE;
      const atBuilding = buildings.some((prop) => {
        const width = PROP_SPECS[prop.kind].width ?? 1;
        return x >= prop.x && x <= prop.x + width && y >= prop.y && y <= prop.y + 2;
      });
      const woods = tileIndex('campus', 'woods');
      const nearTrees =
        x <= 3 ||
        y <= 0 ||
        [-1, 0, 1].some((dx) => map.tiles[Math.floor(y)]?.[Math.floor(x) + dx] === woods);
      expect(atBuilding || nearTrees, `door at ${x}, ${y}`).toBe(true);
    }
  });

  it('keeps its squirrels on the grass, off the walkways', async () => {
    const { map } = await load();
    const spots = squirrelSpots(map);
    expect(spots.length).toBeGreaterThan(100);
    const grassy = new Set(
      ['grass', 'grass-2', 'lawn', 'lawn-alt', 'mulch'].map((name) => tileIndex('campus', name)),
    );
    for (const spot of spots) {
      expect(grassy.has(map.tiles[Math.floor(spot.y / TILE)]![Math.floor(spot.x / TILE)]!)).toBe(
        true,
      );
    }
    const field = walkwayField(map.walkways, map.width * TILE, map.height * TILE, 2);
    for (const spot of spots) {
      expect(field[Math.floor(spot.y) * map.width * TILE + Math.floor(spot.x)]!).toBeLessThan(0);
    }
  });

  it('names its places, with the library at the top and High Street at the bottom', async () => {
    const { map } = await load();
    const library = map.props.find((prop) => prop.kind === 'thompson-library')!;
    const stadium = map.props.find((prop) => prop.kind === 'ohio-stadium')!;
    const lake = map.areas.find((area) => area.interaction === 'mirror-lake')!;
    expect(regionAt(map, library.x + 9, library.y)?.name).toBe('Thompson Library');
    expect(regionAt(map, stadium.x + 8, stadium.y)?.name).toBe('Ohio Stadium');
    expect(regionAt(map, lake.x, lake.y)?.name).toBe('Mirror Lake');
    expect(regionAt(map, map.player.x, map.player.y)?.name).toBe('High Street');
    expect(regionAt(map, 38, 33)?.name).toBe('The Oval');
    expect(map.light).toBe('afternoon');
  });

  it('leads west to California past the stadium, with a sign saying so', async () => {
    const { map } = await load();
    const west = map.exits.find((exit) => exit.to === 'next')!;
    expect(west.y).toBe(0);
    const sign = map.props.find((prop) => prop.kind === 'direction-sign')!;
    expect(sign.text).toEqual(['WEST TO', 'CALIFORNIA']);
    expect(Math.abs(sign.x - west.x)).toBeLessThan(6);
    const content = (await readPublicJson('content/locations/06-ohio-state/content.json')) as {
      journeyOn?: string;
    };
    expect(content.journeyOn).toBe('plane');
  });
});
