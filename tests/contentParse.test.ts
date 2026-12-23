import { describe, expect, it } from 'vitest';
import { DEFAULT_CHARACTERS } from '../src/game/config/characters';
import { IssueList, type ContentIssue } from '../src/game/content/issues';
import { buildMemories } from '../src/game/content/memories';
import { parseCharacters } from '../src/game/content/parseCharacters';
import { parseLocation } from '../src/game/content/parseLocation';
import { parseGameConfig, parseLetter, parseSecrets } from '../src/game/content/parseSpecial';
import {
  findPlaceholders,
  folderOf,
  isPlaceholderLabel,
  resolveContentPath,
} from '../src/game/content/paths';
import { closest, parseJson, readObject } from '../src/game/content/read';
import { toInteractionDefinition } from '../src/game/content/toInteraction';
import { DEFAULT_GAME_CONFIG, type InteractionContent } from '../src/game/content/types';

function collect(file = 'test.json'): { issues: IssueList; list: ContentIssue[] } {
  const list: ContentIssue[] = [];
  return { issues: new IssueList(file, list), list };
}

const messages = (list: readonly ContentIssue[]): string[] =>
  list.map((issue) => `${issue.level} ${issue.path}: ${issue.message}`);

const scope = { folder: 'content/locations/01-mvrc', characterIds: ['her', 'him'] };
const expected = { id: 'mvrc', chapter: 1 };

function location(interactions: unknown[], extra: Record<string, unknown> = {}): unknown {
  return { id: 'mvrc', chapter: 1, displayName: 'Club', intro: ['Hi'], interactions, ...extra };
}

describe('reading helpers', () => {
  it('reports JSON syntax errors in plain language', () => {
    const { issues, list } = collect();
    expect(parseJson('{ "a": 1, }', issues)).toBeUndefined();
    expect(list[0]?.message).toMatch(/not valid JSON .*comma/);
  });

  it('warns about unknown fields with a suggestion, and ignores "_" notes', () => {
    const { issues, list } = collect();
    readObject({ captoin: 'x', _note: 'hello', src: 'a' }, { issues, path: 'p' }, [
      'src',
      'caption',
    ]);
    expect(messages(list)).toEqual([
      'warning p.captoin: Unknown field "captoin" is ignored. Did you mean "caption"?',
    ]);
  });

  it('suggests only close matches', () => {
    expect(closest('hm', ['her', 'him'])).toBe('him');
    expect(closest('photso', ['photos', 'dialogue'])).toBe('photos');
    expect(closest('grandma', ['her', 'him'])).toBeUndefined();
  });
});

describe('content paths', () => {
  it('resolves photo paths relative to the content file folder', () => {
    expect(resolveContentPath('photos/a.jpg', 'content/locations/01-mvrc')).toEqual({
      ok: true,
      path: 'content/locations/01-mvrc/photos/a.jpg',
    });
    expect(resolveContentPath('./photos/../photos/b.png', 'content/x')).toEqual({
      ok: true,
      path: 'content/x/photos/b.png',
    });
  });

  it('treats a leading slash as the public/ folder', () => {
    expect(resolveContentPath('/content/shared/us.jpg', 'content/x')).toEqual({
      ok: true,
      path: 'content/shared/us.jpg',
    });
  });

  it('leaves placeholders and full URLs alone', () => {
    expect(resolveContentPath('[INSERT PHOTO]', 'content/x')).toEqual({
      ok: true,
      path: '[INSERT PHOTO]',
    });
    expect(resolveContentPath('https://example.com/a.jpg', 'content/x')).toEqual({
      ok: true,
      path: 'https://example.com/a.jpg',
    });
  });

  it('rejects backslashes and paths that leave public/', () => {
    expect(resolveContentPath('photos\\a.jpg', 'content/x').ok).toBe(false);
    expect(resolveContentPath('../../../secret.jpg', 'content/x').ok).toBe(false);
  });

  it('finds placeholders', () => {
    expect(isPlaceholderLabel(' [INSERT PHOTO] ')).toBe(true);
    expect(isPlaceholderLabel('photos/a.jpg')).toBe(false);
    expect(findPlaceholders('Hi [INSERT NAME], see [INSERT PLACE].')).toHaveLength(2);
    expect(folderOf('content/a/b.json')).toBe('content/a');
  });
});

