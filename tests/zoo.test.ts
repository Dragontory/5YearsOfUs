import { describe, expect, it } from 'vitest';
import { LETTERED_PAINTERS, PROP_PAINTERS } from '../src/game/art/proceduralTextures';
import { textWidth } from '../src/game/art/pixelFont';
import {
  ANIMAL_FRAMES,
  ANIMAL_POSES,
  paintAnimal,
  paintAnimalIcon,
  paintAnimalSheet,
} from '../src/game/art/zooAnimals';
import {
  FESTIVAL_SIGN_WIDTH,
  FOOD_STALL_WIDTH,
  GIFT_SHOP_WIDTH,
  LANTERN_GATE_WIDTH,
  ZOO_ARCH_WIDTH,
  ZOO_SIGN_WIDTH,
  paintLanternGarland,
} from '../src/game/art/zooProps';
import { paintZooTileset } from '../src/game/art/zooTileset';
import { IssueList, type ContentIssue } from '../src/game/content/issues';
import { checkMapReferences } from '../src/game/content/loadContent';
import { CHAPTERS, mapFile } from '../src/game/content/locations';
import { parseLocation } from '../src/game/content/parseLocation';
import { spottingCard } from '../src/game/content/spotting';
import type { InteractionContent, LocationContent } from '../src/game/content/types';
import {
  ANIMAL_KINDS,
  ANIMAL_SPECS,
  MAX_GROUP,
  animalSpots,
  nextPause,
  nextWander,
  spreadOut,
  stride,
} from '../src/game/maps/animals';
import { isWallTile } from '../src/game/maps/collision';
import { DECAL_SPECS } from '../src/game/maps/decals';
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
import { spotAnimal, spottedIn, spottedKey } from '../src/game/progress/rules';
import { emptySave } from '../src/game/save/saveData';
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

/** A little zoo: a path along the bottom, a meadow exhibit with a pond and a rock. */
const zoo = {
  id: 'test',
  tileset: 'zoo',
  legend: { '.': 'grass', '=': 'path', m: 'meadow', '~': 'water', W: 'woods' },
  ground: [
    'WWWWWWWW', //
    'Wmmmm~~W',
    'Wmmmm~~W',
    'Wmmmmm.W',
    '========',
  ],
  props: [{ kind: 'boulder', x: 2, y: 2 }],
  player: { x: 1, y: 4, facing: 'up' },
};

describe('animals on the map', () => {
  it('reads groups of animals in their exhibits', () => {
    const { map, list } = parse({
      ...zoo,
      animals: [
        { kind: 'giraffe', count: 2, x: 1, y: 1, width: 6, height: 3 },
        { kind: 'flamingo', x: 5, y: 1, width: 2, height: 2 },
      ],
    });
    expect(list).toEqual([]);
    expect(map?.animals).toEqual([
      { kind: 'giraffe', count: 2, x: 1, y: 1, width: 6, height: 3 },
      { kind: 'flamingo', count: 1, x: 5, y: 1, width: 2, height: 2 },
    ]);
    expect(parse(zoo).map?.animals).toEqual([]);
  });

  it('explains an unknown animal, too many, or an exhibit off the map', () => {
    const { map, list } = parse({
      ...zoo,
      animals: [
        { kind: 'girafe', x: 1, y: 1, width: 2, height: 2 },
        { kind: 'zebra', count: MAX_GROUP + 1, x: 1, y: 1, width: 2, height: 2 },
        { kind: 'tiger', x: 6, y: 1, width: 4, height: 2 },
        { kind: 'lemur', x: 1, y: 1, width: 2, height: 2 },
      ],
    });
    expect(map?.animals.map((group) => group.kind)).toEqual(['zebra', 'lemur']);
    expect(messages(list)).toEqual([
      expect.stringMatching(
        /^error animals\[0\]\.kind: "girafe" is not one of: .*Did you mean "giraffe"\?$/,
      ),
      expect.stringMatching(/^error animals\[1\]\.count: /),
      "error animals[2]: The tigers' exhibit reaches outside the map.",
    ]);
  });

  it('knows every kind, with names for people', () => {
    expect(ANIMAL_KINDS).toContain('red-panda');
    expect(ANIMAL_KINDS).toContain('penguin');
    for (const kind of ANIMAL_KINDS) {
      expect(ANIMAL_SPECS[kind].plural.length, kind).toBeGreaterThan(0);
      expect(ANIMAL_SPECS[kind].pauseMs.max, kind).toBeGreaterThan(ANIMAL_SPECS[kind].pauseMs.min);
    }
  });
});

