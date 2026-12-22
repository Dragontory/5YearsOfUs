import { describe, expect, it } from 'vitest';
import {
  DUSK_SKY,
  FAR_GULL,
  GLINT_LAYERS,
  SUNDOWN_SKY,
  SUN_SIZE,
  paintBeachSky,
  paintFarGulls,
  paintSun,
  paintSunPath,
} from '../src/game/art/beachSky';
import { PIER_SHACK_SIGN_WIDTH } from '../src/game/art/beachProps';
import { textWidth } from '../src/game/art/pixelFont';
import { PIER_COLORS, paintMapTerrain, paintSurf } from '../src/game/art/terrain';
import {
  BIRD_FRAME,
  BIRD_KINDS,
  GULL,
  SONGBIRDS,
  paintBirdSheet,
} from '../src/game/art/wildlifeArt';
import { CHARACTER_ANIMATIONS } from '../src/game/characters/characterAnimations';
import {
  FRAME_HEIGHT,
  FRAME_POSES,
  FRAME_WIDTH,
  composeCharacterFrame,
} from '../src/game/characters/characterSheet';
import { bodyArt } from '../src/game/characters/parts/bodies';
import { DEFAULT_CHARACTERS } from '../src/game/config/characters';
import { IssueList, type ContentIssue } from '../src/game/content/issues';
import { checkMapReferences } from '../src/game/content/loadContent';
import { findLocation, locationContentFile, mapFile } from '../src/game/content/locations';
import { parseLocation } from '../src/game/content/parseLocation';
import type { LocationContent } from '../src/game/content/types';
import { createActionHandlers } from '../src/game/interactions/actionHandlers';
import { characterInteractable } from '../src/game/interactions/Interactable';
import type { InteractionAction } from '../src/game/interactions/types';
import { findUnreachable, isSolidTile } from '../src/game/maps/collision';
import {
  SKY_SHOWN,
  SUN_REST,
  WORDS_CLEARANCE,
  horizonY,
  lowestSunsetRow,
  sunAt,
  sunPathLength,
  sunShowing,
  sunsetFits,
  sunsetViewTop,
} from '../src/game/maps/horizon';
import { GAME_CONFIG } from '../src/game/config/gameConfig';
import { MAP_LIGHTS, type MapDefinition } from '../src/game/maps/mapTypes';
import { parseMap } from '../src/game/maps/parseMap';
import { PROP_SPECS, propTiles } from '../src/game/maps/props';
import { regionAt } from '../src/game/maps/regions';
import { SIT_HER_SPOT, SIT_HIM_SPOT } from '../src/game/maps/spots';
import { TILESETS, tileIndex } from '../src/game/maps/tilesets';
import { gullPerches } from '../src/game/maps/wildlife';
import type { DialoguePresenter } from '../src/game/ui/dialogue';
import type { PhotoPresenter } from '../src/game/ui/photos';
import { FACINGS } from '../src/game/utils/facing';
import { readPublicJson } from './support/publicContent';

const characters = ['her', 'him'];
const TILE = 16;
const her = DEFAULT_CHARACTERS.her.appearance;
const him = DEFAULT_CHARACTERS.him.appearance;

function parse(json: unknown): { map: MapDefinition | undefined; list: ContentIssue[] } {
  const list: ContentIssue[] = [];
  return { map: parseMap(json, new IssueList('maps/test.json', list), 'test', characters), list };
}
const messages = (list: readonly ContentIssue[]): string[] =>
  list.map((issue) => `${issue.level} ${issue.path}: ${issue.message}`);

/** A little beach: sky and sea above, a pier out from the sand. */
const cove = {
  id: 'test',
  tileset: 'california',
  legend: { '~': 'ocean', s: 'sand', K: 'pier', k: 'pier-sand' },
  ground: ['~~~~~~', '~~~~~~', '~~KK~~', '~~KK~~', 'sskkss', 'ssssss'],
  player: { x: 0, y: 5, facing: 'up' },
};

