import type { IssueList } from './issues';
import { parsePages, parsePhoto, type ContentScope } from './parseLocation';
import { resolveContentPath } from './paths';
import { at, readList, readObject, readText, type JsonObject, type ReadContext } from './read';
import {
  DEFAULT_GAME_CONFIG,
  STAR_COUNT,
  type AnniversaryLetter,
  type CreditSection,
  type GameConfig,
  type HandwrittenLetterContent,
  type SecretContent,
} from './types';
import type { PhotoItem } from '../ui/photos';

/** Reads `content/game-config.json`; missing values use the defaults. */
export function parseGameConfig(json: unknown, issues: IssueList): GameConfig {
  const root = { issues, path: '' };
  // undefined: the file could not be read, which has already been reported.
  if (json === undefined) return DEFAULT_GAME_CONFIG;
  const object = readObject(json, root, ['title', 'anniversaryDate', 'credits']);
  if (!object) return DEFAULT_GAME_CONFIG;
  return {
    title: readText(object, 'title', root) ?? DEFAULT_GAME_CONFIG.title,
    anniversaryDate:
      readText(object, 'anniversaryDate', root) ?? DEFAULT_GAME_CONFIG.anniversaryDate,
    credits: readCredits(object, root) ?? DEFAULT_GAME_CONFIG.credits,
  };
}

/** `credits`: sections of a heading and its lines. Broken sections are skipped. */
function readCredits(object: JsonObject, context: ReadContext): CreditSection[] | undefined {
  const items = readList(object, 'credits', context, { required: false, allowEmpty: true });
  if (!items) return undefined;
  return items.flatMap((item) => {
    const section = readObject(item.value, item.context, ['heading', 'lines'], 'a credits section');
    if (!section) return [];
    const heading = readText(section, 'heading', item.context);
    const lines = readParagraphs(section, 'lines', item.context);
    return heading !== undefined && lines ? [{ heading, lines }] : [];
  });
}

export const DEFAULT_LETTER: AnniversaryLetter = {
  title: 'Happy 5 Years!',
  headline: '[INSERT CARD HEADLINE]',
  letter: ['[INSERT PERSONAL ANNIVERSARY MESSAGE]'],
  photos: [],
  signature: '[INSERT SIGNATURE]',
};

/** Reads the anniversary card (`content/locations/11-anniversary/letter.json`). */
export function parseLetter(
  json: unknown,
  issues: IssueList,
  scope: ContentScope,
): AnniversaryLetter {
  const root = { issues, path: '' };
  if (json === undefined) return DEFAULT_LETTER;
  const object = readObject(json, root, [
    'title',
    'headline',
    'letter',
    'photos',
    'signature',
    'handwritten',
  ]);
  if (!object) return DEFAULT_LETTER;
  const handwritten = readHandwritten(object, root, scope);
  return {
    title: readText(object, 'title', root) ?? DEFAULT_LETTER.title,
    headline: readText(object, 'headline', root) ?? DEFAULT_LETTER.headline,
    letter: readParagraphs(object, 'letter', root) ?? DEFAULT_LETTER.letter,
    photos: readPhotos(object, root, scope),
    signature: readText(object, 'signature', root) ?? DEFAULT_LETTER.signature,
    ...(handwritten ? { handwritten } : {}),
  };
}

/**
 * `"handwritten"`: the scanned pages of a handwritten letter (images, one per page),
 * and optionally the words on its envelope and a description for screen readers.
 */
