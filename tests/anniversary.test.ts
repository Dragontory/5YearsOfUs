import { describe, expect, it } from 'vitest';
import {
  GAZEBO_ART,
  HEART_PLAZA_ART,
  KEEPSAKES,
  KEEPSAKE_ART,
  SKY_LANTERN_ART,
  paintHeartPlaza,
  paintSkyLantern,
} from '../src/game/art/gardenProps';
import { paintGardenTileset } from '../src/game/art/gardenTileset';
import { DECAL_PAINTERS, LIT_PAINTERS, PROP_PAINTERS } from '../src/game/art/proceduralTextures';
import {
  SHOOTING_STAR_ART,
  paintMote,
  paintNightSky,
  paintShootingStar,
  paintTwinkle,
} from '../src/game/art/starrySkyArt';
import { CHARACTER_ANIMATIONS } from '../src/game/characters/characterAnimations';
import { FRAME_POSES } from '../src/game/characters/characterSheet';
import { bodyArt } from '../src/game/characters/parts/bodies';
import { IssueList, type ContentIssue } from '../src/game/content/issues';
import { checkMapReferences, loadLetter } from '../src/game/content/loadContent';
import {
  CHAPTERS,
  findLocation,
  locationContentFile,
  mapFile,
  type LocationEntry,
} from '../src/game/content/locations';
import { foundMemoryPhotos, montageCards, MONTAGE_LIMIT } from '../src/game/content/memories';
import { parseLocation } from '../src/game/content/parseLocation';
import { DEFAULT_LETTER } from '../src/game/content/parseSpecial';
import type { LocationContent } from '../src/game/content/types';
import { createActionHandlers } from '../src/game/interactions/actionHandlers';
import { findUnreachable } from '../src/game/maps/collision';
import { DECAL_SPECS } from '../src/game/maps/decals';
import { MAP_LIGHTS, MAX_MOTES, type MapDefinition } from '../src/game/maps/mapTypes';
import { parseMap } from '../src/game/maps/parseMap';
import { PROP_SPECS, type PropKind } from '../src/game/maps/props';
import { regionAt } from '../src/game/maps/regions';
import { TILESETS, solidTileIndices, tileIndex } from '../src/game/maps/tilesets';
import { recordInteraction, seeMainEnding } from '../src/game/progress/rules';
import { emptySave } from '../src/game/save/saveData';
import { montageSpot, montageStepMs } from '../src/game/ui/ending/MemoryMontage';
import type { DialoguePresenter } from '../src/game/ui/dialogue';
import type { PhotoPresenter } from '../src/game/ui/photos';
import { publicSource, readPublicJson } from './support/publicContent';

const characters = ['her', 'him'];
const TILE = 16;
const scope = { folder: 'content/locations/11-anniversary', characterIds: characters };
const messages = (list: readonly ContentIssue[]): string[] =>
  list.map((issue) => `${issue.level} ${issue.path}: ${issue.message}`);
const anniversary = findLocation('anniversary')!;

/** Parses a chapter 11 content file with these parts. */
function parseGarden(extra: Record<string, unknown>) {
  const list: ContentIssue[] = [];
  const location = parseLocation(
    {
      id: 'anniversary',
      chapter: 11,
      displayName: 'Garden',
      intro: [],
      interactions: [],
      ...extra,
    },
    new IssueList('content.json', list),
    scope,
    { id: 'anniversary', chapter: 11 },
  );
  return { location, list };
}

async function realMap(): Promise<MapDefinition> {
  const list: ContentIssue[] = [];
  const map = parseMap(
    await readPublicJson(mapFile('anniversary')),
    new IssueList('maps/anniversary.json', list),
    'anniversary',
    characters,
  );
  expect(messages(list)).toEqual([]);
  return map!;
}

async function realContent(): Promise<LocationContent> {
  const list: ContentIssue[] = [];
  const content = parseLocation(
    await readPublicJson(locationContentFile(anniversary)),
    new IssueList('content.json', list),
    scope,
    { id: 'anniversary', chapter: 11 },
  );
  expect(messages(list)).toEqual([]);
  return content;
}

const GARDEN_PROPS: PropKind[] = [
  'gazebo',
  'rose-arch',
  'glowbells',
  'glow-roses',
  'moonflowers',
  'fairy-lights',
  'memory-line',
  'floating-candles',
  'blossom-tree',
  ...KEEPSAKES,
];