describe('the sunset sky', () => {
  it('paints bands of sunset color down to the horizon, warmest by the sun', () => {
    const sky = paintBeachSky(200, 64, { time: 'sundown', sunX: 150, seed: 1 });
    expect(sky.width).toBe(200);
    expect(sky.height).toBe(64);
    for (let y = 0; y < 64; y++)
      for (let x = 0; x < 200; x++) expect(sky.isOpaque(x, y)).toBe(true);
    const palette = new Set<string>(SUNDOWN_SKY);
    // The top is the deepest color, the horizon the palest gold.
    expect(sky.get(5, 0)).toBe(SUNDOWN_SKY[0]);
    expect([SUNDOWN_SKY[6], SUNDOWN_SKY[7]]).toContain(sky.get(5, 63));
    // Away from clouds, every pixel is one of the sky's colors.
    let inPalette = 0;
    for (let x = 0; x < 200; x++) if (palette.has(sky.get(x, 1)!)) inPalette++;
    expect(inPalette).toBeGreaterThan(180);
    // The sky is warmer (further down the palette) under the sun than far from it.
    const warmth = (x: number): number => {
      let sum = 0;
      for (let y = 0; y < 64; y++) sum += Math.max(0, SUNDOWN_SKY.indexOf(sky.get(x, y) as never));
      return sum;
    };
    expect(warmth(150)).toBeGreaterThan(warmth(2));
  });

  it('darkens to dusk with the first stars, the island sitting on the horizon', () => {
    const dusk = paintBeachSky(300, 64, { time: 'dusk', sunX: 250, islandX: 100, seed: 1 });
    expect(dusk.get(5, 0)).toBe(DUSK_SKY[0]);
    const colors = new Set<string>();
    for (let y = 0; y < 20; y++) for (let x = 0; x < 300; x++) colors.add(dusk.get(x, y)!);
    expect([...colors].some((color) => !DUSK_SKY.includes(color as never))).toBe(true);
    // The island rises from the horizon at its middle, and isn't there far from it.
    const sundown = paintBeachSky(300, 64, { time: 'sundown', sunX: 250, islandX: 100, seed: 1 });
    expect(SUNDOWN_SKY).not.toContain(sundown.get(100, 63));
    expect(SUNDOWN_SKY).toContain(sundown.get(280, 63));
  });

  it('paints a round sun, its path of glints, and gulls far off', () => {
    const sun = paintSun();
    expect(sun.width).toBe(SUN_SIZE);
    expect(sun.isOpaque(SUN_SIZE / 2, SUN_SIZE / 2)).toBe(true);
    expect(sun.isOpaque(0, 0)).toBe(false);
    expect(sun.isOpaque(SUN_SIZE - 1, SUN_SIZE - 1)).toBe(false);
    // The glints: in each layer some, different from layer to layer, none outside.
    const layers = Array.from({ length: GLINT_LAYERS }, (_, layer) => paintSunPath(80, 60, layer));
    const lit = layers.map((path) => {
      let count = 0;
      for (let y = 0; y < 60; y++) for (let x = 0; x < 80; x++) if (path.isOpaque(x, y)) count++;
      return count;
    });
    for (const count of lit) expect(count).toBeGreaterThan(20);
    // Near the horizon the path is as narrow as the sun.
    for (const path of layers) {
      for (let x = 0; x < 80; x++) {
        if (path.isOpaque(x, 0)) expect(Math.abs(x - 40)).toBeLessThanOrEqual(SUN_SIZE / 2 + 6);
      }
    }
    const gulls = paintFarGulls();
    expect(gulls.width).toBe(FAR_GULL.width * 2);
    expect(gulls.height).toBe(FAR_GULL.height);
  });
});