describe('where animals wander', () => {
  const { map } = parse(zoo);
  const group = (kind: 'giraffe' | 'flamingo') =>
    ({ kind, count: 3, x: 1, y: 1, width: 6, height: 3 }) as const;
  const tileOf = (spot: { x: number; y: number }) =>
    `${Math.floor(spot.x / TILE)},${Math.floor(spot.y / TILE)}`;

  it('stands on its exhibit, never on a solid prop, and on water only if it wades', () => {
    const dry = animalSpots(map!, group('giraffe')).map(tileOf);
    expect(dry).not.toContain('2,2'); // the boulder
    expect(dry).not.toContain('5,1'); // the pond
    expect(dry).toContain('1,1');
    expect(dry).toContain('6,3'); // grass inside the rectangle still counts
    expect(dry).toHaveLength(6 * 3 - 1 - 4);
    const wet = animalSpots(map!, group('flamingo')).map(tileOf);
    expect(wet).toContain('5,1');
    expect(wet).toHaveLength(6 * 3 - 1);
  });

  it('walks a little way, never on the spot, and nowhere when nothing is in reach', () => {
    const spots = animalSpots(map!, group('giraffe'));
    const rng = createRng(3);
    const from = spots[0]!;
    for (let i = 0; i < 50; i++) {
      const to = nextWander(from, spots, 40, rng)!;
      const distance = Math.hypot(to.x - from.x, to.y - from.y);
      expect(distance).toBeGreaterThan(3);
      expect(distance).toBeLessThanOrEqual(40 + 7);
    }
    expect(nextWander(from, [from], 40, rng)).toBeUndefined();
  });

  it('starts a herd spread out over its exhibit', () => {
    const spots = animalSpots(map!, group('giraffe'));
    const herd = spreadOut(spots, 3, createRng(1));
    expect(herd).toHaveLength(3);
    for (let i = 0; i < herd.length; i++) {
      for (let j = i + 1; j < herd.length; j++) {
        expect(Math.hypot(herd[i]!.x - herd[j]!.x, herd[i]!.y - herd[j]!.y)).toBeGreaterThan(TILE);
      }
    }
    expect(spreadOut([], 3, createRng(1))).toEqual([]);
  });

  it('pauses as long as its kind does, and sometimes does its thing', () => {
    const rng = createRng(7);
    const pauses = Array.from({ length: 200 }, () => nextPause('zebra', rng));
    const { min, max } = ANIMAL_SPECS.zebra.pauseMs;
    expect(pauses.every((pause) => pause.ms >= min && pause.ms <= max)).toBe(true);
    expect(pauses.some((pause) => pause.acting)).toBe(true);
    expect(pauses.some((pause) => !pause.acting)).toBe(true);
  });

  it('hops in arcs (kangaroos), bobs (the lion dance) and steps (everyone else)', () => {
    expect(stride('hop', 0).lift).toBe(0);
    expect(stride('hop', 520 * 0.35).lift).toBeCloseTo(7, 0);
    expect(stride('hop', 520 * 0.85).lift).toBe(0);
    expect(stride('dance', 150).lift).toBeGreaterThan(2);
    expect(stride('walk', 0)).toEqual({ lift: 0, step: 0 });
    expect(stride('walk', 260).step).toBe(1);
    expect(stride('waddle', 180).step).toBe(1);
  });
});

