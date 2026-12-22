import { describe, expect, it } from 'vitest';
import {
  CAFE_SIGN_WIDTH,
  CAMPUS_BUILDING_WIDTH,
  CAMPUS_SIGN_WIDTH,
  COAST_SIGN_WIDTH,
  SHELTER_SIGN_WIDTH,
  STUDENT_CENTER_WIDTH,
} from '../src/game/art/californiaProps';
import { paintCaliforniaTileset } from '../src/game/art/californiaTileset';
import { textWidth } from '../src/game/art/pixelFont';
import { LETTERED_PAINTERS, PROP_PAINTERS } from '../src/game/art/proceduralTextures';
import {
  BRICK_PAVING,
  CONCRETE_PAVING,
  OCEAN_COLORS,
  SURF_LAYERS,
  concreteAt,
  emptyImage,
  paintMapTerrain,
  paintOcean,
  paintSurf,
  paintWalkways,
  type RgbaImage,
} from '../src/game/art/terrain';
import { ANIMAL_FRAMES } from '../src/game/art/zooAnimals';
import { IssueList, type ContentIssue } from '../src/game/content/issues';
import { mapFile } from '../src/game/content/locations';
import { ANIMAL_SPECS, animalSpots } from '../src/game/maps/animals';
import { isSolidTile, isWallTile } from '../src/game/maps/collision';
import type { MapDefinition } from '../src/game/maps/mapTypes';
import { parseMap } from '../src/game/maps/parseMap';
import { PROP_SPECS, type PropKind } from '../src/game/maps/props';
import { regionAt } from '../src/game/maps/regions';
import {
  TILESETS,
  groundTileIndices,
  solidTileIndices,
  terrainTileIndices,
  tileIndex,
} from '../src/game/maps/tilesets';
import { walkwayDoors, walkwayGraph } from '../src/game/maps/walkways';
import { WAVE_MS, WAVE_PERIOD_MS, waveAt } from '../src/game/scenes/location/Surf';
import { readPublicJson } from './support/publicContent';

const characters = ['her', 'him'];
const TILE = 16;

function parse(json: unknown): { map: MapDefinition | undefined; list: ContentIssue[] } {
  const list: ContentIssue[] = [];
  return { map: parseMap(json, new IssueList('maps/test.json', list), 'test', characters), list };
}

const hexAt = (image: RgbaImage, x: number, y: number): string => {
  const offset = (y * image.width + x) * 4;
  return [0, 1, 2]
    .map((i) => image.data[offset + i]!.toString(16).padStart(2, '0'))
    .join('')
    .replace(/^/, '#');
};
const alphaAt = (image: RgbaImage, x: number, y: number): number =>
  image.data[(y * image.width + x) * 4 + 3]!;

/** A little coast: sea on the left, a beach, rocks, then grass and a concrete plaza. */
const coast = {
  id: 'test',
  tileset: 'california',
  legend: { '~': 'ocean', s: 'sand', R: 'rocks', '.': 'grass', c: 'concrete' },
  ground: [
    '~~~~ssss..cc', //
    '~~~~ssss..cc',
    '~~~~RRss..cc',
    '~~~~RRss....',
    '~~~~ssss....',
    '~~~~ssss....',
  ],
  player: { x: 8, y: 5, facing: 'up' },
};