describe('the horizon', () => {
  const horizon = { rows: 5, sun: 10 };

  it('rests the sun low over the sea, and sinks it out of sight', () => {
    expect(horizonY(horizon)).toBe(80);
    const rest = sunAt(horizon, 0);
    expect(rest).toEqual({ x: 168, y: 80 - SUN_REST });
    expect(sunShowing(horizon, rest.y)).toBe(SUN_SIZE);
    const half = sunAt(horizon, 0.5);
    expect(sunShowing(horizon, half.y)).toBeGreaterThan(0);
    expect(sunShowing(horizon, half.y)).toBeLessThan(SUN_SIZE);
    expect(sunShowing(horizon, sunAt(horizon, 1).y)).toBe(0);
    // Out of range is clamped.
    expect(sunAt(horizon, 2)).toEqual(sunAt(horizon, 1));
  });

  it('reads a horizon, and warns when someone could walk into the sky', () => {
    const good = parse({ ...cove, horizon: { rows: 2, sun: 4, island: 1, afterSunset: 'dusk' } });
    expect(good.list).toEqual([]);
    expect(good.map!.horizon).toEqual({ rows: 2, sun: 4, island: 1, afterSunset: 'dusk' });
    // From the horizon (y 32) to a little short of the sand under the sun (y 64).
    expect(sunPathLength(good.map!, good.map!.horizon!)).toBe(64 - 32 - 14);
    const walkable = parse({ ...cove, horizon: { rows: 3, sun: 4 } });
    expect(messages(walkable.list)).toEqual([
      'warning horizon: The sky covers rows 0 to 2, but the tile at x 2, y 2 can be walked on: she could walk into the sky. Make those rows sea, or the sky smaller.',
    ]);
    const wrong = parse({ ...cove, horizon: { rows: 9, sun: 40, afterSunset: 'twilight' } });
    expect(wrong.map!.horizon).toBeUndefined();
    expect(messages(wrong.list)).toEqual([
      'error horizon.rows: 9 is out of range (1 to 4).',
      'error horizon.sun: 40 is out of range (0 to 5).',
      `error horizon.afterSunset: "twilight" is not one of: ${MAP_LIGHTS.join(', ')}.`,
    ]);
  });

  it('frames the sunset with the whole sun above them, and them above the words', () => {
    const horizon = { rows: 6, sun: 10 };
    // Close to the horizon, as much sky as it shows; further down, less.
    expect(sunsetViewTop(horizon, 150)).toBe(96 - SKY_SHOWN);
    expect(sunsetViewTop(horizon, 240)).toBe(240 + WORDS_CLEARANCE - GAME_CONFIG.height);
    const lowest = lowestSunsetRow(horizon);
    expect(sunsetFits(horizon, lowest)).toBe(true);
    expect(sunsetFits(horizon, lowest + 1)).toBe(false);
    // On that lowest row, the sun's top still shows.
    const top = sunsetViewTop(horizon, lowest * TILE + 13);
    expect(top).toBeLessThan(sunAt(horizon, 0).y - SUN_SIZE / 2);

    const cliff = {
      ...cove,
      ground: [...cove.ground, ...Array.from({ length: 14 }, () => 'ssssss')],
      horizon: { rows: 2, sun: 4 },
    };
    const near = parse({ ...cliff, spots: { 'sit-her': { x: 3, y: 6 } } });
    expect(near.list).toEqual([]);
    const far = parse({ ...cliff, spots: { 'sit-her': { x: 3, y: 18 } } });
    expect(messages(far.list)).toEqual([
      `warning spots.sit-her: Sitting at row 18, they are too far below the horizon to see the sun above the words. Put "sit-her" on row ${lowestSunsetRow({ rows: 2, sun: 4 })} or higher.`,
    ]);
  });

  it('has lights for the sun going down ahead and for dusk after it', () => {
    expect(MAP_LIGHTS).toContain('sundown');
    expect(MAP_LIGHTS).toContain('dusk');
  });
});

