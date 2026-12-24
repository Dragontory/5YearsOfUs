import { describe, expect, it } from 'vitest';
import {
  GATE_ART,
  GATE_SOCKETS,
  KITTEN_FRAME,
  KITTEN_FRAMES,
  paintCarvedTree,
  paintHiddenStar,
  paintKittenSheet,
  paintSecretGate,
  paintStarStair,
} from '../src/game/art/secretArt';
import { paintGardenTileset } from '../src/game/art/gardenTileset';
import { DECAL_PAINTERS, PROP_PAINTERS } from '../src/game/art/proceduralTextures';
import { textWidth } from '../src/game/art/pixelFont';
import { IssueList, type ContentIssue } from '../src/game/content/issues';
import { checkMapReferences } from '../src/game/content/loadContent';
import {
  CHAPTERS,
  LOCATIONS,
  NEXT_CHAPTER,
  arrivalVia,
  findLocation,
  inStory,
  nextChapter,
  previousChapter,
  secretPlace,
} from '../src/game/content/locations';
import { parseLocation } from '../src/game/content/parseLocation';
import { parseLetter, parseSecrets } from '../src/game/content/parseSpecial';
import { STAR_COUNT } from '../src/game/content/types';
import { checkPhotoFile, validateContent } from '../src/game/content/validateContent';
import { createActionHandlers } from '../src/game/interactions/actionHandlers';
import { findUnreachable } from '../src/game/maps/collision';
import type { MapDefinition } from '../src/game/maps/mapTypes';
import { parseMap } from '../src/game/maps/parseMap';
import { placedInteractions, startPosition } from '../src/game/maps/placement';
import { PROP_SPECS } from '../src/game/maps/props';
import { solidTileIndices, tileIndex } from '../src/game/maps/tilesets';
import {
  allStarsFound,
  arrive,
  collectStar,
  openSecretPath,
  recordInteraction,
  secretPathReady,
  seeMainEnding,
  seeSecretEnding,
  storePosition,
} from '../src/game/progress/rules';
import { migrateSave } from '../src/game/save/migrations';
import { SAVE_VERSION, emptySave, sanitizeSave } from '../src/game/save/saveData';
import { FOUND_RADIUS, NOTICE_RADIUS, starNearness } from '../src/game/scenes/location/HiddenStars';
import { FOLLOW_GAP, followPoint } from '../src/game/scenes/location/Pets';
import {
  MAX_DELAY,
  createPaperMesh,
  creaseContrast,
  posePaper,
  shadeTriangles,
  unfoldSpin,
} from '../src/game/ui/ending/paperMesh';
import { heartConstellation } from '../src/game/ui/ending/TelescopeView';
import type { DialoguePresenter } from '../src/game/ui/dialogue';
import type { PhotoPresenter } from '../src/game/ui/photos';
import { publicSource, readPublicJson, withChanges } from './support/publicContent';

const characters = ['her', 'him'];
const messages = (list: readonly ContentIssue[]): string[] =>
  list.map((issue) => `${issue.level} ${issue.path}: ${issue.message}`);
const anniversary = findLocation('anniversary')!;
const STAR_IDS = ['star-1', 'star-2', 'star-3', 'star-4', 'star-5'];

function parse(json: unknown): { map: MapDefinition | undefined; list: ContentIssue[] } {
  const list: ContentIssue[] = [];
  return { map: parseMap(json, new IssueList('maps/test.json', list), 'test', characters), list };
}

async function realMap(id: string): Promise<MapDefinition> {
  const list: ContentIssue[] = [];
  const map = parseMap(
    await readPublicJson(`maps/${id}.json`),
    new IssueList(`maps/${id}.json`, list),
    id,
    characters,
  );
  expect(messages(list)).toEqual([]);
  return map!;
}

/** A little garden: sky on top, a balustrade with a gap, grass below. */
const garden = {
  id: 'test',
  tileset: 'garden',
  legend: { S: 'sky', T: 'star-stair', B: 'balustrade', g: 'grass' },
  ground: ['SSTTSS', 'SSTTSS', 'BBggBB', 'gggggg', 'gggggg'],
  player: { x: 0, y: 4, facing: 'up' },
  starrySky: 2,
  secretPath: { x: 2, y: 2 },
  exits: [{ to: 'secret', x: 2, y: 0, width: 2, height: 1, arrive: { x: 2, y: 1 } }],
};