describe('night: a region with its own light', () => {
  it('reads the night light, for the map or for a region', () => {
    const { map, list } = parse({
      ...zoo,
      light: 'night',
      regions: [
        { name: 'Festival', x: 0, y: 0, width: 8, height: 2, light: 'night' },
        { name: 'Zoo', x: 0, y: 2, width: 8, height: 3 },
      ],
    });
    expect(list).toEqual([]);
    expect(map?.light).toBe('night');
    expect(map?.regions[0]?.light).toBe('night');
    expect(map?.regions[1]).not.toHaveProperty('light');
  });

  it('explains a light it does not know', () => {
    const { list } = parse({
      ...zoo,
      regions: [{ name: 'Festival', x: 0, y: 0, width: 8, height: 2, light: 'nite' }],
    });
    expect(messages(list)[0]).toBe(
      'error regions[0].light: "nite" is not one of: afternoon, sunny, golden-hour, sunset, sundown, dusk, night, lamplight, starlight, enchanted.',
    );
  });
});

describe('lantern glows', () => {
  it('puts each lantern glow on its lantern', () => {
    const lanterns = Object.entries(PROP_SPECS).filter(([, spec]) => spec.glow);
    expect(lanterns.length).toBeGreaterThanOrEqual(10);
    for (const [kind, spec] of lanterns) {
      const paint = PROP_PAINTERS[kind as PropKind];
      const lettered = LETTERED_PAINTERS[kind as PropKind];
      const art = paint ? paint() : lettered!(spec.lettering?.text ?? []);
      for (const glow of spec.glow!) {
        // Measured from the middle of the base: within the picture.
        expect(Math.abs(glow.x), kind).toBeLessThanOrEqual(art.width / 2);
        expect(glow.y, kind).toBeLessThanOrEqual(0);
        expect(glow.y, kind).toBeGreaterThanOrEqual(-art.height);
        expect(glow.rx > 0 && glow.ry > 0, kind).toBe(true);
        expect(glow.strength ?? 0.8, kind).toBeLessThanOrEqual(1);
      }
    }
    const garland = paintLanternGarland();
    for (const glow of DECAL_SPECS['lantern-garland'].glow!) {
      expect(garland.isOpaque(Math.floor(glow.x), Math.floor(glow.y))).toBe(true);
    }
  });
});

describe('animal spotting', () => {
  const { issues } = { issues: new IssueList('test.json', []) };
  const content = parseLocation(
    {
      id: 'zoo',
      chapter: 5,
      displayName: 'Zoo',
      intro: ['Hi'],
      interactions: [
        { id: 'giraffes', steps: [{ type: 'spot', animal: 'giraffe' }] },
        {
          id: 'savanna',
          steps: [
            { type: 'spot', animal: 'zebra', name: 'Zebra herd' },
            { type: 'spot', animal: 'giraffe', name: 'Not this name' },
          ],
        },
        { id: 'hidden', steps: [{ type: 'spot', animal: 'tiger' }] },
      ],
    },
    issues,
    { folder: 'content/locations/05-zoo', characterIds: characters },
    { id: 'zoo', chapter: 5 },
  );

  it('reads spot steps, naming the animal by default', () => {
    expect(content.interactions[0]?.visits[0]).toEqual([
      { type: 'spot', animal: 'giraffe', name: 'Giraffes' },
    ]);
    expect(content.interactions[1]?.visits[0]?.[0]).toEqual({
      type: 'spot',
      animal: 'zebra',
      name: 'Zebra herd',
    });
  });

  it('explains an animal it does not know', () => {
    const list: ContentIssue[] = [];
    parseLocation(
      {
        id: 'zoo',
        chapter: 5,
        displayName: 'Zoo',
        intro: ['Hi'],
        interactions: [{ id: 'x', steps: [{ type: 'spot', animal: 'red panda' }] }],
      },
      new IssueList('test.json', list),
      { folder: 'content/locations/05-zoo', characterIds: characters },
      { id: 'zoo', chapter: 5 },
    );
    expect(messages(list)[0]).toMatch(/"red panda" is not one of: .*Did you mean "red-panda"\?/);
  });

  it('lists each placed animal once on the card, in order, under its first name', () => {
    expect(spottingCard(content, new Set(['giraffes', 'savanna']))).toEqual([
      { animal: 'giraffe', name: 'Giraffes' },
      { animal: 'zebra', name: 'Zebra herd' },
    ]);
    expect(spottingCard(content, new Set())).toEqual([]);
  });

  it('ticks an animal off once, per place, and never outside the chapters', () => {
    const zooEntry = CHAPTERS.find((chapter) => chapter.id === 'zoo')!;
    const first = spotAnimal(emptySave('mvrc'), zooEntry, 'giraffe');
    expect(first.isNew).toBe(true);
    expect(first.save.spotted).toEqual([spottedKey('zoo', 'giraffe')]);
    const again = spotAnimal(first.save, zooEntry, 'giraffe');
    expect(again.isNew).toBe(false);
    expect(again.save).toBe(first.save);
    expect(spottedIn(first.save, 'zoo', ['zebra', 'giraffe'])).toEqual(['giraffe']);
    const sandbox = { id: 'sandbox', folder: 'content/sandbox' };
    expect(spotAnimal(emptySave('mvrc'), sandbox, 'giraffe').isNew).toBe(false);
  });

  it('warns when a spot step names an animal the map does not show', () => {
    const { map } = parse({
      ...zoo,
      animals: [{ kind: 'giraffe', x: 1, y: 1, width: 4, height: 2 }],
      areas: [
        { interaction: 'giraffes', x: 1, y: 3, width: 2, height: 1 },
        { interaction: 'savanna', x: 3, y: 3, width: 2, height: 1 },
      ],
    });
    const mapList: ContentIssue[] = [];
    const contentList: ContentIssue[] = [];
    const placed: LocationContent = {
      ...content,
      interactions: content.interactions.filter(
        (interaction: InteractionContent) => interaction.id !== 'hidden',
      ),
    };
    checkMapReferences(
      map!,
      placed,
      new IssueList('maps/zoo.json', mapList),
      new IssueList('content.json', contentList),
    );
    expect(mapList).toEqual([]);
    expect(messages(contentList)).toEqual([
      'warning interactions › savanna: "savanna" spots the zebra, but maps/zoo.json has no zebra in its "animals". Add them there, or spot an animal it has.',
    ]);
  });
});