export function readHandwritten(
  object: JsonObject,
  context: ReadContext,
  scope: ContentScope,
): HandwrittenLetterContent | undefined {
  if (object.handwritten === undefined) return undefined;
  const here = at(context, 'handwritten');
  const letter = readObject(
    object.handwritten,
    here,
    ['pages', 'envelope', 'description'],
    'a handwritten letter like { "pages": ["photos/letter-1.jpg"] }',
  );
  if (!letter) return undefined;
  const pages = (readList(letter, 'pages', here) ?? []).flatMap((item) => {
    if (typeof item.value !== 'string') {
      item.context.issues.error(
        item.context.path,
        'Expected the path of an image in quotes, like "photos/letter-1.jpg".',
      );
      return [];
    }
    const resolved = resolveContentPath(item.value, scope.folder);
    if (!resolved.ok) {
      item.context.issues.error(item.context.path, resolved.reason);
      return [];
    }
    return [resolved.path];
  });
  if (pages.length === 0) return undefined;
  const envelope = readText(letter, 'envelope', here, { required: false });
  const description = readText(letter, 'description', here, { required: false });
  return {
    pages,
    ...(envelope !== undefined ? { envelope } : {}),
    ...(description !== undefined ? { description } : {}),
  };
}

/** Reads the hidden stars and the secret ending (`content/secrets/secrets.json`). */
export function parseSecrets(json: unknown, issues: IssueList, scope: ContentScope): SecretContent {
  const root = { issues, path: '' };
  const fallback: SecretContent = {
    stars: Array.from({ length: STAR_COUNT }, (_, i) => ({
      id: `star-${i + 1}`,
      message: `[INSERT MESSAGE FOR STAR ${i + 1}]`,
    })),
    nextChapter: {
      title: 'The Next Chapter',
      pages: ['[INSERT SECRET MESSAGE ABOUT OUR FUTURE]'],
      photos: [],
      closing: ['This is not the end.', 'Our adventure continues...'],
    },
  };
  if (json === undefined) return fallback;
  const object = readObject(json, root, ['stars', 'nextChapter']);
  if (!object) return fallback;

  const stars: { id: string; message: string }[] = [];
  for (const item of readList(object, 'stars', root) ?? []) {
    const star = readObject(item.value, item.context, ['id', 'message']);
    if (!star) continue;
    const id = readText(star, 'id', item.context);
    const message = readText(star, 'message', item.context);
    if (id === undefined || message === undefined) continue;
    if (stars.some((existing) => existing.id === id)) {
      issues.error(item.context.path, `Duplicate star id "${id}"; this one is skipped.`);
      continue;
    }
    stars.push({ id, message });
  }
  if (stars.length !== STAR_COUNT) {
    issues.warning(
      'stars',
      `There should be ${STAR_COUNT} stars (one per year); found ${stars.length}.`,
    );
  }

  const here = at(root, 'nextChapter');
  const next = readObject(object.nextChapter, here, [
    'title',
    'pages',
    'photos',
    'closing',
    'handwritten',
  ]);
  const handwritten = next ? readHandwritten(next, here, scope) : undefined;
  return {
    stars: stars.length > 0 ? stars : fallback.stars,
    nextChapter: next
      ? {
          title: readText(next, 'title', here) ?? fallback.nextChapter.title,
          pages: textPages(parsePages(next.pages, at(here, 'pages'), scope)),
          photos: readPhotos(next, here, scope),
          closing: readParagraphs(next, 'closing', here) ?? fallback.nextChapter.closing,
          ...(handwritten ? { handwritten } : {}),
        }
      : fallback.nextChapter,
  };
}

function readParagraphs(
  object: JsonObject,
  key: string,
  context: ReadContext,
): string[] | undefined {
  const items = readList(object, key, context);
  if (!items) return undefined;
  const paragraphs = items.flatMap((item) => {
    if (typeof item.value === 'string') return [item.value];
    item.context.issues.error(item.context.path, 'Expected text in quotes.');
    return [];
  });
  return paragraphs.length > 0 ? paragraphs : undefined;
}

function readPhotos(object: JsonObject, context: ReadContext, scope: ContentScope): PhotoItem[] {
  return (readList(object, 'photos', context, { required: false, allowEmpty: true }) ?? []).flatMap(
    (item) => {
      const photo = parsePhoto(item.value, item.context, scope);
      return photo ? [photo] : [];
    },
  );
}

function textPages(pages: ReturnType<typeof parsePages>): string[] {
  return pages.map((page) => (typeof page === 'string' ? page : page.text));
}
