import { describe, expect, it } from 'vitest';
import { DISH_SIZE, SUSHI_PLATES, paintDish, paintSushiPlate } from '../src/game/art/dishArt';
import { paintPaperLantern } from '../src/game/art/journeyArt';
import {
  ARCH_TEXT_WIDTH,
  GALLERY_TEXT_WIDTH,
  GATE_ART,
  GATE_LIGHTS,
  NEON_SIGN_TEXT_WIDTH,
  SHOP_SIGN_TEXT_WIDTH,
  STALL_SIGN_TEXT_WIDTH,
} from '../src/game/art/marketProps';
import { paintMarketTileset } from '../src/game/art/marketTileset';
import { textWidth } from '../src/game/art/pixelFont';
import { LETTERED_PAINTERS, LIT_PAINTERS, PROP_PAINTERS } from '../src/game/art/proceduralTextures';
import { brickAt } from '../src/game/art/terrain';
import { DEFAULT_CHARACTERS } from '../src/game/config/characters';
import { IssueList, type ContentIssue } from '../src/game/content/issues';
import { checkMapReferences } from '../src/game/content/loadContent';
import { findLocation, locationContentFile, mapFile } from '../src/game/content/locations';
import { parseLocation } from '../src/game/content/parseLocation';
import type { LocationContent } from '../src/game/content/types';
import { createActionHandlers } from '../src/game/interactions/actionHandlers';
import type { InteractionAction, MealCourse } from '../src/game/interactions/types';
import { findUnreachable } from '../src/game/maps/collision';
import { MAP_LIGHTS, type MapDefinition } from '../src/game/maps/mapTypes';
import { parseMap } from '../src/game/maps/parseMap';
import { PROP_SPECS, litTextureKey, propTiles, type PropKind } from '../src/game/maps/props';
import { regionAt } from '../src/game/maps/regions';
import { RIDE_SPECS } from '../src/game/maps/rides';
import { STEAM_SPECS, VAPORS, VAPOR_MOTION, wispsPerVent } from '../src/game/maps/steam';
import { TILESETS, solidTileIndices, tileIndex } from '../src/game/maps/tilesets';
import {
  DISH_KINDS,
  DISH_NAMES,
  HOT_DISHES,
  MEAL_CHOICES,
  MEAL_COURSES,
} from '../src/game/minigames/meal/dishes';
import { isMealDone, moveSelection, pickDish, startMeal } from '../src/game/minigames/meal/meal';
import type { DialoguePresenter } from '../src/game/ui/dialogue';
import { JOURNEY_MS, JOURNEY_VEHICLES, journeyBetween } from '../src/game/ui/map/journeyPath';
import { MAP_STOPS } from '../src/game/ui/map/mapLayout';
import type { PhotoPresenter } from '../src/game/ui/photos';
import { readPublicJson } from './support/publicContent';

type GalleryStep = Extract<InteractionAction, { type: 'gallery' }>;

const characters = ['her', 'him'];
const TILE = 16;
const scope = { folder: 'content/locations/10-food', characterIds: characters };
const messages = (list: readonly ContentIssue[]): string[] =>
  list.map((issue) => `${issue.level} ${issue.path}: ${issue.message}`);

/** The art a prop kind is drawn with (lettered ones with the words in their spec). */
function artOf(kind: PropKind) {
  const spec = PROP_SPECS[kind];
  const lettered = LETTERED_PAINTERS[kind];
  return lettered ? lettered(spec.lettering!.text) : PROP_PAINTERS[kind]!();
}

/** Parses a chapter 10 content file made of these interactions. */
function parseFood(interactions: unknown[], extra: Record<string, unknown> = {}) {
  const list: ContentIssue[] = [];
  const location = parseLocation(
    { id: 'food', chapter: 10, displayName: 'Food', intro: [], interactions, ...extra },
    new IssueList('content.json', list),
    scope,
    { id: 'food', chapter: 10 },
  );
  return { location, list };
}