describe('the California tileset', () => {
  it('paints every tile, fully opaque, side by side', () => {
    const sheet = paintCaliforniaTileset(TILE);
    expect(sheet.width).toBe(TILE * TILESETS.california.tiles.length);
    for (let y = 0; y < sheet.height; y++) {
      for (let x = 0; x < sheet.width; x++) expect(sheet.isOpaque(x, y)).toBe(true);
    }
  });

  it('paves concrete tiles exactly like concrete walkways, so they join up', () => {
    const sheet = paintCaliforniaTileset(TILE);
    const left = tileIndex('california', 'concrete') * TILE;
    for (let y = 0; y < TILE; y++) {
      for (let x = 0; x < TILE; x++) {
        expect(sheet.get(left + x, y), `${x},${y}`).toBe(concreteAt(x, y));
      }
    }
    // Slabs a tile square: joints along the right and bottom, light along the top and left.
    expect(concreteAt(15, 4)).toBe(CONCRETE_PAVING.joint);
    expect(concreteAt(4, 15)).toBe(CONCRETE_PAVING.joint);
    expect(concreteAt(0, 4)).toBe(CONCRETE_PAVING.light);
    expect(concreteAt(4 + 32, 15 - 48)).toBe(concreteAt(4, 15));
  });

  it('keeps the sea, rocks, trees and the track solid, and lets props stand on rocks and track', () => {
    const solid = solidTileIndices('california');
    const grounds = groundTileIndices('california');
    for (const name of ['ocean', 'rocks', 'woods', 'track']) {
      expect(solid.has(tileIndex('california', name)), name).toBe(true);
    }
    expect([...grounds].sort()).toEqual(
      [tileIndex('california', 'rocks'), tileIndex('california', 'track')].sort(),
    );
    const terrains = terrainTileIndices('california');
    // A pier over the sea is sea beneath (walkable, its deck painted over it).
    expect(terrains.get('ocean')).toEqual(
      new Set([tileIndex('california', 'ocean'), tileIndex('california', 'pier')]),
    );
    expect(terrains.get('pier')).toEqual(
      new Set([tileIndex('california', 'pier'), tileIndex('california', 'pier-sand')]),
    );
    for (const name of ['pier', 'pier-sand']) {
      expect(solid.has(tileIndex('california', name)), name).toBe(false);
    }
    expect(terrains.get('rocks')).toEqual(new Set([tileIndex('california', 'rocks')]));
    // The sea is not a pond: wading animals and ducks keep to 'water'.
    expect(terrains.has('water')).toBe(false);
    const { map, list } = parse(coast);
    expect(list).toEqual([]);
    expect(isWallTile(map!, 0, 0)).toBe(true); // the sea
    expect(isSolidTile(map!, 4, 2)).toBe(true); // rocks: solid, but props may stand there
    expect(isWallTile(map!, 4, 2)).toBe(false);
    expect(isWallTile(map!, 5, 0)).toBe(false); // sand
  });
});

