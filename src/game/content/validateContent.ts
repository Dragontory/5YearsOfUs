import type { InteractionAction } from '../interactions/types';
import type { PhotoItem } from '../ui/photos';
import { IssueList, type ContentIssue } from './issues';
import { loadCoreContent, loadLocationData, readJson, type TextReader } from './loadContent';
import {
  CHAPTERS,
  ContentFiles,
  LOCATIONS,
  locationContentFile,
  type LocationEntry,
} from './locations';
import { buildMemories } from './memories';
import { parseLetter, parseSecrets } from './parseSpecial';
import { findPlaceholders, folderOf, isPlaceholderLabel } from './paths';

/** What the validator can see: every file under public/ and a way to read them. */
export interface ContentSource {
  /** Paths relative to public/ ("content/characters.json") → size in bytes, if known. */
  readonly files: ReadonlyMap<string, number | undefined>;
  readonly read: TextReader;
}

export interface LocationSummary {
  readonly id: string;
  readonly chapter?: number;
  readonly displayName: string;
  readonly interactions: number;
  /** Interactions that must be completed to finish the chapter. */
  readonly required: number;
  readonly memories: number;
  /** Photos with a real file (not "[INSERT …]" placeholders). */
  readonly photos: number;
  readonly hasMap: boolean;
}

export interface ValidationReport {
  readonly issues: readonly ContentIssue[];
  readonly locations: readonly LocationSummary[];
  /** "[INSERT …]" placeholders still in the personal content files, by file. */
  readonly placeholders: ReadonlyMap<string, number>;
}

export const PHOTO_EXTENSIONS = ['jpg', 'jpeg', 'png', 'webp', 'gif', 'avif'] as const;
/** Photos above this size load slowly on phones. */
export const LARGE_PHOTO_BYTES = 3 * 1024 * 1024;

/**
 * Checks all personal content: every file the game reads, the photos they mention, and
 * the links between maps and content. Used by `npm run validate` and the tests.
 */
export async function validateContent(source: ContentSource): Promise<ValidationReport> {
  const sink: ContentIssue[] = [];
  const used = new Set<string>();
  const checkPhoto = (photo: { readonly src: string }, issues: IssueList, path: string): void => {
    checkPhotoFile(photo.src, source.files, issues, path);
    used.add(photo.src);
  };

  const { characters } = await loadCoreContent(source.read, sink);
  const characterIssues = new IssueList(ContentFiles.characters, sink);
  for (const character of Object.values(characters)) {
    for (const [expression, src] of Object.entries(character.portraits ?? {})) {
      checkPhoto({ src }, characterIssues, `${character.id}.portraits.${expression}`);
    }
  }

  const locations: LocationSummary[] = [];
  for (const location of LOCATIONS) {
    const data = await loadLocationData(source.read, location, characters, sink);
    const issues = new IssueList(locationContentFile(location), sink);
    let photos = 0;
    for (const interaction of data.content.interactions) {
      interaction.visits.forEach((steps, visit) => {
        for (const [index, photo] of photosOf(steps).entries()) {
          const where = `interactions › ${interaction.id}${interaction.visits.length > 1 ? ` › visit ${visit + 1}` : ''} › photo ${index + 1}`;
          checkPhoto(photo, issues, where);
          if (!isPlaceholderLabel(photo.src) && photo.src !== '') photos++;
        }
      });
    }
    const required = data.content.interactions.filter((interaction) => interaction.required);
    // The last chapter is finished by the ending, not by its interactions.
    const lastChapter = CHAPTERS[CHAPTERS.length - 1];
    if (location.chapter !== undefined && location !== lastChapter && required.length === 0) {
      issues.warning(
        'interactions',
        'Nothing here is required (memories are, unless marked "required": false), so the chapter is complete as soon as the player arrives.',
      );
    }
    locations.push({
      id: location.id,
      ...(location.chapter !== undefined ? { chapter: location.chapter } : {}),
      displayName: data.content.displayName,
      interactions: data.content.interactions.length,
      required: location.chapter === undefined ? 0 : required.length,
      memories: buildMemories(data.content).length,
      photos,
      hasMap: data.map !== undefined,
    });
  }

  const letterIssues = new IssueList(ContentFiles.letter, sink);
  const letter = parseLetter(await readJson(source.read, letterIssues), letterIssues, {
    folder: folderOf(ContentFiles.letter),
    characterIds: Object.keys(characters),
  });
  letter.photos.forEach((photo, i) => checkPhoto(photo, letterIssues, `photos[${i}]`));

  const secretIssues = new IssueList(ContentFiles.secrets, sink);
  const secrets = parseSecrets(await readJson(source.read, secretIssues), secretIssues, {
    folder: folderOf(ContentFiles.secrets),
    characterIds: Object.keys(characters),
  });
  secrets.nextChapter.photos.forEach((photo, i) =>
    checkPhoto(photo, secretIssues, `nextChapter.photos[${i}]`),
  );

  checkFolders(source.files, used, new IssueList('content/locations', sink));
  return { issues: sink, locations, placeholders: await countPlaceholders(source) };
}