describe('characters.json', () => {
  it('reads names, looks and portraits', () => {
    const { issues, list } = collect('content/characters.json');
    const characters = parseCharacters(
      {
        her: {
          name: 'Alex',
          appearance: DEFAULT_CHARACTERS.her.appearance,
          portraits: { happy: 'portraits/her-happy.png' },
        },
        him: { name: 'Sam', appearance: DEFAULT_CHARACTERS.him.appearance },
        friend: { name: 'Friend', appearance: DEFAULT_CHARACTERS.him.appearance },
      },
      issues,
      'content',
    );
    expect(list).toEqual([]);
    expect(characters.her?.name).toBe('Alex');
    expect(characters.her?.portraits).toEqual({ happy: 'content/portraits/her-happy.png' });
    expect(characters.friend?.id).toBe('friend');
  });

  it('falls back to defaults for invalid values and missing characters', () => {
    const { issues, list } = collect('content/characters.json');
    const characters = parseCharacters(
      {
        her: {
          name: 'Alex',
          appearance: {
            ...DEFAULT_CHARACTERS.her.appearance,
            skin: 'peach',
            hair: { style: 'mohawk', color: '#000' },
          },
        },
      },
      issues,
      'content',
    );
    expect(characters.her?.appearance.skin).toBe(DEFAULT_CHARACTERS.her.appearance.skin);
    expect(characters.her?.appearance.hair).toEqual({ style: 'long', color: '#000' });
    expect(characters.him).toEqual(DEFAULT_CHARACTERS.him);
    expect(messages(list)).toEqual([
      'error her.appearance.skin: "peach" is not a color. Use a hex color like "#e98ea4".',
      'error her.appearance.hair.style: "mohawk" is not one of: long, bob, short, fluffy.',
      'error him: Missing the required character "him"; using defaults.',
    ]);
  });

  it('reads builds, outfits and the top under a jacket', () => {
    const { issues, list } = collect('content/characters.json');
    const look = (extra: object) => ({ ...DEFAULT_CHARACTERS.him.appearance, ...extra });
    const characters = parseCharacters(
      {
        her: {
          name: 'A',
          appearance: look({
            body: 'female',
            build: 'muscular',
            top: { style: 'jacket', color: '#c9433f', inner: '#ffffff' },
            bottom: { style: 'jeans', color: '#4f6fa6' },
            skates: '#ffffff',
            bag: '#3a3f4a',
          }),
        },
        him: {
          name: 'B',
          appearance: look({
            build: undefined,
            top: { style: 'hoodie', color: '#ee8fb1' },
            bottom: { style: 'joggers', color: '#2c2a31' },
          }),
        },
        friend: {
          name: 'C',
          appearance: look({
            build: 'huge',
            top: { style: 'jacket', color: '#c9433f', inner: 'white' },
            skates: 'silver',
            bag: 'navy',
          }),
        },
      },
      issues,
      'content',
    );
    expect(characters.her?.appearance.top).toEqual({
      style: 'jacket',
      color: '#c9433f',
      inner: '#ffffff',
    });
    expect(characters.her?.appearance.bottom.style).toBe('jeans');
    expect(characters.him?.appearance.build).toBe('regular');
    expect(characters.him?.appearance.top).toEqual({ style: 'hoodie', color: '#ee8fb1' });
    expect(characters.friend?.appearance.build).toBe('regular');
    expect(characters.friend?.appearance.top).toEqual({ style: 'jacket', color: '#c9433f' });
    // Skates are optional: a color, or (without one) the default for the body.
    expect(characters.her?.appearance.skates).toBe('#ffffff');
    expect(characters.friend?.appearance.skates).toBeUndefined();
    // So is a backpack.
    expect(characters.her?.appearance.bag).toBe('#3a3f4a');
    expect(characters.him?.appearance.bag).toBeUndefined();
    expect(characters.friend?.appearance.bag).toBeUndefined();
    expect(messages(list)).toEqual([
      'warning her.appearance.build: The muscular build is drawn for the male body only; this character is drawn as usual.',
      'error friend.appearance.build: "huge" is not one of: regular, muscular.',
      'error friend.appearance.top.inner: "white" is not a color. Use a hex color like "#e98ea4".',
      'error friend.appearance.skates: "silver" is not a color. Use a hex color like "#e98ea4".',
      'error friend.appearance.bag: "navy" is not a color. Use a hex color like "#e98ea4".',
    ]);
  });

  it('uses the defaults silently when the file could not be read', () => {
    const { issues, list } = collect();
    expect(parseCharacters(undefined, issues, 'content')).toEqual(DEFAULT_CHARACTERS);
    expect(list).toEqual([]);
  });
});