describe('California props', () => {
  const kinds: PropKind[] = [
    'geisel-library',
    'student-center',
    'campus-building',
    'trolley',
    'trolley-shelter',
    'cafe-coral',
    'cafe-teal',
    'cafe-yellow',
    'patio-table',
    'club-table',
    'eucalyptus',
    'fan-palm',
    'date-palm',
    'jacaranda',
    'lifeguard-tower',
    'coast-railing',
    'campus-sign',
    'coast-sign',
    'surfboards',
  ];

  it('paints every one, at least as wide as it stands', () => {
    for (const kind of kinds) {
      const spec = PROP_SPECS[kind];
      const lettered = LETTERED_PAINTERS[kind];
      const painter = PROP_PAINTERS[kind];
      expect(lettered ?? painter, kind).toBeDefined();
      const art = lettered ? lettered(spec.lettering!.text) : painter!();
      expect(art.width, kind).toBeGreaterThanOrEqual((spec.width ?? 1) * TILE - 4);
    }
  });

  it('gives every lettered one room for its words', () => {
    const widths: Partial<Record<PropKind, number>> = {
      'student-center': STUDENT_CENTER_WIDTH,
      'campus-building': CAMPUS_BUILDING_WIDTH,
      'trolley-shelter': SHELTER_SIGN_WIDTH,
      'cafe-coral': CAFE_SIGN_WIDTH,
      'cafe-teal': CAFE_SIGN_WIDTH,
      'cafe-yellow': CAFE_SIGN_WIDTH,
      'campus-sign': CAMPUS_SIGN_WIDTH,
      'coast-sign': COAST_SIGN_WIDTH,
    };
    for (const [kind, width] of Object.entries(widths)) {
      expect(PROP_SPECS[kind as PropKind].lettering?.width, kind).toBe(width);
    }
    // The names on the map fit.
    expect(textWidth('PRICE CENTER')).toBeLessThanOrEqual(STUDENT_CENTER_WIDTH);
    expect(textWidth('LECTURE HALL')).toBeLessThanOrEqual(CAMPUS_BUILDING_WIDTH);
    expect(textWidth('CENTER HALL')).toBeLessThanOrEqual(CAMPUS_BUILDING_WIDTH);
    expect(textWidth('TROLLEY')).toBeLessThanOrEqual(SHELTER_SIGN_WIDTH);
    for (const word of ['TACOS', 'COFFEE', 'GELATO']) {
      expect(textWidth(word)).toBeLessThanOrEqual(CAFE_SIGN_WIDTH);
    }
    for (const word of ['GEISEL', 'LIBRARY', 'UC SAN', 'DIEGO', 'WALK']) {
      expect(textWidth(word)).toBeLessThanOrEqual(CAMPUS_SIGN_WIDTH);
    }
    for (const word of ['NORTH TO', 'ANAHEIM', 'LA JOLLA', 'COVE']) {
      expect(textWidth(word)).toBeLessThanOrEqual(COAST_SIGN_WIDTH);
    }
  });

  it('paints the three cafes alike but for their awnings', () => {
    const [coral, teal] = (['cafe-coral', 'cafe-teal'] as const).map((kind) =>
      LETTERED_PAINTERS[kind]!(['CAFE']),
    );
    let differ = 0;
    for (let y = 0; y < coral!.height; y++) {
      for (let x = 0; x < coral!.width; x++) if (coral!.get(x, y) !== teal!.get(x, y)) differ++;
    }
    expect(differ).toBeGreaterThan(50);
    expect(differ).toBeLessThan((coral!.width * coral!.height) / 4);
  });

  it('knows sea lions: slow, waddling, and keeping out of ponds', () => {
    const spec = ANIMAL_SPECS['sea-lion'];
    expect(spec).toMatchObject({ name: 'Sea lion', plural: 'Sea lions', gait: 'waddle' });
    expect(spec.water).toBe('avoid');
    expect(ANIMAL_FRAMES['sea-lion'].width).toBeGreaterThan(ANIMAL_FRAMES['sea-lion'].height);
  });
});