const MARKET_PROPS: PropKind[] = [
  'noren',
  'noren-red',
  'shop-sign',
  'neon-sign',
  'red-lantern',
  'shop-window',
  'menu-board',
  'wall-menu',
  'stock-pots',
  'ramen-counter',
  'stools',
  'ramen-table',
  'sushi-belt',
  'wall-scroll',
  'host-stand',
  'bbq-table',
  'kimchi-jars',
  'boba-stall',
  'sweets-stall',
  'coffee-stall',
  'dumpling-stall',
  'meal-counter',
  'skewer-grill',
  'market-table',
  'drinks-table',
  'market-arch',
  'gallery-wall',
  'garden-gate',
  'path-lantern',
];

describe('the market tileset', () => {
  it('paints every tile, fully opaque, side by side', () => {
    const sheet = paintMarketTileset(TILE);
    expect(sheet.width).toBe(TILESETS.market.tiles.length * TILE);
    for (let y = 0; y < TILE; y++) {
      for (let x = 0; x < sheet.width; x++) expect(sheet.isOpaque(x, y)).toBe(true);
    }
  });

  it('paves the street exactly like the walkways, so the visitors’ paths vanish into it', () => {
    const sheet = paintMarketTileset(TILE);
    const brick = tileIndex('market', 'brick');
    for (let y = 0; y < TILE; y++) {
      for (let x = 0; x < TILE; x++) expect(sheet.get(brick * TILE + x, y)).toBe(brickAt(x, y));
    }
  });

  it('walls the restaurants in, and lets her walk on the floors, the street and the garden', () => {
    const solid = solidTileIndices('market');
    for (const name of ['roof', 'plaster', 'slats-base', 'brick-wall', 'facade', 'planter']) {
      expect(solid.has(tileIndex('market', name)), name).toBe(true);
    }
    for (const name of ['planks', 'pale-wood', 'slate', 'brick', 'pavers', 'threshold', 'path']) {
      expect(solid.has(tileIndex('market', name)), name).toBe(false);
    }
  });

  it('has lamplight for the rooms inside', () => {
    expect(MAP_LIGHTS).toContain('lamplight');
  });
});

describe('market props', () => {
  it('paints every one, the wide ones at least as wide as they stand', () => {
    for (const kind of MARKET_PROPS) {
      const width = PROP_SPECS[kind].width ?? 1;
      const art = artOf(kind);
      // (Lanterns and the like are narrower than their tile.)
      expect(art.width, kind).toBeGreaterThanOrEqual(width > 1 ? width * TILE - 4 : 8);
    }
  });

  it('gives every lettered one room for its words, and the names on the map fit', () => {
    expect(PROP_SPECS['shop-sign'].lettering?.width).toBe(SHOP_SIGN_TEXT_WIDTH);
    expect(PROP_SPECS['neon-sign'].lettering?.width).toBe(NEON_SIGN_TEXT_WIDTH);
    expect(PROP_SPECS['market-arch'].lettering?.width).toBe(ARCH_TEXT_WIDTH);
    expect(PROP_SPECS['gallery-wall'].lettering?.width).toBe(GALLERY_TEXT_WIDTH);
    for (const kind of ['boba-stall', 'sweets-stall', 'coffee-stall', 'dumpling-stall'] as const) {
      expect(PROP_SPECS[kind].lettering?.width, kind).toBe(STALL_SIGN_TEXT_WIDTH[4]);
    }
    expect(PROP_SPECS['meal-counter'].lettering?.width).toBe(STALL_SIGN_TEXT_WIDTH[5]);
    for (const word of ['RAMEN', 'SUSHI', 'NOODLES', 'IZAKAYA', 'TACOS']) {
      expect(textWidth(word), word).toBeLessThanOrEqual(SHOP_SIGN_TEXT_WIDTH);
    }
    for (const word of ['BBQ', 'OPEN', 'PHO']) {
      expect(textWidth(word), word).toBeLessThanOrEqual(NEON_SIGN_TEXT_WIDTH);
    }
    for (const word of ['BOBA', 'SWEETS', 'CAFE', 'DUMPLINGS']) {
      expect(textWidth(word), word).toBeLessThanOrEqual(STALL_SIGN_TEXT_WIDTH[4]);
    }
    expect(textWidth('MAKE A MEAL')).toBeLessThanOrEqual(STALL_SIGN_TEXT_WIDTH[5]);
    for (const word of ['NIGHT', 'MARKET']) {
      expect(textWidth(word), word).toBeLessThanOrEqual(ARCH_TEXT_WIDTH);
    }
    expect(textWidth('FOOD MEMORIES')).toBeLessThanOrEqual(GALLERY_TEXT_WIDTH);
  });

  it('lets her walk under the arch and through the gate, and up to the stools', () => {
    expect(PROP_SPECS['market-arch'].solid).toBe(false);
    expect(PROP_SPECS['garden-gate'].solid).toBe(false);
    expect(PROP_SPECS.stools.solid).toBe(false);
    // Signs and curtains hang on the fronts, above the doors.
    for (const kind of ['noren', 'noren-red', 'shop-sign', 'neon-sign'] as const) {
      expect(PROP_SPECS[kind].lift, kind).toBeGreaterThan(0);
    }
  });

  it('goes round the sushi belt with plates, as a ride', () => {
    const belt = RIDE_SPECS['sushi-belt']!;
    expect(belt.rider).toBe('plate');
    expect(belt.riders).toBeGreaterThanOrEqual(8);
    expect(SUSHI_PLATES.length).toBeGreaterThanOrEqual(3);
    for (let look = 0; look < SUSHI_PLATES.length; look++) {
      const plate = paintSushiPlate(look);
      expect([plate.width, plate.height]).toEqual([12, 7]);
    }
  });
});