describe('location content.json', () => {
  it('reads steps, visits, memories and photos', () => {
    const { issues, list } = collect();
    const content = parseLocation(
      location([
        {
          id: 'tennis-racket',
          type: 'memory',
          title: 'First game',
          date: 'Spring',
          steps: [
            {
              type: 'dialogue',
              speaker: 'him',
              expression: 'happy',
              pages: ['One', { text: 'Two', speaker: 'her' }],
            },
            { type: 'photos', photos: [{ src: 'photos/a.jpg', caption: 'Us' }] },
          ],
        },
        {
          id: 'bench',
          visits: [[{ type: 'effect', effect: 'shake' }], [{ type: 'dialogue', pages: ['Again'] }]],
        },
      ]),
      issues,
      scope,
      expected,
    );
    expect(list).toEqual([]);
    expect(content.displayName).toBe('Club');
    const [memory, bench] = content.interactions;
    expect(memory?.type).toBe('memory');
    // A memory's photos are titled and dated after the memory.
    expect(memory?.visits[0]?.[1]).toEqual({
      type: 'photos',
      title: 'First game',
      date: 'Spring',
      photos: [{ src: 'content/locations/01-mvrc/photos/a.jpg', caption: 'Us' }],
    });
    expect(bench?.type).toBe('object');
    expect(bench?.visits).toHaveLength(2);
  });

  it('skips invalid interactions and steps but keeps the rest', () => {
    const { issues, list } = collect();
    const content = parseLocation(
      location([
        {
          id: 'ok',
          steps: [
            { type: 'dialog', pages: ['x'] },
            { type: 'dialogue', pages: ['kept'] },
          ],
        },
        { id: 'ok', steps: [{ type: 'dialogue', pages: ['duplicate'] }] },
        { id: 'Bad Id', steps: [{ type: 'dialogue', pages: ['x'] }] },
        { id: 'empty', steps: [] },
        { steps: [{ type: 'dialogue', pages: ['no id'] }] },
      ]),
      issues,
      scope,
      expected,
    );
    expect(content.interactions.map((interaction) => interaction.id)).toEqual(['ok']);
    expect(content.interactions[0]?.visits[0]).toEqual([{ type: 'dialogue', pages: ['kept'] }]);
    expect(messages(list)).toEqual([
      'error interactions[0].steps[0].type: "dialog" is not one of: dialogue, photos, effect, minigame, companion, walk, spot, fireworks, sit, gallery, light-the-way, memories, ending, secret-ending, telescope. Did you mean "dialogue"?',
      'error interactions[1]: Duplicate interaction id "ok"; this one is skipped.',
      'error interactions[2].id: Id "Bad Id" should use lowercase letters, digits and dashes (like "tennis-racket").',
      'error interactions[3]: Interaction "empty" has no usable steps, so it is skipped.',
      'error interactions[4].id: Missing "id".',
    ]);
  });

  it('reads minigame steps', () => {
    const { issues, list } = collect();
    const content = parseLocation(
      location([
        {
          id: 'basket',
          steps: [
            { type: 'minigame', game: 'tennis' },
            { type: 'minigame', game: 'tennis', balls: 3 },
            { type: 'minigame', game: 'golf' },
            { type: 'minigame', game: 'tennis', balls: 99 },
            { type: 'minigame', game: 'skate-together' },
            { type: 'minigame', game: 'skate-together', laps: 2 },
            { type: 'minigame', game: 'skate-together', laps: 9 },
            { type: 'minigame', game: 'tennis', laps: 2 },
          ],
        },
      ]),
      issues,
      scope,
      expected,
    );
    expect(content.interactions[0]?.visits[0]).toEqual([
      { type: 'minigame', game: 'tennis' },
      { type: 'minigame', game: 'tennis', balls: 3 },
      { type: 'minigame', game: 'tennis' },
      { type: 'minigame', game: 'skate-together' },
      { type: 'minigame', game: 'skate-together', laps: 2 },
      { type: 'minigame', game: 'skate-together' },
      { type: 'minigame', game: 'tennis' },
    ]);
    expect(messages(list)).toEqual([
      'error interactions[0].steps[2].game: "golf" is not one of: tennis, skate-together, meal.',
      'error interactions[0].steps[3].balls: 99 is out of range (1 to 10).',
      'error interactions[0].steps[6].laps: 9 is out of range (1 to 3).',
      'warning interactions[0].steps[7].laps: "laps" is not used by the "tennis" game, so it is ignored.',
    ]);
  });

  it('reads companion and walk steps', () => {
    const { issues, list } = collect();
    const content = parseLocation(
      location([
        {
          id: 'him',
          steps: [
            { type: 'companion', action: 'follow' },
            { type: 'companion', action: 'stay' },
            { type: 'companion', action: 'dance' },
            { type: 'companion' },
            {
              type: 'walk',
              route: 'pond',
              speaker: 'him',
              expression: 'happy',
              pages: ['One', { text: 'Two', speaker: 'her' }],
            },
            { type: 'walk', route: 'pond', pages: [] },
            { type: 'walk', pages: ['No route'] },
            { type: 'walk', route: 'pond', pages: ['x'], speed: 3 },
          ],
        },
      ]),
      issues,
      scope,
      expected,
    );
    expect(content.interactions[0]?.visits[0]).toEqual([
      { type: 'companion', action: 'follow' },
      { type: 'companion', action: 'stay' },
      {
        type: 'walk',
        route: 'pond',
        speaker: 'him',
        expression: 'happy',
        pages: ['One', { text: 'Two', speaker: 'her' }],
      },
      { type: 'walk', route: 'pond', pages: ['x'] },
    ]);
    expect(messages(list)).toEqual([
      'error interactions[0].steps[2].action: "dance" is not one of: follow, stay.',
      'error interactions[0].steps[3].action: Missing "action".',
      'error interactions[0].steps[5]: This walk has no pages, so it is skipped.',
      'error interactions[0].steps[6].route: Missing "route".',
      'warning interactions[0].steps[7].speed: Unknown field "speed" is ignored.',
    ]);
  });

  it('requires memories unless they say otherwise', () => {
    const { issues, list } = collect();
    const content = parseLocation(
      location([
        { id: 'a', type: 'memory', title: 'A', steps: [{ type: 'effect', effect: 'shake' }] },
        {
          id: 'b',
          type: 'memory',
          title: 'B',
          required: false,
          steps: [{ type: 'effect', effect: 'shake' }],
        },
        { id: 'c', required: true, steps: [{ type: 'effect', effect: 'shake' }] },
        { id: 'd', steps: [{ type: 'effect', effect: 'shake' }] },
        { id: 'e', required: 'yes', steps: [{ type: 'effect', effect: 'shake' }] },
      ]),
      issues,
      scope,
      expected,
    );
    expect(content.interactions.map((interaction) => interaction.required)).toEqual([
      true,
      false,
      true,
      false,
      false,
    ]);
    expect(messages(list)).toEqual([
      'error interactions[4].required: Expected true or false (without quotes), found text.',
    ]);
  });

  it('checks the id and chapter against the folder', () => {
    const { issues, list } = collect();
    parseLocation(location([], { id: 'zoo', chapter: 5 }), issues, scope, expected);
    expect(messages(list)).toEqual([
      'error id: This file belongs to "mvrc", but its id says "zoo".',
      'error chapter: This is chapter 1; the file says 5.',
    ]);
  });

  it('hints at speaker typos but allows any display name', () => {
    const { issues, list } = collect();
    const content = parseLocation(
      location([
        { id: 'a', steps: [{ type: 'dialogue', speaker: 'hm', pages: ['x'] }] },
        { id: 'b', steps: [{ type: 'dialogue', speaker: 'Receptionist', pages: ['y'] }] },
      ]),
      issues,
      scope,
      expected,
    );
    expect(content.interactions).toHaveLength(2);
    expect(messages(list)).toEqual([
      'warning interactions[0].steps[0].speaker: "hm" is not a character id, so it is shown as a plain name. Did you mean "him"?',
    ]);
  });

  it('returns safe empty content when the file is missing', () => {
    const { issues } = collect();
    const content = parseLocation(undefined, issues, scope, expected);
    expect(content.interactions).toEqual([]);
    expect(content.displayName).toMatch(/^\[INSERT/);
  });
});

describe('memories and interactions', () => {
  const { issues } = collect();
  const content = parseLocation(
    location([
      {
        id: 'racket',
        type: 'memory',
        title: 'T',
        steps: [
          { type: 'dialogue', pages: ['Line one', { text: 'Line two', speaker: 'her' }] },
          { type: 'photos', photos: [{ src: 'photos/a.jpg' }, { src: '[INSERT PHOTO]' }] },
        ],
      },
      { id: 'bench', steps: [{ type: 'dialogue', pages: ['Not a memory'] }] },
    ]),
    issues,
    scope,
    expected,
  );

  it('builds journal entries from memory interactions only', () => {
    expect(buildMemories(content)).toEqual([
      {
        key: 'mvrc/racket',
        id: 'racket',
        locationId: 'mvrc',
        chapter: 1,
        locationName: 'Club',
        title: 'T',
        photos: [{ src: 'content/locations/01-mvrc/photos/a.jpg' }, { src: '[INSERT PHOTO]' }],
        text: ['Line one', 'Line two'],
      },
    ]);
  });

  it('picks indicator icons from the interaction type', () => {
    const [memory, bench] = content.interactions as [InteractionContent, InteractionContent];
    expect(toInteractionDefinition(memory).icon).toBe('memory');
    expect(toInteractionDefinition(bench).icon).toBe('inspect');
    expect(toInteractionDefinition(bench, { isCharacter: true }).icon).toBe('talk');
    expect(toInteractionDefinition({ ...bench, icon: 'read' }, { from: ['up'] })).toMatchObject({
      icon: 'read',
      from: ['up'],
    });
  });
});

describe('game config, letter and secrets', () => {
  it('reads the title and date, with defaults', () => {
    const { issues, list } = collect();
    expect(parseGameConfig({ title: 'Ours', anniversaryDate: 'June' }, issues)).toEqual({
      title: 'Ours',
      anniversaryDate: 'June',
      credits: DEFAULT_GAME_CONFIG.credits,
    });
    expect(parseGameConfig({}, issues).title).toBe('Our Little World');
    expect(list.map((issue) => issue.path)).toEqual(['title', 'anniversaryDate']);
  });

  it('reads the credits, skipping broken sections', () => {
    const { issues, list } = collect();
    const config = parseGameConfig(
      {
        title: 'T',
        anniversaryDate: 'D',
        credits: [
          { heading: 'Made by', lines: ['Me'] },
          { heading: 'Thanks', lines: 'everyone' },
          { lines: ['No heading'] },
          { heading: 'Also', lines: ['A', 'B'] },
        ],
      },
      issues,
    );
    expect(config.credits).toEqual([
      { heading: 'Made by', lines: ['Me'] },
      { heading: 'Also', lines: ['A', 'B'] },
    ]);
    expect(list.map((issue) => issue.path)).toEqual(['credits[1].lines', 'credits[2].heading']);
    // An empty list is allowed: no personal credits.
    expect(
      parseGameConfig({ title: 'T', anniversaryDate: 'D', credits: [] }, issues).credits,
    ).toEqual([]);
  });

  it('reads the anniversary letter', () => {
    const { issues, list } = collect();
    const letter = parseLetter(
      {
        title: 'Happy 5 Years!',
        headline: 'H',
        letter: ['P1', 'P2'],
        photos: [{ src: 'photos/x.jpg' }],
        signature: 'S',
      },
      issues,
      { folder: 'content/locations/11-anniversary', characterIds: [] },
    );
    expect(list).toEqual([]);
    expect(letter.letter).toEqual(['P1', 'P2']);
    expect(letter.photos[0]?.src).toBe('content/locations/11-anniversary/photos/x.jpg');
  });

  it('reads the secrets and expects five unique stars', () => {
    const { issues, list } = collect();
    const secrets = parseSecrets(
      {
        stars: [
          { id: 'a', message: '1' },
          { id: 'a', message: '2' },
        ],
        nextChapter: { title: 'T', pages: ['p'], photos: [], closing: ['c'] },
      },
      issues,
      { folder: 'content/secrets', characterIds: [] },
    );
    expect(secrets.stars).toEqual([{ id: 'a', message: '1' }]);
    expect(secrets.nextChapter.pages).toEqual(['p']);
    expect(messages(list)).toEqual([
      'error stars[1]: Duplicate star id "a"; this one is skipped.',
      'warning stars: There should be 5 stars (one per year); found 1.',
    ]);
  });
});