describe('the crumpled letter', () => {
  const mesh = createPaperMesh(0.75, 6, 8);

  it('is a grid of points, each with a flat, creased and crumpled place', () => {
    const points = 7 * 9;
    expect(mesh.uv).toHaveLength(points * 2);
    expect(mesh.flat).toHaveLength(points * 3);
    expect(mesh.ball).toHaveLength(points * 3);
    expect(mesh.creased).toHaveLength(points * 3);
    expect(mesh.triangles).toHaveLength(6 * 8 * 6);
    expect(Math.max(...mesh.delay)).toBeLessThanOrEqual(MAX_DELAY);
    // The same crumple every time.
    expect(createPaperMesh(0.75, 6, 8).ball).toEqual(mesh.ball);
  });

  it('is a small ball when closed, and the flat sheet facing her when open', () => {
    const out = new Float32Array(mesh.flat.length);
    posePaper(mesh, 0, { y: 0, x: 0 }, out);
    let widest = 0;
    for (let i = 0; i < out.length; i += 3) widest = Math.max(widest, Math.abs(out[i]!));
    expect(widest).toBeLessThan(0.3);
    posePaper(mesh, 1, unfoldSpin(5, 1, 2.1), out);
    for (let i = 0; i < out.length; i++) expect(out[i]).toBeCloseTo(mesh.flat[i]!, 4);
  });

  it('turns to face the front as it opens, so the writing is never backwards', () => {
    for (const tumbled of [0.3, 1.4, 2.1, 3.9]) {
      const end = unfoldSpin(9, 1, tumbled);
      expect(Math.cos(end.y)).toBeCloseTo(1, 6);
      expect(end.x).toBeCloseTo(0, 6);
      // It starts from wherever the tumbling left it.
      const start = unfoldSpin(tumbled, 0, tumbled);
      expect(unfoldSpin(tumbled, 0.0001, tumbled).y).toBeCloseTo(start.y, 2);
    }
  });

  it('is evenly lit when flat, and shaded in facets when creased', () => {
    const out = new Float32Array(mesh.flat.length);
    const shades = new Float32Array(mesh.triangles.length / 3);
    shadeTriangles(mesh, mesh.flat, creaseContrast(1), shades);
    for (const shade of shades) expect(shade).toBeCloseTo(1, 5);
    posePaper(mesh, 0.25, { y: 0, x: 0 }, out);
    shadeTriangles(mesh, out, creaseContrast(0.25), shades);
    expect(Math.max(...shades) - Math.min(...shades)).toBeGreaterThan(0.1);
    expect(creaseContrast(0)).toBeGreaterThan(creaseContrast(0.5));
  });
});

describe('the handwritten letter in content', () => {
  const scope = { folder: 'content/locations/11-anniversary', characterIds: characters };

  it('reads its pages (images) and the words on the envelope', () => {
    const list: ContentIssue[] = [];
    const letter = parseLetter(
      {
        handwritten: { envelope: 'For you', pages: ['photos/page-1.jpg', 'photos/page-2.png'] },
      },
      new IssueList('letter.json', list),
      scope,
    );
    expect(letter.handwritten).toEqual({
      envelope: 'For you',
      pages: [
        'content/locations/11-anniversary/photos/page-1.jpg',
        'content/locations/11-anniversary/photos/page-2.png',
      ],
    });
    expect(messages(list).filter((message) => message.includes('handwritten'))).toEqual([]);
  });

  it('can be in the secret ending instead', () => {
    const list: ContentIssue[] = [];
    const secrets = parseSecrets(
      {
        stars: STAR_IDS.map((id) => ({ id, message: 'x' })),
        nextChapter: {
          title: 'T',
          pages: ['p'],
          photos: [],
          closing: ['a', 'b'],
          handwritten: { pages: ['letter.webp'] },
        },
      },
      new IssueList('secrets.json', list),
      { folder: 'content/secrets', characterIds: characters },
    );
    expect(secrets.nextChapter.handwritten?.pages).toEqual(['content/secrets/letter.webp']);
    expect(messages(list)).toEqual([]);
  });

  it('turns away a PDF with a way to fix it', () => {
    const list: ContentIssue[] = [];
    checkPhotoFile('content/letter.pdf', new Map(), new IssueList('letter.json', list), 'pages[0]');
    expect(list).toHaveLength(1);
    expect(list[0]!.message).toContain('Save each page as a JPG or PNG image');
  });

  // Placeholders or the real scans: these tests must keep passing once it's personal.
  it('gives the real letter its pages', async () => {
    const letter = await readPublicJson('content/locations/11-anniversary/letter.json');
    const pages = (letter as { handwritten: { pages: unknown[] } }).handwritten.pages;
    expect(pages.length).toBeGreaterThan(0);
    for (const page of pages) expect(typeof page === 'string' && page.trim() !== '').toBe(true);
  });
});