describe('the sea and its surf', () => {
  it('reads how a walkway is paved: brick by default, or concrete', () => {
    const { map, list } = parse({
      ...coast,
      walkways: [
        {
          points: [
            { x: 8, y: 2 },
            { x: 8, y: 5 },
          ],
        },
        {
          points: [
            { x: 8, y: 2 },
            { x: 11, y: 2 },
          ],
          paving: 'concrete',
        },
      ],
    });
    expect(list).toEqual([]);
    expect(map!.walkways.map((walkway) => walkway.paving)).toEqual(['brick', 'concrete']);
  });

  it('paves a concrete walkway with concrete, but leaves a concrete plaza showing', () => {
    const { map } = parse({
      ...coast,
      walkways: [
        {
          points: [
            { x: 8.5, y: 0 },
            { x: 8.5, y: 6 },
            { x: 12, y: 6 },
          ],
          width: 2,
          paving: 'concrete',
        },
      ],
    });
    const image = emptyImage(map!.width * TILE, map!.height * TILE);
    paintWalkways(image, map!, 0);
    // In the middle of the walkway: concrete.
    const x = 8 * TILE + 4;
    const y = 3 * TILE + 6;
    expect(hexAt(image, x, y)).toBe(concreteAt(x, y));
    expect(alphaAt(image, x, y)).toBe(255);
    // Never brick.
    const bricks = new Set(Object.values(BRICK_PAVING));
    expect(bricks.has(hexAt(image, x, y) as never)).toBe(false);
    // Over the concrete plaza (top right) nothing is painted: the tiles show.
    const { map: plaza } = parse({
      ...coast,
      walkways: [
        {
          points: [
            { x: 10, y: 1 },
            { x: 12, y: 1 },
          ],
          width: 2,
          paving: 'concrete',
        },
      ],
    });
    const over = emptyImage(plaza!.width * TILE, plaza!.height * TILE);
    paintWalkways(over, plaza!, 0);
    expect(alphaAt(over, 11 * TILE + 8, 1 * TILE + 4)).toBe(0);
  });

  it('paints the sea deep out from shore, with surf and wet sand at its edge', () => {
    const { map } = parse(coast);
    const image = paintMapTerrain(map!)!;
    expect(image).not.toBeNull();
    const row = 5 * TILE + 8;
    // Far out: one of the deep blues, opaque.
    const out = hexAt(image, 2, row);
    expect(
      [
        OCEAN_COLORS.deep,
        OCEAN_COLORS.deeper,
        OCEAN_COLORS.mid,
        OCEAN_COLORS.swell,
        OCEAN_COLORS.glint,
      ].map((c) => `#${c.map((v) => v.toString(16).padStart(2, '0')).join('')}`),
    ).toContain(out);
    expect(alphaAt(image, 2, row)).toBe(255);
    // Up on the beach, well clear of the sea: nothing painted, the sand tiles show.
    expect(alphaAt(image, 7 * TILE + 8, row)).toBe(0);
    // Across the edge, foam somewhere between the sea and the dry sand.
    const foam = OCEAN_COLORS.foam;
    let found = false;
    for (let x = 3 * TILE; x < 6 * TILE && !found; x++) {
      const offset = (row * image.width + x) * 4;
      found = [0, 1, 2].every((i) => image.data[offset + i] === foam[i]);
    }
    expect(found).toBe(true);
    // Rocks are painted over, as boulders.
    expect(alphaAt(image, 4 * TILE + 8, 2 * TILE + 8)).toBe(255);
  });

  it('paints a bare sea where the map is all ocean, and nothing without one', () => {
    const grid = { width: 2, height: 2, has: () => true };
    const image = emptyImage(32, 32);
    paintOcean(image, grid, TILE, 0);
    for (let y = 0; y < 32; y++)
      for (let x = 0; x < 32; x++) expect(alphaAt(image, x, y)).toBe(255);
    const { map } = parse({ ...coast, legend: { ...coast.legend, '~': 'sand' } });
    expect(paintSurf(map!)).toBeNull();
  });

  it('cuts the waves into sets along the shore, on the wet sand only', () => {
    const { map } = parse(coast);
    const surf = paintSurf(map!)!;
    expect(surf.layers).toHaveLength(SURF_LAYERS);
    // The waves keep to a strip along the shoreline (x = 4 tiles).
    expect(surf.x).toBeGreaterThan(2 * TILE);
    expect(surf.x + surf.layers[0]!.width).toBeLessThan(6 * TILE);
    expect(surf.layers[0]!.height).toBeGreaterThan(4 * TILE);
    // Each pixel belongs to one set at most; every set has some shore.
    const { width, height } = surf.layers[0]!;
    const counts = surf.layers.map(() => 0);
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const owners = surf.layers.filter((layer) => alphaAt(layer, x, y) > 0).length;
        expect(owners).toBeLessThanOrEqual(1);
        surf.layers.forEach((layer, i) => {
          if (alphaAt(layer, x, y) > 0) counts[i]!++;
        });
      }
    }
    // (The test coast is short, so a set may have little of it, but the real map's long.)
    expect(counts.reduce((a, b) => a + b, 0)).toBeGreaterThan(100);
  });

  it('washes each set up and back, then a calm moment, the sets taking turns', () => {
    expect(WAVE_MS).toBeLessThan(WAVE_PERIOD_MS);
    expect(waveAt(0, 0)).toBe(0);
    expect(waveAt(WAVE_MS / 2, 0)).toBeCloseTo(1);
    expect(waveAt(WAVE_MS / 4, 0)).toBeCloseTo(Math.SQRT1_2);
    expect(waveAt(WAVE_MS + 100, 0)).toBe(0);
    expect(waveAt(WAVE_PERIOD_MS + WAVE_MS / 2, 0)).toBeCloseTo(1);
    expect(waveAt(-WAVE_PERIOD_MS + WAVE_MS / 2, 0)).toBeCloseTo(1);
    for (let t = 0; t < WAVE_PERIOD_MS * 2; t += 50) {
      const levels = [0, 1, 2].map((set) => waveAt(t, set));
      for (const level of levels) {
        expect(level).toBeGreaterThanOrEqual(0);
        expect(level).toBeLessThanOrEqual(1);
      }
    }
    // Not all at once.
    expect(waveAt(WAVE_MS / 2, 1)).not.toBeCloseTo(waveAt(WAVE_MS / 2, 0));
  });

  it('reads the sunny and sunset lights, for the map or a region', () => {
    const { map, list } = parse({
      ...coast,
      light: 'sunny',
      regions: [
        { name: 'Beach', x: 0, y: 0, width: 8, height: 6, light: 'sunset' },
        { name: 'Park', x: 8, y: 0, width: 4, height: 6 },
      ],
    });
    expect(list).toEqual([]);
    expect(map!.light).toBe('sunny');
    expect(map!.regions[0]!.light).toBe('sunset');
  });
});