describe('the pier', () => {
  it('walks out over the sea, which runs on beneath it', () => {
    const { map, list } = parse(cove);
    expect(list).toEqual([]);
    expect(isSolidTile(map!, 2, 2)).toBe(false);
    expect(isSolidTile(map!, 2, 4)).toBe(false);
    expect(isSolidTile(map!, 1, 2)).toBe(true);
    expect(TILESETS.california.terrains.ocean).toContain('pier');
    expect(TILESETS.california.terrains.pier).toEqual(['pier', 'pier-sand']);
  });

  it('paints its deck over the sea, with rails only where it meets open water', () => {
    const { map } = parse(cove);
    const image = paintMapTerrain(map!)!;
    const color = (x: number, y: number): string => {
      const i = (y * image.width + x) * 4;
      return [0, 1, 2].map((c) => image.data[i + c]!.toString(16).padStart(2, '0')).join('');
    };
    const hex = (rgb: readonly number[]): string =>
      rgb.map((c) => c.toString(16).padStart(2, '0')).join('');
    const planks = new Set([...PIER_COLORS.plank, PIER_COLORS.gap].map(hex));
    // The middle of the deck, over the water: planks.
    expect(planks.has(color(2 * TILE + 8, 2 * TILE + 6))).toBe(true);
    // Its left edge over the water has a rail; on the sand it doesn't.
    expect(color(2 * TILE, 2 * TILE + 6)).toBe(hex(PIER_COLORS.rail));
    expect(color(2 * TILE, 4 * TILE + 6)).not.toBe(hex(PIER_COLORS.rail));
    // Its far end, facing the open sea, has a rail too.
    expect(color(2 * TILE + 6, 2 * TILE)).toBe(hex(PIER_COLORS.rail));
  });

  it('keeps the waves from washing over its deck', () => {
    const { map } = parse({
      ...cove,
      ground: ['~~~~~~', '~~~~~~', '~~KK~~', '~~KK~~', '~~KK~~', 'sskkss', 'ssssss', 'ssssss'],
    });
    const surf = paintSurf(map!)!;
    expect(surf).not.toBeNull();
    for (const layer of surf.layers) {
      for (let y = 0; y < layer.height; y++) {
        for (let x = 0; x < layer.width; x++) {
          const tx = Math.floor((x + surf.x) / TILE);
          const ty = Math.floor((y + surf.y) / TILE);
          const ground = map!.tiles[ty]![tx];
          if (ground === tileIndex('california', 'pier')) {
            expect(layer.data[(y * layer.width + x) * 4 + 3]).toBe(0);
          }
        }
      }
    }
  });
});

describe('gulls', () => {
  it('are a bird of the beach, standing only on the sand', () => {
    expect(BIRD_KINDS[GULL]).toBe('gull');
    expect(SONGBIRDS).toBeLessThanOrEqual(GULL);
    expect(paintBirdSheet().height).toBe(BIRD_FRAME.height * BIRD_KINDS.length);
    const { map } = parse({ ...cove, gulls: 3 });
    expect(map!.gulls).toBe(3);
    const sand = tileIndex('california', 'sand');
    const perches = gullPerches(map!);
    for (const point of perches) {
      expect(map!.tiles[Math.floor(point.y / TILE)]![Math.floor(point.x / TILE)]).toBe(sand);
    }
    const campus = parse({
      id: 'test',
      tileset: 'campus',
      legend: { g: 'grass' },
      ground: ['ggg', 'ggg'],
      gulls: 2,
    });
    expect(messages(campus.list)).toContain(
      'warning gulls: Gulls stand on sand, and the "campus" tileset has none.',
    );
  });
});

