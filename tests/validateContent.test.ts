import { describe, expect, it } from 'vitest';
import type { ContentIssue } from '../src/game/content/issues';
import { loadCoreContent, loadLocationData } from '../src/game/content/loadContent';
import { CHAPTERS, SANDBOX } from '../src/game/content/locations';
import { buildMemories } from '../src/game/content/memories';
import { toInteractionDefinition } from '../src/game/content/toInteraction';
import { validateContent, type ContentSource } from '../src/game/content/validateContent';
import { publicSource, readPublicJson, withChanges } from './support/publicContent';

const messages = (issues: readonly ContentIssue[]): string[] =>
  issues.map((issue) => `${issue.level} ${issue.file} › ${issue.path}: ${issue.message}`);

const SANDBOX_FILE = 'content/sandbox/content.json';
const MVRC_FILE = 'content/locations/01-mvrc/content.json';

async function editedJson(
  path: string,
  edit: (json: Record<string, unknown>) => void,
): Promise<string> {
  const json = (await readPublicJson(path)) as Record<string, unknown>;
  edit(json);
  return JSON.stringify(json);
}

async function issuesOf(source: ContentSource): Promise<string[]> {
  return messages((await validateContent(source)).issues);
}

describe('the real content', () => {
  it('validates with no errors or warnings', async () => {
    const report = await validateContent(publicSource);
    expect(messages(report.issues)).toEqual([]);
    expect(report.locations.map((location) => location.chapter)).toEqual([
      1,
      2,
      3,
      4,
      5,
      6,
      7,
      8,
      9,
      10,
      11,
      undefined,
      undefined,
    ]);
    expect(report.locations.map((location) => location.id).slice(-2)).toEqual([
      'next-chapter',
      'sandbox',
    ]);
  });

  // Whether the placeholders are still there or filled in: this must pass either way.
  it('has a content folder for every chapter, and never counts the sandbox placeholders', async () => {
    const report = await validateContent(publicSource);
    for (const chapter of CHAPTERS) {
      expect(publicSource.files.has(`${chapter.folder}/content.json`)).toBe(true);
    }
    expect(report.placeholders.has(SANDBOX_FILE)).toBe(false);
  });

  it('counts the placeholders left in each personal file, and none once filled in', async () => {
    const config = 'content/game-config.json';
    const waiting = await validateContent(
      withChanges({
        [config]: JSON.stringify({ title: '[INSERT TITLE]', anniversaryDate: '[INSERT DATE]' }),
      }),
    );
    expect(waiting.placeholders.get(config)).toBe(2);
    const filled = await validateContent(
      withChanges({ [config]: JSON.stringify({ title: 'Ours', anniversaryDate: 'May 1' }) }),
    );
    expect(filled.placeholders.has(config)).toBe(false);
  });

  it('gives the sandbox a playable map and a memory with sample photos', async () => {
    const { characters } = await loadCoreContent(publicSource.read, []);
    const issues: ContentIssue[] = [];
    const data = await loadLocationData(publicSource.read, SANDBOX, characters, issues);
    expect(issues).toEqual([]);
    expect(data.map?.id).toBe('sandbox');
    const [memory] = buildMemories(data.content);
    expect(memory?.photos.map((photo) => photo.src)).toEqual([
      'content/sandbox/photos/sample-landscape.jpg',
      'content/sandbox/photos/sample-portrait.jpg',
      'content/sandbox/photos/sample-panorama.jpg',
      '[INSERT PHOTO]',
    ]);
    const him = data.content.interactions.find((interaction) => interaction.id === 'him');
    expect(toInteractionDefinition(him!, { isCharacter: true }).icon).toBe('talk');
  });
});

describe('edited content', () => {
  it('reaches the game without code changes', async () => {
    const source = withChanges({
      'content/game-config.json': JSON.stringify({ title: 'Our Story', anniversaryDate: 'Today' }),
      'content/characters.json': await editedJson('content/characters.json', (json) => {
        (json.her as Record<string, unknown>).name = 'Alex';
      }),
      [SANDBOX_FILE]: await editedJson(SANDBOX_FILE, (json) => {
        const [sign] = json.interactions as { steps: { pages: string[] }[] }[];
        sign!.steps[0]!.pages = ['Edited sign text'];
      }),
    });
    const issues: ContentIssue[] = [];
    const core = await loadCoreContent(source.read, issues);
    const data = await loadLocationData(source.read, SANDBOX, core.characters, issues);
    expect(issues).toEqual([]);
    expect(core.config.title).toBe('Our Story');
    expect(core.characters.her?.name).toBe('Alex');
    expect(data.content.interactions[0]?.visits[0]).toEqual([
      { type: 'dialogue', pages: ['Edited sign text'] },
    ]);
  });
});