describe('hidden stars on maps', () => {
  it('reads stars on tiles she can walk on', () => {
    const { map, list } = parse({
      ...garden,
      stars: [{ id: 'star-1', x: 1, y: 3 }],
    });
    expect(map?.stars).toEqual([{ id: 'star-1', x: 1, y: 3 }]);
    expect(messages(list)).toEqual([]);
  });

  it("leaves out a star that couldn't be found, and a star placed twice", () => {
    const { map, list } = parse({
      ...garden,
      stars: [
        { id: 'star-1', x: 0, y: 0 },
        { id: 'star-2', x: 1, y: 3 },
        { id: 'star-2', x: 4, y: 4 },
      ],
    });
    expect(map?.stars.map((star) => star.id)).toEqual(['star-2']);
    expect(messages(list)).toEqual([
      `error stars[0]: The star "star-1" is at (0, 0), which isn't a tile she can walk on, so it could never be found.`,
      'error stars[2]: The star "star-2" is on this map twice.',
    ]);
  });

  it('brightens only when she is close, and is found when she steps on it', () => {
    expect(starNearness(NOTICE_RADIUS + 1)).toBe(0);
    expect(starNearness(NOTICE_RADIUS * 0.75)).toBeGreaterThan(0);
    expect(starNearness(NOTICE_RADIUS * 0.75)).toBeLessThan(0.5);
    expect(starNearness(FOUND_RADIUS)).toBe(1);
    expect(NOTICE_RADIUS).toBeGreaterThanOrEqual(3 * 16);
  });

  it('puts one star in each of five chapters, all reachable', async () => {
    const placed: string[] = [];
    for (const chapter of CHAPTERS) {
      const map = await realMap(chapter.map!);
      for (const star of map.stars) placed.push(star.id);
      expect(findUnreachable(map).filter((problem) => problem.path.startsWith('stars'))).toEqual(
        [],
      );
    }
    expect(placed.sort()).toEqual(STAR_IDS);
    expect(STAR_COUNT).toBe(5);
  });

  it('has a message for every star in secrets.json', async () => {
    const secrets = (await readPublicJson('content/secrets/secrets.json')) as {
      stars: { id: string; message: unknown }[];
    };
    expect(secrets.stars.map((star) => star.id)).toEqual(STAR_IDS);
    for (const star of secrets.stars) {
      expect(typeof star.message === 'string' && star.message.trim() !== '').toBe(true);
    }
  });

  it('warns about a star that is on no map, and a star with no message', async () => {
    const secrets = (await readPublicJson('content/secrets/secrets.json')) as {
      stars: { id: string; message: string }[];
    };
    const changed = {
      ...secrets,
      stars: [...secrets.stars.slice(0, 4), { id: 'star-6', message: 'x' }],
    };
    const report = await validateContent(
      withChanges({ 'content/secrets/secrets.json': JSON.stringify(changed) }),
    );
    expect(messages(report.issues)).toEqual([
      expect.stringContaining('stars[4]: The star "star-6" isn\'t on any chapter\'s map'),
      expect.stringContaining('has a star "star-5" with no message here'),
    ]);
  });
});