describe('sitting down together', () => {
  const sit = FRAME_POSES.findIndex((pose) => pose.seat === 'sit' && !pose.tilt);
  const crouch = FRAME_POSES.findIndex((pose) => pose.seat === 'crouch');
  const leanRight = FRAME_POSES.findIndex((pose) => pose.seat === 'sit' && pose.tilt === 1);
  const top = (frame: ReturnType<typeof composeCharacterFrame>): number => {
    for (let y = 0; y < FRAME_HEIGHT; y++)
      for (let x = 0; x < FRAME_WIDTH; x++) if (frame.isOpaque(x, y)) return y;
    return FRAME_HEIGHT;
  };

  it('brings the upper body down over the folded legs, still on the ground', () => {
    for (const [look, body] of [
      [her, bodyArt('female', 'regular')],
      [him, bodyArt('male', 'muscular')],
    ] as const) {
      for (const facing of FACINGS) {
        const standing = composeCharacterFrame(look, facing, FRAME_POSES[0]!);
        const seated = composeCharacterFrame(look, facing, FRAME_POSES[sit]!);
        const half = composeCharacterFrame(look, facing, FRAME_POSES[crouch]!);
        const view = facing === 'down' ? 'front' : facing === 'up' ? 'back' : 'side';
        const drop = FRAME_HEIGHT - body.legsTop - body.sit[view].length;
        expect(top(seated) - top(standing), facing).toBe(drop);
        // Halfway down is between the two.
        expect(top(half)).toBeGreaterThan(top(standing));
        expect(top(half)).toBeLessThan(top(seated));
        // Sitting, they still touch the ground.
        let ground = false;
        for (let x = 0; x < FRAME_WIDTH; x++) ground ||= seated.isOpaque(x, FRAME_HEIGHT - 1);
        expect(ground, facing).toBe(true);
      }
    }
  });

  it('leans her head toward his shoulder', () => {
    const upright = composeCharacterFrame(her, 'up', FRAME_POSES[sit]!);
    const leaning = composeCharacterFrame(her, 'up', FRAME_POSES[leanRight]!);
    const rightmost = (frame: typeof upright, y: number): number => {
      for (let x = FRAME_WIDTH - 1; x >= 0; x--) if (frame.isOpaque(x, y)) return x;
      return -1;
    };
    // The hair reaches further right, and the seat stays where it was.
    const row = top(upright) + 4;
    expect(rightmost(leaning, row + 1)).toBeGreaterThan(rightmost(upright, row));
    for (let x = 0; x < FRAME_WIDTH; x++) {
      expect(leaning.get(x, FRAME_HEIGHT - 1)).toBe(upright.get(x, FRAME_HEIGHT - 1));
    }
  });

  it('has animations for sitting, leaning either way, and getting up', () => {
    for (const name of ['crouch', 'sit', 'sit-lean-left', 'sit-lean-right'] as const) {
      const steps = CHARACTER_ANIMATIONS[name];
      expect(steps.length).toBeGreaterThan(0);
      for (const step of steps) expect(FRAME_POSES[step.column]?.seat, name).toBeDefined();
    }
    expect(FRAME_POSES[CHARACTER_ANIMATIONS['sit-lean-left'][0]!.column]!.tilt).toBe(-1);
    expect(FRAME_POSES[CHARACTER_ANIMATIONS['sit-lean-right'][0]!.column]!.tilt).toBe(1);
  });

  it('reads a sit step, with words or without', () => {
    const list: ContentIssue[] = [];
    const parsed = parseLocation(
      {
        id: 'newport-beach',
        chapter: 9,
        displayName: 'Newport Beach',
        intro: [],
        interactions: [
          {
            id: 'sunset',
            steps: [{ type: 'sit', speaker: 'him', pages: ['Look.'] }, { type: 'sit' }],
          },
        ],
      },
      new IssueList('content.json', list),
      { folder: 'content/locations/09-newport-beach', characterIds: characters },
      { id: 'newport-beach', chapter: 9 },
    );
    expect(list).toEqual([]);
    expect(parsed.interactions[0]!.visits[0]).toEqual([
      { type: 'sit', speaker: 'him', pages: ['Look.'] },
      { type: 'sit', pages: [] },
    ]);
  });

  it('without anywhere to sit, warns; without the scene, shows just the words', async () => {
    const { map } = parse(cove);
    const list: ContentIssue[] = [];
    const location: LocationContent = {
      id: 'test',
      displayName: 'Test',
      intro: [],
      interactions: [
        { id: 'sunset', type: 'object', required: false, visits: [[{ type: 'sit', pages: [] }]] },
      ],
    };
    checkMapReferences(
      map!,
      location,
      new IssueList('maps/test.json', list),
      new IssueList('content.json', list),
    );
    expect(messages(list)).toContain(
      'warning interactions › sunset: "sunset" sits them down together, but maps/test.json has no "sit-her" spot, so they sit wherever she is.',
    );

    const shown: unknown[] = [];
    const dialogue = {
      show: (request: unknown) => {
        shown.push(request);
        return Promise.resolve();
      },
    } as unknown as DialoguePresenter;
    const photos = { show: () => Promise.resolve() } as unknown as PhotoPresenter;
    const played: unknown[] = [];
    const action: InteractionAction = { type: 'sit', pages: ['Hello'] };
    const context = {} as never;
    await createActionHandlers({ dialogue, photos }, DEFAULT_CHARACTERS).sit(action, context);
    expect(shown).toHaveLength(1);
    await createActionHandlers(
      { dialogue, photos, sitting: { play: (step) => (played.push(step), Promise.resolve()) } },
      DEFAULT_CHARACTERS,
    ).sit(action, context);
    expect(played).toEqual([action]);
    expect(shown).toHaveLength(1);
  });
});