describe('the UC San Diego & San Diego map', () => {
  const load = async () => {
    const list: ContentIssue[] = [];
    const map = parseMap(
      await readPublicJson(mapFile('ucsd-san-diego')),
      new IssueList('ucsd-san-diego', list),
      'ucsd-san-diego',
      characters,
    );
    return { map: map!, list };
  };
  const find = (map: MapDefinition, kind: PropKind) =>
    map.props.filter((prop) => prop.kind === kind);

  it('has concrete walkways for its students, every one joined to the rest', async () => {
    const { map, list } = await load();
    expect(list).toEqual([]);
    expect(map.students).toBeGreaterThan(0);
    expect(map.walkways.every((walkway) => walkway.paving === 'concrete')).toBe(true);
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

  it('ends every walkway at a building, the trolley, the grove trail or the trees', async () => {
    const { map } = await load();
    const graph = walkwayGraph(map.walkways);
    const doors = walkwayDoors(graph).map((index) => graph[index]!);
    expect(doors.length).toBeGreaterThanOrEqual(5);
    const buildings = map.props.filter((prop) =>
      ['geisel-library', 'student-center', 'campus-building', 'trolley'].includes(prop.kind),
    );
    const woods = tileIndex('california', 'woods');
    const trail = tileIndex('california', 'path');
    for (const door of doors) {
      const x = door.x / TILE;
      const y = door.y / TILE;
      const atBuilding = buildings.some((prop) => {
        const width = PROP_SPECS[prop.kind].width ?? 1;
        // (The trolley's doors are a step up from the platform.)
        return x >= prop.x && x <= prop.x + width && y >= prop.y - 2 && y <= prop.y + 2;
      });
      const nearTrees = [-2, -1, 0, 1, 2].some((dx) =>
        [woods, trail].includes(map.tiles[Math.floor(y)]?.[Math.floor(x) + dx] ?? -1),
      );
      expect(atBuilding || nearTrees, `door at ${x}, ${y}`).toBe(true);
    }
  });

  it('puts Geisel Library at the head of Library Walk, and Price Center at its foot', async () => {
    const { map } = await load();
    const [geisel] = find(map, 'geisel-library');
    const [price] = find(map, 'student-center');
    const walk = map.walkways[0]!;
    const xs = new Set(walk.points.map((point) => point.x));
    expect(xs.size).toBe(1);
    const x = walk.points[0]!.x;
    expect(x).toBeGreaterThan(geisel!.x);
    expect(x).toBeLessThan(geisel!.x + PROP_SPECS['geisel-library'].width!);
    expect(price!.y).toBeGreaterThan(geisel!.y + 20); // Price Center lies south of Geisel
    expect(price!.text).toEqual(['PRICE CENTER']);
    expect(regionAt(map, x, geisel!.y)?.name).toBe('Geisel Library');
    expect(regionAt(map, x, 30)?.name).toBe('Library Walk');
    expect(regionAt(map, price!.x + 4, price!.y + 2)?.name).toBe('Price Center');
  });

  it('is bright on campus and sunset on the coast, which is west, past the grove', async () => {
    const { map } = await load();
    expect(map.light).toBe('sunny');
    expect(regionAt(map, map.player.x, map.player.y)?.name).toBe('Trolley Stop');
    const ocean = tileIndex('california', 'ocean');
    for (const row of map.tiles) expect(row[0]).toBe(ocean);
    for (const name of ['La Jolla Shores', 'La Jolla Cove', 'La Jolla Village']) {
      const region = map.regions.find((r) => r.name === name)!;
      expect(region.light, name).toBe('sunset');
      expect(region.x + region.width).toBeLessThanOrEqual(31);
    }
    for (const region of map.regions) {
      if (region.x >= 31) expect(region.light, region.name).toBeUndefined();
    }
  });

  it('joins the campus and the coast by the trail through the eucalyptus grove', async () => {
    const { map } = await load();
    const path = tileIndex('california', 'path');
    const woods = tileIndex('california', 'woods');
    const trail = map.tiles.findIndex((row) => row.includes(path));
    expect(trail).toBeGreaterThan(0);
    // Woods above and below the trail, open ground at both its ends.
    const columns = map.tiles[trail]!.flatMap((tile, x) => (tile === path ? [x] : []));
    const middle = columns[Math.floor(columns.length / 2)]!;
    expect(map.tiles[trail - 2]![middle]).toBe(woods);
    expect(map.tiles[trail + 3]![middle]).toBe(woods);
    expect(regionAt(map, middle, trail)?.name).toBe('Eucalyptus Grove');
    expect(isWallTile(map, columns[0]! - 1, trail)).toBe(false);
    expect(isWallTile(map, columns.at(-1)! + 1, trail)).toBe(false);
    // Eucalyptus everywhere: most of the trees.
    const trees = map.props.filter((prop) =>
      ['eucalyptus', 'fan-palm', 'date-palm', 'jacaranda'].includes(prop.kind),
    );
    expect(find(map, 'eucalyptus').length).toBeGreaterThan(trees.length / 3);
  });

  it('keeps the sea lions on the rocks of the cove, with somewhere to watch them from', async () => {
    const { map } = await load();
    const group = map.animals.find((g) => g.kind === 'sea-lion')!;
    expect(group.count).toBeGreaterThanOrEqual(3);
    const rocks = tileIndex('california', 'rocks');
    const spots = animalSpots(map, group);
    expect(spots.length).toBeGreaterThan(group.count * 4);
    for (const spot of spots) {
      expect(map.tiles[Math.floor(spot.y / TILE)]![Math.floor(spot.x / TILE)]).toBe(rocks);
    }
    const watch = map.areas.find((area) => area.interaction === 'sea-lions')!;
    expect(Math.abs(watch.x - (group.x + group.width))).toBeLessThanOrEqual(2);
    expect(regionAt(map, watch.x, watch.y)?.name).toBe('La Jolla Cove');
  });

  it('arrives at the trolley stop, and leads north up the coast with a sign saying so', async () => {
    const { map } = await load();
    const back = map.exits.find((exit) => exit.to === 'previous')!;
    expect(regionAt(map, back.x, back.y)?.name).toBe('Trolley Stop');
    expect(find(map, 'trolley')).toHaveLength(1);
    const north = map.exits.find((exit) => exit.to === 'next')!;
    expect(north.y).toBe(0);
    expect(north.x).toBeLessThan(31); // up Coast Boulevard
    const sign = find(map, 'coast-sign').find((prop) => prop.interaction === 'north-sign')!;
    expect(sign.text).toEqual(['NORTH TO', 'ANAHEIM']);
    expect(Math.abs(sign.x - north.x)).toBeLessThan(8);
    expect(sign.y).toBeLessThan(8);
  });

  it('paints a sunlit eucalyptus grove, its own color', async () => {
    const { map } = await load();
    const image = paintMapTerrain(map)!;
    const woods = tileIndex('california', 'woods');
    const y = map.tiles.findIndex((row) => row.filter((tile) => tile === woods).length > 30);
    const x = map.tiles[y]!.indexOf(woods) + 15;
    const hex = hexAt(image, x * TILE + 8, y * TILE + 8);
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)) as [
      number,
      number,
      number,
    ];
    // Blue-grey green, not the deep green of an Ohio wood.
    expect(g).toBeGreaterThan(r);
    expect(b).toBeGreaterThan(r * 0.8);
  });
});