describe('the garden tileset', () => {
  it('paints every tile, the sky, balustrade, hedges, water and woods solid', () => {
    const tiles = TILESETS.garden.tiles;
    const sheet = paintGardenTileset(TILE);
    expect([sheet.width, sheet.height]).toEqual([tiles.length * TILE, TILE]);
    const solid = solidTileIndices('garden');
    for (const name of ['sky', 'balustrade', 'hedge', 'water', 'woods'] as const) {
      expect(solid.has(tileIndex('garden', name)), name).toBe(true);
    }
    for (const name of ['flagstone', 'flagstone-2', 'grass', 'moss', 'bed', 'path'] as const) {
      expect(solid.has(tileIndex('garden', name)), name).toBe(false);
    }
  });

  it('lays its two flagstones out differently, so their joints don’t line up', () => {
    const sheet = paintGardenTileset(TILE);
    const tile = (name: 'flagstone' | 'flagstone-2') => {
      const x0 = tileIndex('garden', name) * TILE;
      const pixels: (string | null)[] = [];
      for (let y = 0; y < TILE; y++)
        for (let x = 0; x < TILE; x++) pixels.push(sheet.get(x0 + x, y));
      return pixels;
    };
    expect(tile('flagstone')).not.toEqual(tile('flagstone-2'));
  });

  it('is the same on every load', () => {
    expect(paintGardenTileset(TILE).toRgba()).toEqual(paintGardenTileset(TILE).toRgba());
  });
});

describe('the garden’s props', () => {
  it('each have art, and the lit ones a lit look the same size', () => {
    for (const kind of GARDEN_PROPS) {
      const art = PROP_PAINTERS[kind]!();
      expect(art.width, kind).toBeGreaterThan(0);
      const lit = LIT_PAINTERS[kind];
      if (!lit) continue;
      const bright = lit();
      expect([bright.width, bright.height], kind).toEqual([art.width, art.height]);
      expect(bright.toRgba(), kind).not.toEqual(art.toRgba());
    }
  });

  it('start dark and light up with the garden, all but the blossom trees', () => {
    for (const kind of GARDEN_PROPS) {
      const { way, glow } = PROP_SPECS[kind];
      expect(way === true, kind).toBe(kind !== 'blossom-tree');
      if (way) expect(glow?.length, kind).toBeGreaterThan(0);
    }
  });

  it('glow from within their art', () => {
    for (const kind of GARDEN_PROPS) {
      const art = PROP_PAINTERS[kind]!();
      for (const glow of PROP_SPECS[kind].glow ?? []) {
        expect(glow.y, kind).toBeLessThan(0);
        expect(glow.y, kind).toBeGreaterThanOrEqual(-art.height);
        expect(Math.abs(glow.x), kind).toBeLessThanOrEqual(art.width / 2);
      }
    }
  });

  it('has a keepsake for each of the ten chapters, the same size, each its own', () => {
    expect(KEEPSAKES).toHaveLength(10);
    const looks = KEEPSAKES.map((kind) => {
      const art = PROP_PAINTERS[kind]!();
      expect([art.width, art.height], kind).toEqual([KEEPSAKE_ART.width, KEEPSAKE_ART.height]);
      expect(PROP_SPECS[kind].solid, kind).not.toBe(false);
      return art.toRgba().join();
    });
    expect(new Set(looks).size).toBe(10);
  });

  it('lets her walk under the rose arches and fairy lights, and over the flowers', () => {
    for (const kind of [
      'rose-arch',
      'fairy-lights',
      'floating-candles',
      'glowbells',
      'glow-roses',
      'moonflowers',
    ] as const) {
      expect(PROP_SPECS[kind].solid, kind).toBe(false);
    }
    expect(PROP_SPECS.gazebo.solid).not.toBe(false);
    expect(PROP_PAINTERS.gazebo!().width).toBe(GAZEBO_ART.width);
  });

  it('draws the heart plaza as a 9 × 9 tile ground decal', () => {
    expect(DECAL_SPECS['heart-plaza'].layer).toBe('ground');
    const art = DECAL_PAINTERS['heart-plaza']();
    expect([art.width, art.height]).toEqual([HEART_PLAZA_ART.width, HEART_PLAZA_ART.height]);
    expect(art.toRgba()).toEqual(paintHeartPlaza().toRgba());
  });

  it('has small lanterns to let go into the sky', () => {
    const art = paintSkyLantern();
    expect([art.width, art.height]).toEqual([SKY_LANTERN_ART.width, SKY_LANTERN_ART.height]);
  });
});