describe('lights along the way on', () => {
  const wayKinds = (Object.keys(PROP_SPECS) as PropKind[]).filter((kind) => PROP_SPECS[kind].way);

  it('include the path lanterns and the garden gate; each glows, and a lit look is the same size', () => {
    expect(wayKinds).toEqual(expect.arrayContaining(['garden-gate', 'path-lantern']));
    for (const kind of wayKinds) {
      expect(PROP_SPECS[kind].glow?.length, kind).toBeGreaterThan(0);
      const paint = LIT_PAINTERS[kind];
      if (!paint) continue;
      const dark = artOf(kind);
      const lit = paint();
      expect([lit.width, lit.height], kind).toEqual([dark.width, dark.height]);
      expect(lit.toRgba(), kind).not.toEqual(dark.toRgba());
      expect(litTextureKey(kind)).toBe(`prop-${kind}-lit`);
    }
  });

  it('glows from each bulb along the gate’s arch, within its art', () => {
    const glows = PROP_SPECS['garden-gate'].glow!;
    expect(glows.map((glow) => glow.x)).toEqual(GATE_LIGHTS.map((x) => x - GATE_ART.width / 2));
    for (const glow of glows) {
      expect(glow.y).toBeGreaterThanOrEqual(-GATE_ART.height);
      expect(glow.y).toBeLessThan(0);
    }
    expect(artOf('garden-gate').width).toBe(GATE_ART.width);
    expect(artOf('garden-gate').height).toBe(GATE_ART.height);
  });
});