describe('zoo art', () => {
  it('paints each animal: three frames, feet on the bottom row, each pose its own', () => {
    for (const kind of ANIMAL_KINDS) {
      const { width, height } = ANIMAL_FRAMES[kind];
      const sheet = paintAnimalSheet(kind);
      expect({ width: sheet.width, height: sheet.height }, kind).toEqual({
        width: width * ANIMAL_POSES.length,
        height,
      });
      const frames = ANIMAL_POSES.map((pose) => paintAnimal(kind, pose));
      const pixels = frames.map((frame) => {
        let text = '';
        for (let y = 0; y < height; y++)
          for (let x = 0; x < width; x++) text += frame.get(x, y) ?? '.';
        return text;
      });
      expect(pixels[1], `${kind} step`).not.toBe(pixels[0]);
      expect(pixels[2], `${kind} act`).not.toBe(pixels[0]);
      // Standing, its feet (or outline) touch the bottom of the frame.
      const stand = frames[0]!;
      const grounded = Array.from({ length: width }, (_, x) => x).some((x) =>
        stand.isOpaque(x, height - 1),
      );
      expect(grounded, kind).toBe(true);
    }
  });

  it('draws spotting icons in color, and unspotted ones as one dark shape', () => {
    const icon = paintAnimalIcon('elephant', false);
    const shape = paintAnimalIcon('elephant', true);
    expect({ width: shape.width, height: shape.height }).toEqual({
      width: icon.width,
      height: icon.height,
    });
    const colors = new Set<string>();
    for (let y = 0; y < shape.height; y++) {
      for (let x = 0; x < shape.width; x++) {
        const color = shape.get(x, y);
        if (color) colors.add(color);
        expect(shape.isOpaque(x, y)).toBe(icon.isOpaque(x, y));
      }
    }
    expect(colors.size).toBe(1);
    // Cropped to the animal: something on every edge.
    expect(icon.isOpaque(0, 0) || icon.width <= ANIMAL_FRAMES.elephant.width).toBe(true);
  });

  it('paints every zoo tile, fully opaque, side by side', () => {
    const sheet = paintZooTileset(TILE);
    expect(sheet.width).toBe(TILE * TILESETS.zoo.tiles.length);
    for (let y = 0; y < sheet.height; y++) {
      for (let x = 0; x < sheet.width; x++) expect(sheet.isOpaque(x, y)).toBe(true);
    }
  });

  it('keeps exhibit ground solid, lets props stand on it, and counts pools as water', () => {
    const solid = solidTileIndices('zoo');
    const grounds = groundTileIndices('zoo');
    for (const index of grounds) expect(solid.has(index)).toBe(true);
    expect(grounds.has(tileIndex('zoo', 'woods'))).toBe(false);
    expect(terrainTileIndices('zoo').get('water')).toEqual(
      new Set([tileIndex('zoo', 'water'), tileIndex('zoo', 'pool')]),
    );
    const { map } = parse(zoo);
    expect(isWallTile(map!, 1, 1)).toBe(false); // meadow
    expect(isWallTile(map!, 0, 0)).toBe(true); // woods
    expect(isWallTile(map!, 1, 4)).toBe(false); // path
  });

  it('gives every lettered zoo prop room for its words', () => {
    const widths: Partial<Record<PropKind, number>> = {
      'zoo-sign': ZOO_SIGN_WIDTH,
      'food-stall': FOOD_STALL_WIDTH,
      'gift-shop': GIFT_SHOP_WIDTH,
      'zoo-arch': ZOO_ARCH_WIDTH,
      'lantern-gate': LANTERN_GATE_WIDTH,
      'festival-sign': FESTIVAL_SIGN_WIDTH,
    };
    for (const [kind, width] of Object.entries(widths)) {
      expect(PROP_SPECS[kind as PropKind].lettering?.width, kind).toBe(width);
    }
    // The longest names on the map fit.
    expect(textWidth('WILDERNESS')).toBeLessThanOrEqual(ZOO_SIGN_WIDTH);
    expect(textWidth('CLEVELAND METROPARKS')).toBeLessThanOrEqual(ZOO_ARCH_WIDTH);
    expect(textWidth('ASIAN LANTERN')).toBeLessThanOrEqual(LANTERN_GATE_WIDTH);
  });
});