describe('the night sky', () => {
  it('is painted to the size asked for, the same every time', () => {
    const sky = paintNightSky(736, 128, 11);
    expect([sky.width, sky.height]).toEqual([736, 128]);
    expect(sky.toRgba()).toEqual(paintNightSky(736, 128, 11).toRgba());
    expect(sky.toRgba()).not.toEqual(paintNightSky(736, 128, 12).toRgba());
  });

  it('has twinkles, a shooting star and motes of light', () => {
    const star = paintShootingStar();
    expect([star.width, star.height]).toEqual([SHOOTING_STAR_ART.width, SHOOTING_STAR_ART.height]);
    expect(paintTwinkle().width).toBeGreaterThan(0);
    expect(paintMote().width).toBeGreaterThan(0);
  });
});

describe('the garden’s map fields', () => {
  const base = {
    id: 'garden',
    tileset: 'garden',
    legend: { s: 'sky', g: 'grass' },
    ground: ['ssssssss', 'gggggggg', 'gggggggg', 'gggggggg'],
    player: { x: 1, y: 2 },
  };
  const parse = (extra: Record<string, unknown>) => {
    const list: ContentIssue[] = [];
    const map = parseMap({ ...base, ...extra }, new IssueList('m', list), 'garden', characters);
    return { map, list };
  };

  it('reads the starry sky, the motes and the reveal', () => {
    const { map, list } = parse({ starrySky: 1, motes: 12, reveal: true, light: 'starlight' });
    expect(messages(list)).toEqual([]);
    expect(map?.starrySky).toBe(1);
    expect(map?.motes).toBe(12);
    expect(map?.reveal).toBe(true);
    expect(map?.light).toBe('starlight');
  });

  it('leaves them out by default', () => {
    const { map } = parse({});
    expect(map?.starrySky).toBeUndefined();
    expect(map?.motes).toBe(0);
    expect(map?.reveal).toBeUndefined();
  });

  it('warns when she could walk in the sky, and caps the motes', () => {
    const { list } = parse({ starrySky: 2, motes: MAX_MOTES + 1 });
    expect(messages(list)).toEqual([
      expect.stringMatching(
        /^warning starrySky: The sky covers rows 0 to 1; every tile there should be solid/,
      ),
      expect.stringMatching(/^error motes: /),
    ]);
  });

  it('knows the starlight and the enchanted light', () => {
    expect(MAP_LIGHTS).toEqual(expect.arrayContaining(['starlight', 'enchanted']));
  });
});

describe('the anniversary garden map', () => {
  it('is a real map, under the stars, lighting up as she arrives', async () => {
    const map = await realMap();
    expect(anniversary.map).toBe('anniversary');
    expect(map.tileset).toBe('garden');
    expect(map.light).toBe('starlight');
    expect(map.completedLight).toBe('enchanted');
    expect(map.reveal).toBe(true);
    expect(map.starrySky).toBeGreaterThanOrEqual(6);
    expect(map.motes).toBeGreaterThan(0);
    expect(map.fireflies).toBeGreaterThan(0);
  });

  it('has him waiting at the middle of the heart plaza', async () => {
    const map = await realMap();
    const him = map.characters.find((character) => character.character === 'him')!;
    expect(him.interaction).toBe('companion');
    const plaza = map.decals.find((decal) => decal.kind === 'heart-plaza')!;
    expect([him.x, him.y]).toEqual([plaza.x + 4, plaza.y + 4]);
    expect(map.player.y).toBeGreaterThan(him.y + 10);
  });

  it('sets a keepsake for every chapter round the plaza, in order', async () => {
    const map = await realMap();
    const keepsakes = map.props.filter((prop) => prop.kind.startsWith('keepsake-'));
    expect(keepsakes.map((prop) => prop.kind)).toEqual([...KEEPSAKES]);
    expect(keepsakes.map((prop) => prop.interaction)).toEqual(
      KEEPSAKES.map((_, i) => `keepsake-${i + 1}`),
    );
    const him = map.characters[0]!;
    for (const prop of keepsakes) {
      const distance = Math.hypot(prop.x - him.x, prop.y - him.y);
      expect(distance, prop.kind).toBeGreaterThan(4);
      expect(distance, prop.kind).toBeLessThan(7.5);
    }
  });

  it('keeps the sky out of reach (but for the secret stair), and everything else in reach', async () => {
    const map = await realMap();
    expect(findUnreachable(map)).toEqual([]);
    const solid = solidTileIndices('garden');
    const stair = tileIndex('garden', 'star-stair');
    const path = map.secretPath!;
    for (let y = 0; y < map.starrySky!; y++) {
      for (let x = 0; x < map.width; x++) {
        const onStair = x === path.x || x === path.x + 1;
        if (onStair) expect(map.tiles[y]![x], `${x},${y}`).toBe(stair);
        else expect(solid.has(map.tiles[y]![x]!), `${x},${y}`).toBe(true);
      }
    }
  });

  it('names its parts: the rose walk, the heart of the garden, the terrace, the pond, the memory line', async () => {
    const map = await realMap();
    expect(map.regions.map((region) => region.name).sort()).toEqual([
      'The Heart of the Garden',
      'The Lantern Pond',
      'The Memory Line',
      'The Rose Walk',
      'The Starlit Terrace',
    ]);
    expect(regionAt(map, map.player.x, map.player.y)?.name).toBe('The Rose Walk');
    const him = map.characters[0]!;
    expect(regionAt(map, him.x, him.y)?.name).toBe('The Heart of the Garden');
  });

  it('only goes back the way she came (it is the last chapter), or up the secret stair', async () => {
    const map = await realMap();
    expect(map.exits.map((exit) => exit.to)).toEqual(['previous', 'secret']);
    const secret = map.exits.find((exit) => exit.to === 'secret')!;
    expect(secret).toMatchObject({ x: map.secretPath!.x, y: 0, width: 2 });
  });

  it('matches its content, with no warnings', async () => {
    const map = await realMap();
    const content = await realContent();
    const list: ContentIssue[] = [];
    checkMapReferences(
      map,
      content,
      new IssueList('maps/anniversary.json', list),
      new IssueList('content.json', list),
      true,
    );
    expect(messages(list)).toEqual([]);
  });
});