describe('steam and smoke', () => {
  it('rises from places on the art: pots, bowls, grills and steamers', () => {
    for (const [kind, vents] of Object.entries(STEAM_SPECS)) {
      const art = artOf(kind as PropKind);
      expect(vents.length, kind).toBeGreaterThan(0);
      for (const vent of vents) {
        expect(Math.abs(vent.x), kind).toBeLessThanOrEqual(art.width / 2);
        expect(vent.y, kind).toBeLessThan(0);
        expect(vent.y, kind).toBeGreaterThanOrEqual(-art.height);
        expect(VAPORS, kind).toContain(vent.vapor);
      }
    }
    expect(STEAM_SPECS['skewer-grill']![0]!.vapor).toBe('smoke');
    expect(STEAM_SPECS['stock-pots']![0]!.vapor).toBe('steam');
  });

  it('lets each wisp fade before its turn comes round again', () => {
    for (const vapor of VAPORS) {
      const motion = VAPOR_MOTION[vapor];
      // The wisps of a vent take turns: by the time one is due again, it has faded.
      expect(wispsPerVent(vapor) * motion.everyMs, vapor).toBeGreaterThanOrEqual(motion.lifeMs);
      expect(wispsPerVent(vapor), vapor).toBeLessThanOrEqual(6);
      expect(motion.rise, vapor).toBeGreaterThan(0);
    }
  });
});

describe('dishes', () => {
  it('paints every dish on its own 16 px tile, each different, with a name', () => {
    const seen = new Set<string>();
    for (const kind of DISH_KINDS) {
      const art = paintDish(kind);
      expect([art.width, art.height], kind).toEqual([DISH_SIZE, DISH_SIZE]);
      let opaque = 0;
      for (let y = 0; y < DISH_SIZE; y++) {
        for (let x = 0; x < DISH_SIZE; x++) if (art.isOpaque(x, y)) opaque++;
      }
      expect(opaque, kind).toBeGreaterThan(40);
      const pixels = Array.from(art.toRgba()).join(',');
      expect(seen.has(pixels), kind).toBe(false);
      seen.add(pixels);
      expect(DISH_NAMES[kind].length, kind).toBeGreaterThan(0);
    }
    for (const kind of HOT_DISHES) expect(DISH_KINDS).toContain(kind);
  });
});