describe('the secret path in a map', () => {
  it('reads the gate and the stair, and lets the stair through the sky', () => {
    const { map, list } = parse(garden);
    expect(map?.secretPath).toEqual({ x: 2, y: 2 });
    expect(messages(list)).toEqual([]);
  });

  it('needs the gate and the whole stair to be walkable', () => {
    const { map, list } = parse({
      ...garden,
      ground: ['SSTTSS', 'SSSTSS', 'BBggBB', 'gggggg', 'gggggg'],
    });
    expect(map?.secretPath).toBeUndefined();
    expect(messages(list)).toContain(
      `error secretPath: The secret path's gate (row 2) and its stair up to the top of the map must be tiles she can walk on (such as "star-stair"); row 1 isn't.`,
    );
  });

  it('warns when the stair leads nowhere', () => {
    const { list } = parse({ ...garden, exits: [] });
    expect(messages(list)).toContain(
      'warning secretPath: The secret path leads nowhere: add an exit with "to": "secret" at the top of its stair.',
    );
  });

  it('keeps any other walkable tile out of the sky', () => {
    const { list } = parse({
      ...garden,
      ground: ['SSTTgS', 'SSTTSS', 'BBggBB', 'gggggg', 'gggggg'],
    });
    expect(messages(list).some((message) => message.includes('starrySky'))).toBe(true);
  });

  it('has its gate in the garden balustrade, with the stair, its exit, a kitten and a photo', async () => {
    const map = await realMap('anniversary');
    const path = map.secretPath!;
    expect(path).toEqual({ x: 18, y: 8 });
    const stair = tileIndex('garden', 'star-stair');
    for (let y = 0; y < path.y; y++) {
      expect(map.tiles[y]![path.x]).toBe(stair);
      expect(map.tiles[y]![path.x + 1]).toBe(stair);
    }
    expect(solidTileIndices('garden').has(map.tiles[path.y]![path.x]!)).toBe(false);
    expect(map.pets).toEqual([{ kind: 'kitten', x: 40, y: 19, interaction: 'kitten' }]);
    expect(map.props.find((prop) => prop.kind === 'tucked-photo')?.interaction).toBe(
      'tucked-photo',
    );
    const ids = placedInteractions(map);
    for (const id of ['kitten', 'tucked-photo', 'old-gate']) expect(ids.has(id)).toBe(true);
    // Coming back down, she arrives at the top of the stair.
    expect(startPosition(map, { via: 'secret' })).toMatchObject({ facing: 'down' });
  });
});

describe('the gate, the stair and the secret art', () => {
  it('draws the gate shut and open, with five star hollows on its arch', () => {
    const shut = paintSecretGate(false);
    const open = paintSecretGate(true);
    expect([shut.width, shut.height]).toEqual([GATE_ART.width, GATE_ART.height]);
    expect(GATE_SOCKETS).toHaveLength(5);
    for (const [x, y] of GATE_SOCKETS) {
      expect(x).toBeLessThan(GATE_ART.width);
      expect(y).toBeLessThan(GATE_ART.height);
    }
    let differences = 0;
    for (let y = 0; y < shut.height; y++) {
      for (let x = 0; x < shut.width; x++) if (shut.get(x, y) !== open.get(x, y)) differences++;
    }
    expect(differences).toBeGreaterThan(40);
  });

  it('paints every new prop, decal and tile', () => {
    for (const kind of [
      'stargazing-bench',
      'telescope',
      'book-stand',
      'folded-note',
      'tucked-photo',
    ] as const) {
      expect(PROP_PAINTERS[kind], kind).toBeDefined();
      expect(PROP_SPECS[kind]).toBeDefined();
    }
    expect(DECAL_PAINTERS['star-stair']().height).toBe(64);
    expect(paintStarStair().width).toBe(32);
    const tiles = paintGardenTileset(16);
    expect(tiles.width).toBe(16 * 14);
    expect(paintHiddenStar().width).toBe(11);
  });

  it('carves the initials into the tree (the map chooses them)', () => {
    const lettering = PROP_SPECS['carved-tree'].lettering!;
    expect(textWidth(lettering.text[0]!)).toBeLessThanOrEqual(lettering.width);
    expect(textWidth('A+B')).toBeLessThanOrEqual(lettering.width);
    expect(paintCarvedTree(['A+B']).width).toBe(48);
  });

  it('draws the kitten in four frames', () => {
    const sheet = paintKittenSheet();
    expect(sheet.width).toBe(KITTEN_FRAME.width * KITTEN_FRAMES);
    expect(sheet.height).toBe(KITTEN_FRAME.height);
  });
});