describe('the anniversary content', () => {
  it('has the ending: a conversation, words under the stars, and words afterwards', async () => {
    const content = await realContent();
    const conversation = content.ending?.conversation;
    expect(
      conversation?.pages.map((page) => (typeof page === 'string' ? '' : page.speaker)),
    ).toEqual(['him', 'her', 'him']);
    expect(content.ending?.together?.speaker).toBe('him');
    expect(content.ending?.afterwards?.speaker).toBe('him');
  });

  it('has nothing required: the ending is what finishes it', async () => {
    const content = await realContent();
    expect(content.interactions.filter((interaction) => interaction.required)).toEqual([]);
  });

  it('offers the ending again from him, and each keepsake shows its chapter’s memories', async () => {
    const content = await realContent();
    const steps = (id: string) =>
      content.interactions.find((interaction) => interaction.id === id)!.visits[0]!;
    expect(steps('companion').map((step) => step.type)).toEqual(['dialogue', 'ending']);
    KEEPSAKES.forEach((_, i) => {
      const [words, memories] = steps(`keepsake-${i + 1}`);
      expect(words?.type).toBe('dialogue');
      expect(memories).toEqual({ type: 'memories', chapter: i + 1 });
    });
    expect(steps('memory-line').map((step) => step.type)).toEqual(['dialogue', 'gallery']);
  });

  it('needs the conversation, and reads the other words when given', () => {
    const { location, list } = parseGarden({ ending: { together: { pages: ['Look up.'] } } });
    expect(messages(list)).toEqual([
      'error ending.conversation: The ending needs "conversation": what they say.',
    ]);
    expect(location.ending?.together?.pages).toEqual(['Look up.']);
    expect(location.ending?.conversation).toBeUndefined();
  });

  it('explains unknown parts of the ending', () => {
    const { list } = parseGarden({
      ending: { conversation: { pages: ['Hi.'] }, epilogue: { pages: ['Bye.'] } },
    });
    expect(messages(list)).toEqual([
      'warning ending.epilogue: Unknown field "epilogue" is ignored.',
    ]);
  });

  it('reads the memories step for chapters 1 to 10 only', () => {
    const { location, list } = parseGarden({
      interactions: [
        {
          id: 'keepsake',
          steps: [
            { type: 'memories', chapter: 3, title: 'Autumn' },
            { type: 'memories', chapter: 11 },
            { type: 'memories' },
          ],
        },
      ],
    });
    expect(location.interactions[0]?.visits[0]).toEqual([
      { type: 'memories', chapter: 3, title: 'Autumn' },
    ]);
    expect(list.filter((issue) => issue.level === 'error')).toHaveLength(2);
  });

  it('reads the ending step, which has nothing to set', () => {
    const { location, list } = parseGarden({
      interactions: [{ id: 'him', steps: [{ type: 'ending' }] }],
      ending: { conversation: { pages: ['Hi.'] } },
    });
    expect(messages(list)).toEqual([]);
    expect(location.interactions[0]?.visits[0]).toEqual([{ type: 'ending' }]);
  });
});