describe('making a meal together', () => {
  const courses: MealCourse[] = [
    {
      name: 'Main',
      choices: [
        { dish: 'ramen', name: 'Ramen' },
        { dish: 'curry', name: 'Curry', says: 'Good pick.' },
      ],
    },
    {
      name: 'Drink',
      choices: [
        { dish: 'boba', name: 'Boba' },
        { dish: 'coffee', name: 'Coffee' },
        { dish: 'matcha', name: 'Matcha' },
      ],
    },
  ];

  it('picks one dish from each course, in order, then is done', () => {
    let meal = startMeal();
    expect(isMealDone(courses, meal)).toBe(false);
    meal = pickDish(courses, meal, 1);
    expect(meal.course).toBe(1);
    expect(meal.picks.map((pick) => pick.dish)).toEqual(['curry']);
    meal = pickDish(courses, meal, 2);
    expect(isMealDone(courses, meal)).toBe(true);
    expect(meal.picks.map((pick) => pick.dish)).toEqual(['curry', 'matcha']);
    // Nothing more to pick once it's done, and a choice that isn't there changes nothing.
    expect(pickDish(courses, meal, 0)).toBe(meal);
    const start = startMeal();
    expect(pickDish(courses, start, 5)).toBe(start);
  });

  it('wraps the selection round the row both ways', () => {
    expect(moveSelection(4, 3, 1)).toBe(0);
    expect(moveSelection(4, 0, -1)).toBe(3);
    expect(moveSelection(3, 1, 1)).toBe(2);
    expect(moveSelection(0, 0, 1)).toBe(0);
  });

  it('reads the courses: dishes, names (or the usual ones), what he says', () => {
    const { location, list } = parseFood([
      {
        id: 'meal',
        steps: [
          {
            type: 'minigame',
            game: 'meal',
            title: 'Dinner',
            courses: [
              {
                name: 'Main',
                choices: [
                  { dish: 'ramen', says: 'Yes!' },
                  { dish: 'curry', name: 'Katsu curry' },
                ],
              },
            ],
          },
          {
            type: 'minigame',
            game: 'meal',
            courses: [{ name: 'Drink', choices: [{ dish: 'boba' }, { dish: 'coffee', says: '' }] }],
          },
        ],
      },
    ]);
    // An empty "says" is pointed out (and he says nothing for that dish).
    expect(messages(list)).toEqual([
      'warning interactions[0].steps[1].courses[0].choices[1].says: "says" is empty.',
    ]);
    expect(location.interactions[0]!.visits[0]).toEqual([
      {
        type: 'minigame',
        game: 'meal',
        title: 'Dinner',
        courses: [
          {
            name: 'Main',
            choices: [
              { dish: 'ramen', name: DISH_NAMES.ramen, says: 'Yes!' },
              { dish: 'curry', name: 'Katsu curry' },
            ],
          },
        ],
      },
      {
        type: 'minigame',
        game: 'meal',
        courses: [
          {
            name: 'Drink',
            choices: [
              { dish: 'boba', name: DISH_NAMES.boba },
              { dish: 'coffee', name: DISH_NAMES.coffee },
            ],
          },
        ],
      },
    ]);
  });

  it('explains mistakes: unknown dishes, too few or too many, other games’ settings', () => {
    const dishes = (count: number) => DISH_KINDS.slice(0, count).map((dish) => ({ dish }));
    const { location, list } = parseFood([
      {
        id: 'meal',
        steps: [
          { type: 'dialogue', pages: ['Hungry?'] },
          { type: 'minigame', game: 'meal' },
          {
            type: 'minigame',
            game: 'meal',
            balls: 3,
            courses: [
              { name: 'Main', choices: [{ dish: 'pizza' }, { dish: 'ramen' }, { dish: 'curry' }] },
              { name: 'Lonely', choices: [{ dish: 'ramen' }] },
              { name: 'Lots', choices: dishes(6) },
              ...Array.from({ length: 5 }, (_, i) => ({ name: `Extra ${i}`, choices: dishes(2) })),
            ],
          },
          { type: 'minigame', game: 'tennis', courses: [] },
        ],
      },
    ]);
    const steps = location.interactions[0]!.visits[0]!;
    expect(steps.map((step) => step.type)).toEqual(['dialogue', 'minigame', 'minigame']);
    const meal = steps[1] as Extract<InteractionAction, { type: 'minigame' }>;
    expect(meal.courses!.map((course) => course.name)).toEqual([
      'Main',
      'Lots',
      'Extra 0',
      'Extra 1',
    ]);
    expect(meal.courses![0]!.choices.map((choice) => choice.dish)).toEqual(['ramen', 'curry']);
    expect(meal.courses![1]!.choices).toHaveLength(MEAL_CHOICES.max);
    expect(meal.courses!.length).toBeLessThanOrEqual(MEAL_COURSES.max);
    expect(messages(list)).toEqual([
      'error interactions[0].steps[1]: The meal game needs "courses" to choose from, so it is skipped.',
      'warning interactions[0].steps[2].balls: "balls" is not used by the "meal" game, so it is ignored.',
      'warning interactions[0].steps[2].courses: The meal game has up to 5 courses; the rest are left out.',
      expect.stringMatching(
        /^error interactions\[0\]\.steps\[2\]\.courses\[0\]\.choices\[0\]\.dish: "pizza" is not one of: ramen, /,
      ),
      'warning interactions[0].steps[2].courses[1]: A course needs at least 2 dishes to choose from, so "Lonely" is left out.',
      'warning interactions[0].steps[2].courses[2].choices: A course shows up to 4 dishes; the rest are left out.',
      'warning interactions[0].steps[3].courses: "courses" is not used by the "tennis" game, so it is ignored.',
    ]);
  });
});