describe('the kitten', () => {
  it('keeps a little behind her, on the side she came from', () => {
    expect(followPoint({ x: 100, y: 100 }, 'up')).toEqual({ x: 100, y: 100 + FOLLOW_GAP - 4 });
    expect(followPoint({ x: 100, y: 100 }, 'right')).toEqual({ x: 100 - FOLLOW_GAP, y: 100 });
  });

  it('reads pets on maps', () => {
    const { map, list } = parse({
      ...garden,
      pets: [
        { kind: 'kitten', x: 0, y: 4, interaction: 'kitten' },
        { kind: 'puppy', x: 1, y: 4 },
      ],
    });
    expect(map?.pets).toEqual([{ kind: 'kitten', x: 0, y: 4, interaction: 'kitten' }]);
    expect(messages(list)[0]).toContain('"puppy" is not one of: kitten');
  });
});

describe('the save, version 4', () => {
  it('upgrades a version 3 save: the secret path not yet revealed', () => {
    const version3 = { ...emptySave('mvrc'), version: 3, stars: ['star-1'] } as Record<
      string,
      unknown
    >;
    delete version3.secretPath;
    const migrated = migrateSave(version3);
    expect(migrated).toMatchObject({ ok: true, from: 3 });
    const { save, problems } = sanitizeSave(migrated.save, 'mvrc');
    expect(problems).toEqual([]);
    expect(save.version).toBe(SAVE_VERSION);
    expect(SAVE_VERSION).toBe(4);
    expect(save.secretPath).toBe(false);
    expect(save.stars).toEqual(['star-1']);
  });

  it('keeps the secret path open once revealed', () => {
    const { save } = sanitizeSave({ ...emptySave('mvrc'), secretPath: true }, 'mvrc');
    expect(save.secretPath).toBe(true);
    expect(sanitizeSave({ ...emptySave('mvrc'), secretPath: 'yes' }, 'mvrc').save.secretPath).toBe(
      false,
    );
  });
});

describe('the rules of the secret', () => {
  it('finds each star once', () => {
    const first = collectStar(emptySave('mvrc'), 'star-2');
    expect(first.isNew).toBe(true);
    expect(first.save.stars).toEqual(['star-2']);
    const again = collectStar(first.save, 'star-2');
    expect(again.isNew).toBe(false);
    expect(again.save).toBe(first.save);
  });

  it('is ready once every star is found and the main ending seen, and only once', () => {
    let save = emptySave('mvrc');
    for (const id of STAR_IDS.slice(0, 4)) save = collectStar(save, id).save;
    expect(allStarsFound(save, STAR_IDS)).toBe(false);
    save = collectStar(save, 'star-5').save;
    expect(allStarsFound(save, STAR_IDS)).toBe(true);
    // Not before the ending.
    expect(secretPathReady(save, STAR_IDS)).toBe(false);
    save = seeMainEnding(save, anniversary);
    expect(secretPathReady(save, STAR_IDS)).toBe(true);
    save = openSecretPath(save);
    expect(save.secretPath).toBe(true);
    expect(secretPathReady(save, STAR_IDS)).toBe(false);
    expect(openSecretPath(save)).toBe(save);
    expect(allStarsFound(save, [])).toBe(false);
  });

  it('remembers the secret ending', () => {
    const save = seeSecretEnding(emptySave('mvrc'));
    expect(save.endings).toEqual({ main: false, secret: true });
    expect(seeSecretEnding(save)).toBe(save);
  });

  it("doesn't need any of it to finish the game", async () => {
    // Every chapter's required interactions, then the ending: no stars at all.
    let save = emptySave('mvrc');
    for (const chapter of CHAPTERS) {
      save = arrive(save, chapter, { x: 0, y: 0, facing: 'down' }).save;
      const list: ContentIssue[] = [];
      const content = parseLocation(
        await readPublicJson(`${chapter.folder}/content.json`),
        new IssueList('content.json', list),
        { folder: chapter.folder, characterIds: characters },
        { id: chapter.id, chapter: chapter.chapter! },
      );
      const required = content.interactions.filter((item) => item.required).map((item) => item.id);
      for (const id of required)
        save = recordInteraction(save, chapter, content, required, id).save;
    }
    save = seeMainEnding(save, anniversary);
    expect(save.completedChapters).toEqual(CHAPTERS.map((chapter) => chapter.id));
    expect(save.stars).toEqual([]);
    expect(save.endings).toEqual({ main: true, secret: false });
  });
});