function photosOf(steps: readonly InteractionAction[]): PhotoItem[] {
  return steps.flatMap((step) => (step.type === 'photos' ? step.photos : []));
}

export function checkPhotoFile(
  src: string,
  files: ReadonlyMap<string, number | undefined>,
  issues: IssueList,
  path: string,
): void {
  if (src === '' || isPlaceholderLabel(src) || /^[a-z][a-z\d+.-]*:|^\/\//i.test(src)) return;
  const extension = /\.([^./]+)$/.exec(src)?.[1]?.toLowerCase() ?? '';
  if (extension === 'heic' || extension === 'heif') {
    issues.error(
      path,
      `"${src}" is a HEIC photo (the iPhone format), which most browsers can't show. Export it as JPEG instead.`,
    );
    return;
  }
  if (!(PHOTO_EXTENSIONS as readonly string[]).includes(extension)) {
    issues.error(path, `"${src}" is not a supported image (use ${PHOTO_EXTENSIONS.join(', ')}).`);
    return;
  }
  if (!files.has(src)) {
    const lower = src.toLowerCase();
    const nearly = [...files.keys()].find((file) => file.toLowerCase() === lower);
    issues.error(
      path,
      nearly
        ? `Photo not found: "${src}". The file is called "${nearly}"; capitalization must match exactly (the published site cares, even if your computer doesn't).`
        : `Photo not found: public/${src}`,
    );
    return;
  }
  const size = files.get(src);
  if (size !== undefined && size > LARGE_PHOTO_BYTES) {
    issues.warning(
      path,
      `"${src}" is ${(size / 1024 / 1024).toFixed(1)} MB, which loads slowly on phones. Resizing to about 2000 pixels on the long side keeps it sharp and much smaller.`,
    );
  }
}

/**
 * Two easy mistakes: a renamed chapter folder (the game would no longer find it) and
 * a photo dropped into a photos folder but never mentioned in content.json.
 */
function checkFolders(
  files: ReadonlyMap<string, number | undefined>,
  used: ReadonlySet<string>,
  issues: IssueList,
): void {
  const known = new Set(CHAPTERS.map((chapter: LocationEntry) => chapter.folder));
  const reported = new Set<string>();
  for (const file of files.keys()) {
    const folder = /^(content\/locations\/[^/]+)\//.exec(file)?.[1];
    if (folder && !known.has(folder) && !reported.has(folder)) {
      reported.add(folder);
      issues.warning(
        folder,
        `This folder is not a chapter folder, so the game never reads it. Chapter folders are: ${CHAPTERS.map((c) => c.folder.split('/').pop()).join(', ')}.`,
      );
    }
    const name = file.split('/').pop() ?? '';
    if (/^content\/.+\/photos\//.test(file) && !name.startsWith('.') && !used.has(file)) {
      issues.forFile(file).warning('', 'This photo is not used by any content file yet.');
    }
  }
}

async function countPlaceholders(source: ContentSource): Promise<Map<string, number>> {
  const counts = new Map<string, number>();
  for (const file of [...source.files.keys()].sort()) {
    // The sandbox is a test area, not personal content.
    if (!/^content\/.+\.json$/.test(file) || file.startsWith('content/sandbox/')) continue;
    const count = findPlaceholders((await source.read(file)) ?? '').length;
    if (count > 0) counts.set(file, count);
  }
  return counts;
}