describe('the photo wall', () => {
  const photo = (n: number) => ({ src: `photos/food-${n}.jpg`, caption: `Dish ${n}` });

  it('reads a gallery of photos, titled by its memory unless it says otherwise', () => {
    const { location, list } = parseFood([
      {
        id: 'wall',
        type: 'memory',
        title: 'Everything we ate',
        steps: [{ type: 'gallery', photos: [photo(1), photo(2)] }],
      },
      { id: 'board', steps: [{ type: 'gallery', title: 'Menus', photos: [photo(3)] }] },
    ]);
    expect(list).toEqual([]);
    const [wall, board] = location.interactions;
    expect(wall!.visits[0]![0]).toMatchObject({ type: 'gallery', title: 'Everything we ate' });
    expect((wall!.visits[0]![0] as GalleryStep).photos).toHaveLength(2);
    expect(board!.visits[0]![0]).toMatchObject({ type: 'gallery', title: 'Menus' });
  });

  it('shows up to twelve, and skips a gallery with none', () => {
    const { location, list } = parseFood([
      {
        id: 'wall',
        steps: [
          { type: 'gallery', photos: Array.from({ length: 14 }, (_, i) => photo(i)) },
          { type: 'gallery', photos: [] },
          { type: 'dialogue', pages: ['So many.'] },
        ],
      },
    ]);
    const steps = location.interactions[0]!.visits[0]!;
    expect(steps.map((step) => step.type)).toEqual(['gallery', 'dialogue']);
    expect((steps[0] as GalleryStep).photos).toHaveLength(12);
    expect(messages(list)).toEqual([
      'warning interactions[0].steps[0].photos: A gallery shows up to 12 photos; the other 2 are left out. Put them in a second gallery, or in a photos step.',
      'warning interactions[0].steps[1].photos: "photos" is an empty list.',
      'error interactions[0].steps[1]: This gallery has no photos, so it is skipped.',
    ]);
  });

  it('without the gallery panel, shows its photos one after another', async () => {
    const shown: unknown[] = [];
    const dialogue = { show: () => Promise.resolve() } as unknown as DialoguePresenter;
    const photos = {
      show: (request: unknown) => (shown.push(request), Promise.resolve()),
    } as unknown as PhotoPresenter;
    const action: InteractionAction = {
      type: 'gallery',
      title: 'Food',
      photos: [{ src: 'a.jpg', alt: 'a' }] as never,
    };
    await createActionHandlers({ dialogue, photos }, DEFAULT_CHARACTERS).gallery(
      action,
      {} as never,
    );
    expect(shown).toEqual([{ title: 'Food', photos: action.photos }]);
    const opened: unknown[] = [];
    await createActionHandlers(
      { dialogue, photos, gallery: { show: (step) => (opened.push(step), Promise.resolve()) } },
      DEFAULT_CHARACTERS,
    ).gallery(action, {} as never);
    expect(opened).toEqual([action]);
    expect(shown).toHaveLength(1);
  });
});