describe('validation catches common mistakes', () => {
  it('JSON syntax errors', async () => {
    const issues = await issuesOf(withChanges({ [MVRC_FILE]: '{ "id": "mvrc", }' }));
    expect(issues[0]).toMatch(
      /^error content\/locations\/01-mvrc\/content.json › : This file is not valid JSON/,
    );
  });

  it('a missing chapter file', async () => {
    expect(await issuesOf(withChanges({ [MVRC_FILE]: undefined }))).toContain(
      `error ${MVRC_FILE} › : File not found: public/${MVRC_FILE}`,
    );
  });

  it('photos that are missing, mis-capitalized, HEIC or unused', async () => {
    const photos = (srcs: string[]): Promise<string> =>
      editedJson(MVRC_FILE, (json) => {
        const [memory] = json.interactions as { steps: { type: string; photos?: unknown }[] }[];
        memory!.steps[1]!.photos = srcs.map((src) => ({ src }));
      });
    const source = withChanges({
      [MVRC_FILE]: await photos([
        'photos/gone.jpg',
        'photos/us.jpg',
        'photos/beach.HEIC',
        'photos/court.jpg',
      ]),
      'content/locations/01-mvrc/photos/Us.JPG': 'x',
      'content/locations/01-mvrc/photos/court.jpg': 'x'.repeat(4 * 1024 * 1024),
      'content/locations/01-mvrc/photos/forgotten.png': 'x',
    });
    const at = `content/locations/01-mvrc/content.json › interactions › tennis-racket`;
    expect(await issuesOf(source)).toEqual([
      `error ${at} › photo 1: Photo not found: public/content/locations/01-mvrc/photos/gone.jpg`,
      `error ${at} › photo 2: Photo not found: "content/locations/01-mvrc/photos/us.jpg". The file is called "content/locations/01-mvrc/photos/Us.JPG"; capitalization must match exactly (the published site cares, even if your computer doesn't).`,
      `error ${at} › photo 3: "content/locations/01-mvrc/photos/beach.HEIC" is a HEIC photo (the iPhone format), which most browsers can't show. Export it as JPEG instead.`,
      `warning ${at} › photo 4: "content/locations/01-mvrc/photos/court.jpg" is 4.0 MB, which loads slowly on phones. Resizing to about 2000 pixels on the long side keeps it sharp and much smaller.`,
      'warning content/locations/01-mvrc/photos/Us.JPG › : This photo is not used by any content file yet.',
      'warning content/locations/01-mvrc/photos/forgotten.png › : This photo is not used by any content file yet.',
    ]);
  });

  it('a renamed chapter folder', async () => {
    const issues = await issuesOf(
      withChanges({ 'content/locations/01-tennis/content.json': '{}' }),
    );
    expect(issues).toHaveLength(1);
    expect(issues[0]).toMatch(
      /^warning content\/locations › content\/locations\/01-tennis: This folder is not a chapter folder/,
    );
  });

  it('broken links between the map and the content', async () => {
    const source = withChanges({
      [SANDBOX_FILE]: await editedJson(SANDBOX_FILE, (json) => {
        const interactions = json.interactions as { id: string }[];
        json.interactions = [
          ...interactions.filter((interaction) => interaction.id !== 'sandbox-rock'),
          { id: 'lost', steps: [{ type: 'effect', effect: 'sparkle' }] },
        ];
      }),
    });
    const map = (await readPublicJson('maps/sandbox.json')) as {
      props: { interaction?: string }[];
    };
    const rock = map.props.findIndex((prop) => prop.interaction === 'sandbox-rock');
    expect(await issuesOf(source)).toEqual([
      `error maps/sandbox.json › props[${rock}]: Uses interaction "sandbox-rock", but content/sandbox/content.json has no interaction with that id.`,
      'warning content/sandbox/content.json › interactions › lost: "lost" is not placed on the map (maps/sandbox.json), so it can\'t be found in the game.',
    ]);
  });

  it('a chapter with nothing required', async () => {
    const source = withChanges({
      [MVRC_FILE]: await editedJson(MVRC_FILE, (json) => {
        for (const interaction of json.interactions as Record<string, unknown>[]) {
          if (interaction.type === 'memory') interaction.required = false;
        }
      }),
    });
    expect(await issuesOf(source)).toEqual([
      `warning ${MVRC_FILE} › interactions: Nothing here is required (memories are, unless marked "required": false), so the chapter is complete as soon as the player arrives.`,
    ]);
  });

  it('broken portraits and speakers', async () => {
    const source = withChanges({
      'content/characters.json': await editedJson('content/characters.json', (json) => {
        (json.her as Record<string, unknown>).portraits = {
          happy: 'portraits/her.png',
          smug: 'x.png',
        };
      }),
    });
    expect(await issuesOf(source)).toEqual([
      'warning content/characters.json › her.portraits.smug: Unknown field "smug" is ignored.',
      'error content/characters.json › her.portraits.happy: Photo not found: public/content/portraits/her.png',
    ]);
  });
});

describe('one mistake, one message', () => {
  it('reports an unreadable content file once, without follow-on errors', async () => {
    const source = withChanges({ [SANDBOX_FILE]: '{ "id": "sandbox",, }' });
    const issues: ContentIssue[] = [];
    const { characters } = await loadCoreContent(source.read, issues);
    const data = await loadLocationData(source.read, SANDBOX, characters, issues);
    expect(issues).toHaveLength(1);
    expect(issues[0]?.message).toMatch(/not valid JSON/);
    // The map still loads, so the place can be walked around while the file is fixed.
    expect(data.map).toBeDefined();
    expect(data.content.interactions).toEqual([]);
  });

  it('reports a missing map once', async () => {
    const source = withChanges({ 'maps/sandbox.json': undefined });
    const issues: ContentIssue[] = [];
    const data = await loadLocationData(source.read, SANDBOX, {}, issues);
    expect(messages(issues)).toEqual([
      'error maps/sandbox.json › : File not found: public/maps/sandbox.json',
    ]);
    expect(data.map).toBeUndefined();
  });
});