describe('the Newport Beach map', () => {
  const load = async () => {
    const list: ContentIssue[] = [];
    const map = parseMap(
      await readPublicJson(mapFile('newport-beach')),
      new IssueList('newport-beach', list),
      'newport-beach',
      characters,
    );
    return { map: map!, list };
  };

  it('reads cleanly, with everything reachable from the street', async () => {
    const { map, list } = await load();
    expect(list).toEqual([]);
    expect(findUnreachable(map)).toEqual([]);
    expect(map.tileset).toBe('california');
    expect(map.light).toBe('sundown');
    expect(map.horizon?.afterSunset).toBe('dusk');
    expect(map.gulls).toBeGreaterThan(0);
  });

  it('puts the sky over the sea, and the sun over their towel', async () => {
    const { map } = await load();
    const horizon = map.horizon!;
    const ocean = tileIndex('california', 'ocean');
    for (let y = 0; y < horizon.rows; y++) {
      for (let x = 0; x < map.width; x++) expect(map.tiles[y]![x]).toBe(ocean);
    }
    // Below the sky, open sea before the beach.
    for (let x = 0; x < map.width; x++)
      expect(map.tiles[horizon.rows + 1]![x]).not.toBe(tileIndex('california', 'sand'));
    const herSpot = map.spots[SIT_HER_SPOT]!;
    const hisSpot = map.spots[SIT_HIM_SPOT]!;
    expect(herSpot.facing).toBe('up');
    expect(hisSpot).toEqual({ x: herSpot.x + 1, y: herSpot.y, facing: 'up' });
    expect([herSpot.x, hisSpot.x]).toContain(horizon.sun);
    expect(map.decals).toContainEqual({ kind: 'beach-towel', x: herSpot.x, y: herSpot.y });
    const sunset = map.areas.find((area) => area.interaction === 'sunset')!;
    expect(sunset).toMatchObject({ x: herSpot.x, y: herSpot.y, width: 2 });
    // Sitting there, the camera shows the whole sun, and them clear of the words. They sit
    // at the tip of a little point of sand, the sea just in front of them.
    expect(sunsetFits(horizon, herSpot.y)).toBe(true);
    expect(sunsetViewTop(horizon, herSpot.y * TILE + 13)).toBe(horizonY(horizon) - SKY_SHOWN);
    const sand = tileIndex('california', 'sand');
    expect(map.tiles[herSpot.y - 1]![herSpot.x]).toBe(sand);
    expect(map.tiles[herSpot.y - 2]![herSpot.x]).toBe(ocean);
  });

  it("reaches the pier out from the boardwalk over the sea, clear of the sun's path", async () => {
    const { map } = await load();
    const pier = tileIndex('california', 'pier');
    const pierSand = tileIndex('california', 'pier-sand');
    const deck = map.tiles.flatMap((row, y) =>
      row.flatMap((tile, x) => (tile === pier || tile === pierSand ? [{ x, y }] : [])),
    );
    const top = Math.min(...deck.map((tile) => tile.y));
    const bottom = Math.max(...deck.map((tile) => tile.y));
    // From just below the sky to the boardwalk.
    expect(top).toBeGreaterThan(map.horizon!.rows);
    expect(map.tiles[bottom + 1]![deck.find((tile) => tile.y === bottom)!.x]).toBe(
      tileIndex('california', 'concrete'),
    );
    expect(deck.filter((tile) => map.tiles[tile.y]![tile.x] === pier).length).toBeGreaterThan(40);
    const sunX = (map.horizon!.sun + 0.5) * TILE;
    for (const tile of deck) expect(Math.abs((tile.x + 0.5) * TILE - sunX)).toBeGreaterThan(60);
    // The building at its end, and the memory over the water by its rail.
    const shack = map.props.find((prop) => prop.kind === 'pier-shack')!;
    for (const tile of propTiles(shack)) expect(map.tiles[tile.y]![tile.x]).toBe(pier);
    const memory = map.areas.find((area) => area.interaction === 'pier')!;
    expect(map.tiles[memory.y]![memory.x]).toBe(tileIndex('california', 'ocean'));
    expect(map.tiles[memory.y + 1]![memory.x]).toBe(pier);
    expect(regionAt(map, memory.x, memory.y + 1)?.name).toBe('Newport Pier');
  });

  it('lays out the beach, the boardwalk, the cottages and the street', async () => {
    const { map } = await load();
    const kinds = new Set(map.props.map((prop) => prop.kind));
    for (const kind of [
      'beach-umbrella',
      'beach-chairs',
      'sandcastle',
      'seashell',
      'dory',
      'fish-market',
      'volleyball-net',
      'lifeguard-tower',
      'fan-palm',
      'date-palm',
      'cottage-blue',
      'cottage-pink',
      'tower-viewer',
    ] as const) {
      expect(kinds.has(kind), kind).toBe(true);
    }
    expect(map.decals.some((decal) => decal.kind === 'shells')).toBe(true);
    const shoreline = map.areas.find((area) => area.interaction === 'shoreline')!;
    expect(map.tiles[shoreline.y]![shoreline.x]).toBe(tileIndex('california', 'ocean'));
    expect(map.tiles[shoreline.y + 1]![shoreline.x]).toBe(tileIndex('california', 'sand'));
    const previous = map.exits.find((exit) => exit.to === 'previous')!;
    const next = map.exits.find((exit) => exit.to === 'next')!;
    expect(previous.x).toBe(0);
    expect(next.x).toBe(map.width - 1);
    expect(regionAt(map, previous.arrive.x, previous.arrive.y)?.name).toBe('Balboa Boulevard');
    const sign = map.props.find((prop) => prop.interaction === 'newport-pier');
    expect(sign?.text).toEqual(['NEWPORT', 'PIER']);
    expect(PROP_SPECS['pier-shack'].lettering?.width).toBe(PIER_SHACK_SIGN_WIDTH);
    expect(textWidth('CAFE')).toBeLessThanOrEqual(PIER_SHACK_SIGN_WIDTH);
  });

  it('places every memory and object of the chapter, and a walk along the water', async () => {
    const { map } = await load();
    const location = findLocation('newport-beach')!;
    const list: ContentIssue[] = [];
    const content = parseLocation(
      await readPublicJson(locationContentFile(location)),
      new IssueList('content.json', list),
      { folder: 'content/locations/09-newport-beach', characterIds: characters },
      { id: 'newport-beach', chapter: 9 },
    );
    expect(list).toEqual([]);
    const required = content.interactions.filter((interaction) => interaction.required);
    expect(required.map((interaction) => interaction.id).sort()).toEqual(
      ['boardwalk', 'pier', 'seashell', 'shoreline'].sort(),
    );
    checkMapReferences(
      map,
      content,
      new IssueList('map', list),
      new IssueList('content', list),
      true,
    );
    expect(list).toEqual([]);
    // Sitting together is optional, and they walk by the water on the second talk.
    const sunset = content.interactions.find((interaction) => interaction.id === 'sunset')!;
    expect(sunset.required).toBe(false);
    expect(sunset.visits[0]!.map((step) => step.type)).toContain('sit');
    const companion = content.interactions.find((interaction) => interaction.id === 'companion')!;
    expect(companion.visits[1]!.map((step) => step.type)).toContain('walk');
    expect(Object.keys(map.routes)).toEqual(['shoreline']);
  });
});