describe('lighting the way on', () => {
  it('reads a light-the-way step, with words or without', () => {
    const { location, list } = parseFood([], {
      finale: [
        { type: 'light-the-way', speaker: 'him', pages: ['One more place.'] },
        { type: 'light-the-way' },
      ],
    });
    expect(list).toEqual([]);
    expect(location.finale).toEqual([
      { type: 'light-the-way', speaker: 'him', pages: ['One more place.'] },
      { type: 'light-the-way', pages: [] },
    ]);
  });

  it('warns on a map with no lanterns to light; without the scene, shows just the words', async () => {
    const list: ContentIssue[] = [];
    const json = await readPublicJson(mapFile('food'));
    const dark = {
      ...(json as Record<string, unknown>),
      props: (json as { props: { kind: string }[] }).props.filter(
        (prop) => prop.kind !== 'path-lantern' && prop.kind !== 'garden-gate',
      ),
    };
    const map = parseMap(dark, new IssueList('maps/food.json', list), 'food', characters)!;
    const content: LocationContent = {
      id: 'food',
      displayName: 'Food',
      intro: [],
      interactions: [],
      finale: [{ type: 'light-the-way', pages: [] }],
    };
    checkMapReferences(
      map,
      content,
      new IssueList('maps/food.json', list),
      new IssueList('content.json', list),
    );
    expect(messages(list)).toContain(
      'warning finale: The finale lights the way on, but maps/food.json has no lanterns along it (props such as "path-lantern" or "garden-gate"), so only its words show.',
    );

    const shown: unknown[] = [];
    const dialogue = {
      show: (request: unknown) => (shown.push(request), Promise.resolve()),
    } as unknown as DialoguePresenter;
    const photos = { show: () => Promise.resolve() } as unknown as PhotoPresenter;
    const action: InteractionAction = { type: 'light-the-way', pages: ['Look.'] };
    await createActionHandlers({ dialogue, photos }, DEFAULT_CHARACTERS)['light-the-way'](
      action,
      {} as never,
    );
    expect(shown).toHaveLength(1);
    const played: unknown[] = [];
    await createActionHandlers(
      { dialogue, photos, way: { play: (step) => (played.push(step), Promise.resolve()) } },
      DEFAULT_CHARACTERS,
    )['light-the-way'](action, {} as never);
    expect(played).toEqual([action]);
    expect(shown).toHaveLength(1);
  });

  it('travels on by lantern, drifting from the market to the last stop', () => {
    expect(JOURNEY_VEHICLES).toContain('lantern');
    expect(JOURNEY_MS.lantern).toBeGreaterThan(JOURNEY_MS.plane);
    expect(journeyBetween('previous', 'lantern', undefined)).toBe('lantern');
    expect(MAP_STOPS.food).toBeDefined();
    expect(MAP_STOPS.anniversary).toBeDefined();
    const art = paintPaperLantern();
    expect([art.width, art.height]).toEqual([11, 15]);
    const { location, list } = parseFood([], { journeyOn: 'lantern' });
    expect(list).toEqual([]);
    expect(location.journeyOn).toBe('lantern');
  });
});