describe('checking the ending against the map', () => {
  const check = async (content: LocationContent, withHim = true) => {
    const real = await realMap();
    const map = withHim ? real : { ...real, characters: [] };
    const list: ContentIssue[] = [];
    checkMapReferences(map, content, new IssueList('m', list), new IssueList('c', list), true);
    return messages(list).filter((message) => /ending/.test(message));
  };

  it('warns when he is not there to reach', async () => {
    const content = await realContent();
    expect(await check(content, false)).toEqual([
      expect.stringMatching(
        /^warning ending: The ending happens when she reaches him, but he is not on m/,
      ),
    ]);
  });

  it('warns about an ending step with no ending, and an ending nothing offers again', async () => {
    const content = await realContent();
    const withoutEnding: LocationContent = { ...content };
    delete (withoutEnding as { ending?: unknown }).ending;
    expect(await check(withoutEnding)).toEqual([
      expect.stringMatching(
        /^warning interactions › companion: "companion" has an "ending" step, but c has no "ending"/,
      ),
    ]);
    const noStep: LocationContent = {
      ...content,
      interactions: content.interactions.map((interaction) =>
        interaction.id === 'companion'
          ? { ...interaction, visits: [[{ type: 'dialogue', pages: ['Hi.'] }]] }
          : interaction,
      ),
    };
    expect(await check(noStep)).toEqual([
      expect.stringMatching(/^warning ending: No interaction has an "ending" step/),
    ]);
  });
});

describe('the anniversary card', () => {
  it('is read from letter.json', async () => {
    const list: ContentIssue[] = [];
    const letter = await loadLetter(publicSource.read, { her: undefined!, him: undefined! }, list);
    expect(messages(list)).toEqual([]);
    expect(letter.title).toBe('Happy 5 Years!');
    expect(letter.letter.length).toBeGreaterThan(0);
    expect(letter.photos.length).toBeGreaterThan(0);
  });

  it('falls back to placeholders when letter.json is missing', async () => {
    const list: ContentIssue[] = [];
    const letter = await loadLetter(() => Promise.resolve(undefined), {}, list);
    expect(letter).toEqual(DEFAULT_LETTER);
    expect(list.some((issue) => issue.level === 'error')).toBe(true);
  });
});

describe('the memory montage', () => {
  const location = (id: string, chapter: number, count: number): LocationContent => ({
    id,
    chapter,
    displayName: `Place ${chapter}`,
    intro: [],
    interactions: Array.from({ length: count }, (_, i) => ({
      id: `m${i}`,
      type: 'memory' as const,
      title: `${id} ${i}`,
      required: true,
      visits: [
        i % 2 === 0
          ? [{ type: 'photos' as const, photos: [{ src: `p/${id}-${i}.jpg`, caption: 'c' }] }]
          : [{ type: 'dialogue' as const, pages: ['words'] }],
      ],
    })),
  });
  const places = [location('a', 1, 3), location('b', 2, 2)];

  it('shows the memories she found, in story order, each with its first photo', () => {
    const cards = montageCards(['b/m0', 'a/m2', 'a/m1'], places);
    expect(cards.map((card) => card.key)).toEqual(['a/m1', 'a/m2', 'b/m0']);
    expect(cards[0]).toEqual({ key: 'a/m1', chapter: 1, place: 'Place 1', title: 'a 1' });
    expect(cards[1]?.photo?.src).toBe('p/a-2.jpg');
  });

  it('picks evenly from first to last when there are too many', () => {
    const many = [location('a', 1, 30), location('b', 2, 30)];
    const found = many.flatMap((place) => place.interactions.map((i) => `${place.id}/${i.id}`));
    const cards = montageCards(found, many);
    expect(cards).toHaveLength(MONTAGE_LIMIT);
    expect(cards[0]?.key).toBe('a/m0');
    expect(cards.at(-1)?.key).toBe('b/m29');
    expect(new Set(cards.map((card) => card.key)).size).toBe(MONTAGE_LIMIT);
  });

  it('is empty when she found none', () => {
    expect(montageCards([], places)).toEqual([]);
  });

  it('keeps each memory on screen a moment, quicker when there are many', () => {
    expect(montageStepMs(1)).toBe(1800);
    expect(montageStepMs(24)).toBeLessThan(montageStepMs(8));
    expect(montageStepMs(1000)).toBe(1100);
  });

  it('settles the photos all over the screen, but on it', () => {
    for (let i = 0; i < 24; i++) {
      const spot = montageSpot(i, 24);
      expect(Math.abs(spot.x)).toBeLessThanOrEqual(0.42);
      expect(Math.abs(spot.y)).toBeLessThanOrEqual(0.38);
      expect(Math.abs(spot.tilt)).toBeLessThanOrEqual(7);
    }
  });
});