describe('turning back after a talk', () => {
  /** A stand-in for a character: just enough to turn, walk and sit. */
  const fakeCharacter = (state: { walking: boolean; seated: boolean }) => {
    let pending: (() => void) | null = null;
    const character = {
      facing: 'right' as string,
      x: 0,
      y: 0,
      get isWalking() {
        return state.walking;
      },
      get seated() {
        return state.seated;
      },
      face(facing: string) {
        character.facing = facing;
      },
      faceToward() {
        character.facing = 'down';
      },
      sprite: {
        scene: {
          time: {
            delayedCall: (_ms: number, callback: () => void) => {
              pending = callback;
              return { remove: () => (pending = null) };
            },
          },
        },
      },
    };
    return { character, later: () => pending?.() };
  };

  it("turns back the way he faced, unless he has sat down since (he'd turn from the sunset)", () => {
    const definition = { id: 'companion', type: 'object', required: false, visits: [] } as never;
    for (const seated of [false, true]) {
      const state = { walking: false, seated: false };
      const { character, later } = fakeCharacter(state);
      const talk = characterInteractable(definition, character as never);
      talk.begin!({ x: 0, y: 20 } as never);
      expect(character.facing).toBe('down');
      talk.end!({ x: 0, y: 20 } as never);
      // He sits down facing the sea before the moment passes.
      if (seated) {
        state.seated = true;
        character.face('up');
      }
      later();
      expect(character.facing).toBe(seated ? 'up' : 'right');
    }
  });
});