describe('the night market map', () => {
  const load = async (change: Record<string, unknown> = {}) => {
    const list: ContentIssue[] = [];
    const json = { ...((await readPublicJson(mapFile('food'))) as object), ...change };
    const map = parseMap(json, new IssueList('food', list), 'food', characters);
    return { map: map!, list };
  };
  const at = (map: MapDefinition, x: number, y: number) => TILESETS.market.tiles[map.tiles[y]![x]!];

  it('reads cleanly, with everything reachable from the arch', async () => {
    const { map, list } = await load();
    expect(list).toEqual([]);
    expect(findUnreachable(map)).toEqual([]);
    expect(map.tileset).toBe('market');
    expect(map.light).toBe('night');
    expect(map.visitors).toBeGreaterThan(0);
    expect(map.balloons).toBe(false);
  });

  it('reads whether visitors carry balloons', async () => {
    expect((await load({ balloons: true })).map.balloons).toBeUndefined();
    const { list } = await load({ balloons: 'no' });
    expect(messages(list)).toEqual([expect.stringMatching(/^error balloons: /)]);
  });

  it('has three restaurants in lamplight, each with a way in from the street', async () => {
    const { map } = await load();
    const rooms = map.regions.filter((region) => region.light === 'lamplight');
    expect(rooms.map((room) => room.name)).toEqual(['Ramen Shop', 'Sushi Bar', 'Korean BBQ']);
    for (const room of rooms) {
      // A doorway in the front wall, under the eaves, and an opening in the shopfront.
      const doors: number[] = [];
      for (let x = room.x; x < room.x + room.width; x++) {
        if (at(map, x, 10) === 'threshold') doors.push(x);
      }
      expect(doors.length, room.name).toBe(2);
      for (const x of doors) {
        expect(at(map, x, 11), room.name).toBe('brick');
        expect(at(map, x, 12), room.name).toBe('brick');
      }
    }
    expect(regionAt(map, 4, 20)?.name).toBe('The Night Market');
    expect(regionAt(map, 70, 10)?.name).toBe('The Garden Path');
    expect(regionAt(map, 52, 9)?.name).toBe('The Photo Wall');
  });

  it('fills the rooms and the street: the belt, the grills, the stalls and the tables', async () => {
    const { map } = await load();
    const inside = (kind: PropKind, name: string) =>
      map.props
        .filter((prop) => prop.kind === kind)
        .some((prop) => regionAt(map, prop.x, prop.y)?.name === name);
    expect(inside('ramen-counter', 'Ramen Shop')).toBe(true);
    expect(inside('stock-pots', 'Ramen Shop')).toBe(true);
    expect(inside('sushi-belt', 'Sushi Bar')).toBe(true);
    expect(inside('bbq-table', 'Korean BBQ')).toBe(true);
    for (const kind of [
      'boba-stall',
      'sweets-stall',
      'coffee-stall',
      'dumpling-stall',
      'meal-counter',
    ] as const) {
      expect(inside(kind, 'The Night Market'), kind).toBe(true);
    }
    const signs = map.props.filter(
      (prop) => prop.kind === 'shop-sign' || prop.kind === 'neon-sign',
    );
    expect(signs.map((sign) => sign.text)).toEqual([['RAMEN'], ['SUSHI'], ['BBQ']]);
    // Steam rises in every room and along the stalls.
    const vents = map.props.filter((prop) => STEAM_SPECS[prop.kind]);
    expect(vents.length).toBeGreaterThanOrEqual(8);
  });

  it('lights a path of lanterns through the garden to the gate, the way on', async () => {
    const { map } = await load();
    const gate = map.props.find((prop) => prop.kind === 'garden-gate')!;
    const next = map.exits.find((exit) => exit.to === 'next')!;
    expect(next.y).toBe(0);
    // The gate spans the way out, which leads off the top of the map.
    const gateTiles = propTiles(gate).map((tile) => tile.x);
    for (let x = next.x; x < next.x + next.width; x++) expect(gateTiles).toContain(x);
    const lanterns = map.props.filter((prop) => prop.kind === 'path-lantern');
    expect(lanterns.length).toBeGreaterThanOrEqual(8);
    for (const lantern of lanterns) {
      expect(regionAt(map, lantern.x, lantern.y)?.name).toBe('The Garden Path');
    }
    // She arrives under the arch, from the beach, at the bottom of the map.
    const previous = map.exits.find((exit) => exit.to === 'previous')!;
    expect(previous.y).toBe(map.height - 1);
    const arch = map.props.find((prop) => prop.kind === 'market-arch')!;
    expect(arch.text).toEqual(['NIGHT', 'MARKET']);
    expect(Math.abs(map.player.x - (arch.x + 2.5))).toBeLessThanOrEqual(2);
  });

  it('places every memory and object of the chapter, the finale lighting the way', async () => {
    const { map } = await load();
    const location = findLocation('food')!;
    const list: ContentIssue[] = [];
    const content = parseLocation(
      await readPublicJson(locationContentFile(location)),
      new IssueList('content.json', list),
      scope,
      { id: 'food', chapter: 10 },
    );
    expect(list).toEqual([]);
    const required = content.interactions.filter((interaction) => interaction.required);
    expect(required.map((interaction) => interaction.id).sort()).toEqual(
      ['bbq-table', 'ramen-counter', 'sushi-belt', 'sweets-stall'].sort(),
    );
    checkMapReferences(
      map,
      content,
      new IssueList('map', list),
      new IssueList('content', list),
      true,
    );
    expect(list).toEqual([]);
    expect(content.journeyOn).toBe('lantern');
    expect(content.finale!.map((step) => step.type)).toEqual(['dialogue', 'light-the-way']);
    // The meal is optional: four courses of four dishes.
    const meal = content.interactions.find((interaction) => interaction.id === 'meal-counter')!;
    expect(meal.required).toBe(false);
    const game = meal.visits[0]!.find((step) => step.type === 'minigame') as Extract<
      InteractionAction,
      { type: 'minigame' }
    >;
    expect(game.game).toBe('meal');
    expect(game.courses!.map((course) => course.choices.length)).toEqual([4, 4, 4, 4]);
    const gallery = content.interactions.find((interaction) => interaction.id === 'food-gallery')!;
    expect(gallery.visits[0]!.map((step) => step.type)).toEqual(['gallery']);
  });
});