describe('the secret place', () => {
  it('is reached from the garden, and leads back to it', () => {
    expect(LOCATIONS).toContain(NEXT_CHAPTER);
    expect(NEXT_CHAPTER.secret).toBe(true);
    expect(NEXT_CHAPTER.chapter).toBeUndefined();
    expect(secretPlace(anniversary)).toBe(NEXT_CHAPTER);
    expect(secretPlace(CHAPTERS[0]!)).toBeUndefined();
    expect(previousChapter(NEXT_CHAPTER)).toBe(anniversary);
    expect(nextChapter(NEXT_CHAPTER)).toBeUndefined();
    expect(inStory(NEXT_CHAPTER)).toBe(true);
    expect(inStory(findLocation('sandbox')!)).toBe(false);
  });

  it('arrives the right way round on every walk between places', () => {
    expect(arrivalVia(CHAPTERS[0]!, 'next')).toBe('previous');
    expect(arrivalVia(CHAPTERS[1]!, 'previous')).toBe('next');
    expect(arrivalVia(anniversary, 'secret')).toBe('previous');
    expect(arrivalVia(NEXT_CHAPTER, 'previous')).toBe('secret');
  });

  it('is remembered as visited, but continuing goes back to the garden', () => {
    let save = arrive(emptySave('mvrc'), anniversary, { x: 1, y: 1, facing: 'up' }).save;
    const { save: after, firstVisit } = arrive(save, NEXT_CHAPTER, { x: 5, y: 5, facing: 'up' });
    expect(firstVisit).toBe(true);
    expect(after.visited).toContain('next-chapter');
    expect(after.location).toBe('anniversary');
    save = storePosition(after, NEXT_CHAPTER, { x: 9, y: 9, facing: 'up' });
    expect(save.position).toEqual({ x: 1, y: 1, facing: 'up' });
    expect(arrive(save, NEXT_CHAPTER, { x: 5, y: 5, facing: 'up' }).firstVisit).toBe(false);
  });

  it('has a hilltop under the stars: a bench, the telescope, the book and five stars', async () => {
    const map = await realMap('next-chapter');
    expect(findUnreachable(map)).toEqual([]);
    expect(map.starrySky).toBe(9);
    for (const kind of ['stargazing-bench', 'telescope', 'book-stand', 'folded-note']) {
      expect(
        map.props.some((prop) => prop.kind === kind),
        kind,
      ).toBe(true);
    }
    for (let n = 1; n <= 5; n++) {
      const star = map.spots[`constellation-${n}`]!;
      expect(star.y).toBeLessThan(map.starrySky!);
    }
    const bench = map.props.find((prop) => prop.kind === 'stargazing-bench')!;
    expect(map.spots['sit-her']).toEqual({ x: bench.x, y: bench.y - 1, facing: 'up' });
    expect(map.spots['sit-him']).toEqual({ x: bench.x + 1, y: bench.y - 1, facing: 'up' });
    expect(map.exits.map((exit) => exit.to)).toEqual(['previous']);
    expect(map.characters.map((character) => character.character)).toEqual(['him']);
    expect(startPosition(map, { via: 'previous' }).facing).toBe('up');
  });

  it('has content for everything on its map', async () => {
    const list: ContentIssue[] = [];
    const issues = new IssueList('content/secrets/content.json', list);
    const content = parseLocation(
      await readPublicJson('content/secrets/content.json'),
      issues,
      { folder: 'content/secrets', characterIds: characters },
      { id: 'next-chapter' },
    );
    expect(messages(list)).toEqual([]);
    const map = await realMap('next-chapter');
    checkMapReferences(map, content, issues, new IssueList('maps/next-chapter.json', list));
    expect(messages(list)).toEqual([]);
    const book = content.interactions.find((item) => item.id === 'open-book')!;
    expect(book.visits).toEqual([[{ type: 'secret-ending' }]]);
    const telescope = content.interactions.find((item) => item.id === 'telescope')!;
    expect(telescope.visits[0]![0]).toMatchObject({ type: 'telescope' });
    const companion = content.interactions.find((item) => item.id === 'companion')!;
    expect(companion.visits.length).toBeGreaterThan(0);
  });

  it('reads the secret ending and telescope steps, and plays them through their presenters', async () => {
    const list: ContentIssue[] = [];
    const content = parseLocation(
      {
        id: 'next-chapter',
        displayName: 'X',
        interactions: [
          { id: 'a', steps: [{ type: 'secret-ending' }, { type: 'telescope' }] },
          { id: 'b', steps: [{ type: 'secret-ending', pages: ['no'] }] },
        ],
      },
      new IssueList('content.json', list),
      { folder: 'content/secrets', characterIds: characters },
      { id: 'next-chapter' },
    );
    expect(content.interactions[0]!.visits[0]).toEqual([
      { type: 'secret-ending' },
      { type: 'telescope' },
    ]);
    expect(messages(list)[0]).toContain('pages');

    const played: string[] = [];
    const shown: string[] = [];
    const handlers = createActionHandlers(
      {
        dialogue: {
          show: (options) => {
            shown.push(options.lines[0]!.text);
            return Promise.resolve();
          },
        } as DialoguePresenter,
        photos: {} as PhotoPresenter,
        secretEnding: {
          play: () => {
            played.push('secret');
            return Promise.resolve();
          },
        },
        telescope: {
          show: (action) => {
            played.push(`telescope ${action.caption}`);
            return Promise.resolve();
          },
        },
      },
      {},
    );
    const context = {} as never;
    await handlers['secret-ending']({ type: 'secret-ending' }, context);
    await handlers.telescope({ type: 'telescope', caption: 'hi' }, context);
    expect(played).toEqual(['secret', 'telescope hi']);
    // Without a telescope, just its caption.
    const bare = createActionHandlers(
      {
        dialogue: {
          show: (options) => {
            shown.push(options.lines[0]!.text);
            return Promise.resolve();
          },
        } as DialoguePresenter,
        photos: {} as PhotoPresenter,
      },
      {},
    );
    await bare.telescope({ type: 'telescope', caption: 'only words' }, context);
    expect(shown).toEqual(['only words']);
  });

  it('shows a heart of ten stars through the telescope', () => {
    const stars = heartConstellation();
    expect(stars).toHaveLength(10);
    for (const star of stars) {
      expect(star.x).toBeGreaterThan(5);
      expect(star.x).toBeLessThan(95);
      expect(star.y).toBeGreaterThan(5);
      expect(star.y).toBeLessThan(95);
    }
    // Symmetric about the middle, pointing down.
    const xs = stars.map((star) => star.x - 50).sort((a, b) => a - b);
    expect(xs[0]).toBeCloseTo(-xs[xs.length - 1]!, 1);
    const bottom = stars.reduce((low, star) => (star.y > low.y ? star : low));
    expect(bottom.x).toBeCloseTo(50, 1);
  });

  it('validates the real content with no warnings', async () => {
    const report = await validateContent(publicSource);
    expect(messages(report.issues)).toEqual([]);
    expect(report.locations.find((location) => location.id === 'next-chapter')).toMatchObject({
      displayName: 'The Next Chapter',
      hasMap: true,
      required: 0,
    });
  });
});