describe('a chapter’s memories from its keepsake', () => {
  const place: LocationContent = {
    id: 'park',
    chapter: 3,
    displayName: 'Park',
    intro: [],
    interactions: [
      {
        id: 'bench',
        type: 'memory',
        title: 'The bench',
        required: true,
        visits: [[{ type: 'photos', photos: [{ src: 'a.jpg' }, { src: 'b.jpg', caption: 'B' }] }]],
      },
      {
        id: 'pond',
        type: 'memory',
        title: 'The pond',
        required: true,
        visits: [[{ type: 'dialogue', pages: ['words'] }]],
      },
    ],
  };

  it('shows only the ones she found, captioned with their titles', () => {
    expect(foundMemoryPhotos(['park/bench'], place, 12)).toEqual([
      { src: 'a.jpg', caption: 'The bench' },
      { src: 'b.jpg', caption: 'B' },
    ]);
  });

  it('shows the “photo coming soon” picture for a memory without photos, up to the limit', () => {
    expect(foundMemoryPhotos(['park/pond'], place, 12)).toEqual([{ src: '', caption: 'The pond' }]);
    expect(foundMemoryPhotos(['park/bench', 'park/pond'], place, 2)).toHaveLength(2);
    expect(foundMemoryPhotos([], place, 12)).toEqual([]);
  });

  it('is shown by the memories presenter, and the ending step by the ending presenter', async () => {
    const shown: unknown[] = [];
    let offered = 0;
    const handlers = createActionHandlers(
      {
        dialogue: {} as DialoguePresenter,
        photos: {} as PhotoPresenter,
        memories: {
          show: (action) => {
            shown.push(action);
            return Promise.resolve();
          },
        },
        ending: {
          offer: () => {
            offered++;
            return Promise.resolve();
          },
        },
      },
      {},
    );
    const memories = { type: 'memories', chapter: 4 } as const;
    await handlers.memories(memories, {} as never);
    await handlers.ending({ type: 'ending' }, {} as never);
    expect(shown).toEqual([memories]);
    expect(offered).toBe(1);
  });
});

describe('finishing the game', () => {
  const save = () => emptySave(CHAPTERS[0]!.id);
  const garden: LocationEntry = anniversary;

  it('records the ending and completes the last chapter', () => {
    const before = save();
    const after = seeMainEnding(before, garden);
    expect(after.endings.main).toBe(true);
    expect(after.completedChapters).toEqual(['anniversary']);
    expect(seeMainEnding(after, garden)).toBe(after);
  });

  it('does not complete the last chapter by its objects, which are all optional', async () => {
    const content = await realContent();
    const result = recordInteraction(save(), garden, content, [], 'keepsake-1');
    expect(result.chapterCompleted).toBe(false);
    expect(result.save.completedChapters).toEqual([]);
    expect(result.save.interactions['anniversary/keepsake-1']).toBe(1);
  });
});

describe('holding each other', () => {
  it('has the hug and hand-holding poses on the sheet', () => {
    const columns = (name: 'hug' | 'hold-left' | 'hold-right') =>
      CHARACTER_ANIMATIONS[name].map((step) => FRAME_POSES[step.column]!.arms);
    expect(new Set(columns('hug'))).toEqual(new Set(['hug']));
    expect(new Set(columns('hold-right'))).toEqual(new Set(['reach-right']));
    expect(new Set(columns('hold-left'))).toEqual(new Set(['reach-left']));
  });

  it('reaches to the left as the mirror of reaching to the right', () => {
    for (const art of [
      bodyArt('female', 'regular'),
      bodyArt('male', 'regular'),
      bodyArt('male', 'muscular'),
    ]) {
      const right = art.torso.front['reach-right'];
      const left = art.torso.front['reach-left'];
      expect(left).toEqual(right.map((row) => [...row].reverse().join('')));
      expect(right).not.toEqual(art.torso.front.stand);
    }
  });
});
