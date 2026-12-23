import type { ContentSource } from '../../src/game/content/validateContent';

/**
 * The real files in public/content and public/maps, as the validator sees them. Tests
 * run without Node file APIs, so Vite's import.meta.glob reads them at transform time.
 */
const texts = import.meta.glob<string>(
  ['/public/{content,maps}/**/*.json', '/public/assets/audio/*.json'],
  {
    query: '?raw',
    import: 'default',
    eager: true,
  },
);
const paths = Object.keys(
  import.meta.glob(['/public/{content,maps}/**/*', '/public/assets/audio/*']),
);

const strip = (path: string): string => path.slice('/public/'.length);

export const publicSource: ContentSource = {
  files: new Map(paths.map((path) => [strip(path), undefined])),
  read: (path) => Promise.resolve(texts[`/public/${path}`]),
};

/** A copy of the real content with some files replaced (undefined removes a file). */
export function withChanges(
  changes: Readonly<Record<string, string | undefined>>,
  base: ContentSource = publicSource,
): ContentSource {
  const files = new Map(base.files);
  for (const [path, text] of Object.entries(changes)) {
    if (text === undefined) files.delete(path);
    else files.set(path, text.length);
  }
  return {
    files,
    read: (path) =>
      Object.hasOwn(changes, path)
        ? Promise.resolve(changes[path])
        : files.has(path)
          ? base.read(path)
          : Promise.resolve(undefined),
  };
}

export async function readPublicJson(path: string): Promise<unknown> {
  const text = await publicSource.read(path);
  if (text === undefined) throw new Error(`Missing public/${path}`);
  return JSON.parse(text) as unknown;
}