describe('the zoo map', () => {
  const load = async () => {
    const list: ContentIssue[] = [];
    const map = parseMap(
      await readPublicJson(mapFile('zoo')),
      new IssueList('zoo', list),
      'zoo',
      characters,
    );
    return { map: map!, list };
  };

  it('gives every group room for all its animals', async () => {
    const { map } = await load();
    expect(map.animals.length).toBeGreaterThanOrEqual(9);
    for (const group of map.animals) {
      expect(animalSpots(map, group).length, group.kind).toBeGreaterThanOrEqual(group.count * 3);
    }
  });

  it('is night at the festival behind the lantern gate, and day elsewhere', async () => {
    const { map } = await load();
    expect(map.light).toBeUndefined();
    const gate = map.props.find((prop) => prop.kind === 'lantern-gate')!;
    expect(regionAt(map, gate.x + 2, gate.y)?.light).toBe('night');
    expect(regionAt(map, gate.x + 2, gate.y + 1)?.light).toBeUndefined();
    expect(regionAt(map, map.player.x, map.player.y)?.light).toBeUndefined();
    // The lanterns are all at the festival (a food stall glows too, but only at night).
    const lanterns = map.props.filter((prop) => /lantern/.test(prop.kind));
    expect(lanterns.length).toBeGreaterThan(20);
    expect(lanterns.every((prop) => regionAt(map, prop.x, prop.y)?.light === 'night')).toBe(true);
  });

  it('can spot every animal its content names', async () => {
    const { map } = await load();
    const text = await readPublicJson('content/locations/05-zoo/content.json');
    const content = parseLocation(
      text,
      new IssueList('content.json', []),
      { folder: 'content/locations/05-zoo', characterIds: characters },
      { id: 'zoo', chapter: 5 },
    );
    const placed = new Set(map.areas.map((area) => area.interaction));
    const card = spottingCard(content, placed);
    expect(card).toHaveLength(9);
    const shown = new Set(map.animals.map((group) => group.kind));
    for (const { animal } of card) expect(shown.has(animal), animal).toBe(true);
  });
});
