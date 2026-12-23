import {
  AUDIO_FOLDER,
  AUDIO_MANIFEST_FILE,
  loadAudioManifest,
  recordingsOf,
} from '../audio/manifest';
import type { InteractionAction } from '../interactions/types';
import type { PhotoItem } from '../ui/photos';
import { IssueList, type ContentIssue } from './issues';
import {
  loadCoreContent,
  loadLetter,
  loadLocationData,
  readJson,
  type TextReader,
} from './loadContent';
import {
  CHAPTERS,
  ContentFiles,
  LOCATIONS,
  locationContentFile,
  type LocationEntry,
} from './locations';
import { buildMemories } from './memories';
import { parseSecrets } from './parseSpecial';
import type { SecretContent } from './types';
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
  /** Where each hidden star is placed: star id → the maps it is on. */
  const starMaps = new Map<string, string[]>();
  let secretPath = false;
  for (const location of LOCATIONS) {
    const data = await loadLocationData(source.read, location, characters, sink);
    if (data.map && location.chapter !== undefined) {
      for (const star of data.map.stars) {
        starMaps.set(star.id, [...(starMaps.get(star.id) ?? []), location.map ?? location.id]);
      }
      secretPath ||= data.map.secretPath !== undefined;
    }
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

  const letter = await loadLetter(source.read, characters, sink);
  const letterIssues = new IssueList(ContentFiles.letter, sink);
  letter.photos.forEach((photo, i) => checkPhoto(photo, letterIssues, `photos[${i}]`));
  letter.handwritten?.pages.forEach((src, i) =>
    checkPhoto({ src }, letterIssues, `handwritten.pages[${i}]`),
  );

  const secretIssues = new IssueList(ContentFiles.secrets, sink);
  const secrets = parseSecrets(await readJson(source.read, secretIssues), secretIssues, {
    folder: folderOf(ContentFiles.secrets),
    characterIds: Object.keys(characters),
  });
  secrets.nextChapter.photos.forEach((photo, i) =>
    checkPhoto(photo, secretIssues, `nextChapter.photos[${i}]`),
  );
  secrets.nextChapter.handwritten?.pages.forEach((src, i) =>
    checkPhoto({ src }, secretIssues, `nextChapter.handwritten.pages[${i}]`),
  );
  checkStars(secrets.stars, starMaps, secretPath, secretIssues);

  const audioIssues = new IssueList(AUDIO_MANIFEST_FILE, sink);
  const audio = await loadAudioManifest(source.read, audioIssues);
  for (const { where, path } of recordingsOf(audio)) {
    checkAudioFile(path, source.files, audioIssues, where);
  }

  checkFolders(source.files, used, new IssueList('content/locations', sink));
  return { issues: sink, locations, placeholders: await countPlaceholders(source) };
}

/**
 * The hidden stars: each one in secrets.json should be on exactly one chapter's map (the
 * secret path opens only once all of them are found), and every star on a map should
 * have its message here.
 */
function checkStars(
  stars: SecretContent['stars'],
  starMaps: ReadonlyMap<string, readonly string[]>,
  secretPath: boolean,
  issues: IssueList,
): void {
  stars.forEach((star, index) => {
    const maps = starMaps.get(star.id) ?? [];
    if (maps.length === 0) {
      issues.warning(
        `stars[${index}]`,
        `The star "${star.id}" isn't on any chapter's map, so it can't be found, and without it the secret path never opens. Add it to a map's "stars" (see docs/maps.md).`,
      );
    } else if (maps.length > 1) {
      issues.error(
        `stars[${index}]`,
        `The star "${star.id}" is on more than one map (${maps.join(', ')}). Each star should be in one place.`,
      );
    }
  });
  for (const [id, maps] of starMaps) {
    if (!stars.some((star) => star.id === id)) {
      issues.warning(
        'stars',
        `maps/${maps[0]}.json has a star "${id}" with no message here. Add { "id": "${id}", "message": "…" } to "stars".`,
      );
    }
  }
  if (stars.length > 0 && !secretPath) {
    issues.warning(
      'stars',
      'No map has a "secretPath", so finding every star leads nowhere. The anniversary garden (maps/anniversary.json) normally has it.',
    );
  }
}

function photosOf(steps: readonly InteractionAction[]): PhotoItem[] {
  return steps.flatMap((step) =>
    step.type === 'photos' || step.type === 'gallery' ? step.photos : [],
  );
}

export function checkPhotoFile(
  src: string,
  files: ReadonlyMap<string, number | undefined>,
  issues: IssueList,
  path: string,
): void {
  if (src === '' || isPlaceholderLabel(src) || /^[a-z][a-z\d+.-]*:|^\/\//i.test(src)) return;
  const extension = /\.([^./]+)$/.exec(src)?.[1]?.toLowerCase() ?? '';
  if (extension === 'pdf') {
    issues.error(
      path,
      `"${src}" is a PDF, which phone browsers can't show inside the game. Save each page as a JPG or PNG image (one file per page) and list those instead; CONTENT_GUIDE.md shows how.`,
    );
    return;
  }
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

/** Recordings above this size take a while to load on phones (sounds should be tiny). */
export const LARGE_MUSIC_BYTES = 8 * 1024 * 1024;
export const LARGE_SOUND_BYTES = 512 * 1024;

/** Checks that a recording named in audio.json exists (exactly) and isn't huge. */
export function checkAudioFile(
  path: string,
  files: ReadonlyMap<string, number | undefined>,
  issues: IssueList,
  where: string,
): void {
  // As written in audio.json: from the audio folder.
  const shown = (file: string): string =>
    file.startsWith(`${AUDIO_FOLDER}/`) ? file.slice(AUDIO_FOLDER.length + 1) : file;
  if (!files.has(path)) {
    const lower = path.toLowerCase();
    const nearly = [...files.keys()].find((file) => file.toLowerCase() === lower);
    issues.error(
      where,
      nearly
        ? `Recording not found: "${shown(path)}". The file is called "${shown(nearly)}"; capitalization must match exactly (the published site cares, even if your computer doesn't). The built-in sound plays until it's fixed.`
        : `Recording not found: public/${path}. The built-in sound plays until it's there.`,
    );
    return;
  }
  const size = files.get(path);
  const limit = where.startsWith('sounds.') ? LARGE_SOUND_BYTES : LARGE_MUSIC_BYTES;
  if (size !== undefined && size > limit) {
    issues.warning(
      where,
      `"${shown(path)}" is ${(size / 1024 / 1024).toFixed(1)} MB, which loads slowly on phones. ` +
        (where.startsWith('sounds.')
          ? 'A sound effect should be a second or two, well under half a megabyte.'
          : 'Saving it as an MP3 at 128–160 kbps usually makes it a few megabytes.'),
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
