import type { IssueList } from '../content/issues';
import { resolveContentPath } from '../content/paths';
import { at, closest, describe, parseJson, readObject, type ReadContext } from '../content/read';
import {
  AMBIENCE_IDS,
  MUSIC_IDS,
  SOUND_IDS,
  type AmbienceId,
  type MusicId,
  type SoundId,
} from './catalog';

/** The audio file: which music, ambience and sounds are built in, recorded, or off. */
export const AUDIO_MANIFEST_FILE = 'assets/audio/audio.json';
/** Recordings are looked up from here. */
export const AUDIO_FOLDER = 'assets/audio';

/** Formats browsers can play. MP3 and M4A play everywhere. */
export const AUDIO_EXTENSIONS = ['mp3', 'm4a', 'aac', 'wav', 'ogg', 'oga', 'opus', 'webm'] as const;
/** Formats some iPhones and Macs can't play. */
export const PATCHY_AUDIO_EXTENSIONS = ['ogg', 'oga', 'opus', 'webm'] as const;

export type AudioSource =
  | { readonly kind: 'built-in' }
  | { readonly kind: 'none' }
  | {
      readonly kind: 'file';
      /** From the site's root, e.g. "assets/audio/our-song.mp3". */
      readonly path: string;
      /** 0–2, 1 as recorded. */
      readonly volume: number;
    };

export interface AudioManifest {
  readonly music: Readonly<Record<MusicId, AudioSource>>;
  readonly ambience: Readonly<Record<AmbienceId, AudioSource>>;
  readonly sounds: Readonly<Record<SoundId, AudioSource>>;
}

const BUILT_IN: AudioSource = { kind: 'built-in' };

function allBuiltIn<T extends string>(ids: readonly T[]): Record<T, AudioSource> {
  return Object.fromEntries(ids.map((id) => [id, BUILT_IN])) as Record<T, AudioSource>;
}

/** Everything built in: what the game uses when the file is missing or empty. */
export const BUILT_IN_AUDIO: AudioManifest = {
  music: allBuiltIn(MUSIC_IDS),
  ambience: allBuiltIn(AMBIENCE_IDS),
  sounds: allBuiltIn(SOUND_IDS),
};

/**
 * Reads the audio file. Every id may be "built-in" (the default), "none" (silent), a
 * file name in public/assets/audio/, or { "src": "file.mp3", "volume": 0.8 }. Anything
 * wrong is reported and that id stays built in.
 */
export function parseAudioManifest(json: unknown, issues: IssueList): AudioManifest {
  if (json === undefined) return BUILT_IN_AUDIO;
  const root: ReadContext = { issues, path: '' };
  const object = readObject(json, root, ['music', 'ambience', 'sounds'], 'an object');
  if (!object) return BUILT_IN_AUDIO;
  return {
    music: readGroup(object.music, at(root, 'music'), MUSIC_IDS),
    ambience: readGroup(object.ambience, at(root, 'ambience'), AMBIENCE_IDS),
    sounds: readGroup(object.sounds, at(root, 'sounds'), SOUND_IDS),
  };
}

function readGroup<T extends string>(
  value: unknown,
  context: ReadContext,
  ids: readonly T[],
): Record<T, AudioSource> {
  const group = allBuiltIn(ids);
  if (value === undefined) return group;
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    context.issues.error(context.path, `Expected an object of ids, found ${describe(value)}.`);
    return group;
  }
  for (const [id, entry] of Object.entries(value)) {
    if (id.startsWith('_')) continue;
    const here = at(context, id);
    if (!(ids as readonly string[]).includes(id)) {
      const suggestion = closest(id, ids);
      here.issues.warning(
        here.path,
        `"${id}" is not one of the game's ids, so it is ignored.` +
          (suggestion ? ` Did you mean "${suggestion}"?` : ''),
      );
      continue;
    }
    const source = readSource(entry, here);
    if (source) group[id as T] = source;
  }
  return group;
}

function readSource(value: unknown, context: ReadContext): AudioSource | undefined {
  let src: unknown = value;
  let volume = 1;
  if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
    const object = readObject(value, context, ['src', 'volume']);
    if (!object) return undefined;
    src = object.src;
    if (object.volume !== undefined) {
      if (typeof object.volume === 'number' && object.volume >= 0 && object.volume <= 2) {
        volume = object.volume;
      } else {
        context.issues.error(
          at(context, 'volume').path,
          '"volume" should be a number from 0 (silent) to 2 (twice as loud); 1 is as recorded.',
        );
      }
    }
  }
  if (typeof src !== 'string' || src.trim() === '') {
    context.issues.error(
      context.path,
      `Expected "built-in", "none" or a file name like "my-song.mp3", found ${describe(src)}.`,
    );
    return undefined;
  }
  const text = src.trim();
  if (text === 'built-in') return BUILT_IN;
  if (text === 'none') return { kind: 'none' };
  const extension = text.split('.').pop()?.toLowerCase() ?? '';
  if (!(AUDIO_EXTENSIONS as readonly string[]).includes(extension)) {
    context.issues.error(
      context.path,
      `"${text}" is not an audio file the game can play (use ${AUDIO_EXTENSIONS.join(', ')}; MP3 works everywhere).`,
    );
    return undefined;
  }
  const resolved = resolveContentPath(text, AUDIO_FOLDER);
  if (!resolved.ok) {
    context.issues.error(context.path, resolved.reason);
    return undefined;
  }
  if ((PATCHY_AUDIO_EXTENSIONS as readonly string[]).includes(extension)) {
    context.issues.warning(
      context.path,
      `"${text}" may not play on some iPhones and Macs. MP3 or M4A plays everywhere.`,
    );
  }
  return { kind: 'file', path: resolved.path, volume };
}

/**
 * Reads the audio file at startup. Missing or broken, everything is built in: the game
 * always has sound.
 */
export async function loadAudioManifest(
  read: (path: string) => Promise<string | undefined>,
  issues: IssueList,
): Promise<AudioManifest> {
  const text = await read(AUDIO_MANIFEST_FILE).catch(() => undefined);
  if (text === undefined) {
    issues.warning(
      '',
      `File not found: public/${AUDIO_MANIFEST_FILE}. All music and sounds are built in.`,
    );
    return BUILT_IN_AUDIO;
  }
  const json = parseJson(text, issues);
  return json === undefined ? BUILT_IN_AUDIO : parseAudioManifest(json, issues);
}

/** Every recording the audio file names, with where it is named. */
export function recordingsOf(manifest: AudioManifest): { where: string; path: string }[] {
  const found: { where: string; path: string }[] = [];
  for (const group of ['music', 'ambience', 'sounds'] as const) {
    for (const [id, source] of Object.entries<AudioSource>(manifest[group])) {
      if (source.kind === 'file') found.push({ where: `${group}.${id}`, path: source.path });
    }
  }
  return found;
}
