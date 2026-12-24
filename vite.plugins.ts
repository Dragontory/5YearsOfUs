// Two small build plugins (used by vite.config.ts):
//
// - leaveOutDevOnlyFiles: the development sandbox's content and map are copied from
//   public/ like everything else, but only `?location=sandbox` in development uses them,
//   so they are removed from the published site.
// - privateContent: `--mode private` (npm run dev:private / build:private /
//   preview:private) lets files in private/ replace the matching files in public/. The
//   folder is ignored by git, so what's in it never reaches GitHub or the published site.
//   See docs/deployment.md, "A private copy".
import { createReadStream, existsSync, statSync } from 'node:fs';
import { cp, readdir, rm } from 'node:fs/promises';
import { basename, extname, isAbsolute, join, relative, resolve } from 'node:path';
import type { Plugin } from 'vite';

/** Paths in public/ that only development uses. */
export const DEV_ONLY_FILES: readonly string[] = ['content/sandbox', 'maps/sandbox.json'];

/** The private build's mode name, folder and output folder. */
export const PRIVATE_MODE = 'private';
export const PRIVATE_DIR = 'private';
export const PRIVATE_OUT_DIR = 'dist-private';

/** private/README.md explains the folder; it is not content. */
const PRIVATE_NOTE = 'README.md';

const CONTENT_TYPES: Readonly<Record<string, string>> = {
  '.json': 'application/json; charset=utf-8',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.avif': 'image/avif',
  '.svg': 'image/svg+xml',
  '.mp3': 'audio/mpeg',
  '.m4a': 'audio/mp4',
  '.ogg': 'audio/ogg',
  '.wav': 'audio/wav',
  '.txt': 'text/plain; charset=utf-8',
};

export function leaveOutDevOnlyFiles(): Plugin {
  let outDir = '';
  return {
    name: 'leave-out-dev-only-files',
    apply: 'build',
    configResolved(config) {
      outDir = resolve(config.root, config.build.outDir);
    },
    async closeBundle() {
      await Promise.all(
        DEV_ONLY_FILES.map((path) => rm(join(outDir, path), { recursive: true, force: true })),
      );
    },
  };
}

export function privateContent(): Plugin {
  let enabled = false;
  let folder = '';
  let outDir = '';
  return {
    name: 'private-content',
    config(_config, { mode }) {
      // Its own output folder, so the public build in dist/ is never mixed up with it.
      return mode === PRIVATE_MODE ? { build: { outDir: PRIVATE_OUT_DIR } } : undefined;
    },
    async configResolved(config) {
      enabled = config.mode === PRIVATE_MODE;
      if (!enabled) return;
      folder = resolve(config.root, PRIVATE_DIR);
      outDir = resolve(config.root, config.build.outDir);
      const count = await countFiles(folder);
      config.logger.info(
        count > 0
          ? `\n  Private copy: ${count} file(s) in ${PRIVATE_DIR}/ replace the same files in public/.\n`
          : `\n  Private copy, but ${PRIVATE_DIR}/ has no files yet: this is the same as the public game.\n`,
      );
    },
    configureServer(server) {
      if (!enabled) return;
      // Ahead of Vite's own handling, so a private file wins over public/'s.
      server.middlewares.use((request, response, next) => {
        const file = privateFile(folder, request.url);
        if (!file) {
          next();
          return;
        }
        response.setHeader(
          'Content-Type',
          CONTENT_TYPES[extname(file).toLowerCase()] ?? 'application/octet-stream',
        );
        response.setHeader('Cache-Control', 'no-cache');
        createReadStream(file).pipe(response);
      });
    },
    async closeBundle() {
      if (!enabled || !existsSync(folder)) return;
      await cp(folder, outDir, {
        recursive: true,
        filter: (source) => source === folder || isContent(folder, source),
      });
    },
  };
}

/** The private file a request asks for, if there is one. */
function privateFile(folder: string, url: string | undefined): string | null {
  if (!url) return null;
  let path: string;
  try {
    path = decodeURIComponent(new URL(url, 'http://localhost').pathname);
  } catch {
    return null;
  }
  const file = join(folder, path);
  if (!isContent(folder, file)) return null;
  try {
    return statSync(file).isFile() ? file : null;
  } catch {
    return null;
  }
}

/** Inside the folder, not hidden (.DS_Store) and not its README. */
function isContent(folder: string, file: string): boolean {
  const path = relative(folder, file);
  if (path === '' || path.startsWith('..') || isAbsolute(path)) return false;
  if (path === PRIVATE_NOTE) return false;
  return !path.split(/[\\/]/).some((part) => part.startsWith('.')) && basename(path) !== '';
}

async function countFiles(folder: string): Promise<number> {
  let count = 0;
  async function walk(dir: string): Promise<void> {
    let entries;
    try {
      entries = await readdir(dir, { withFileTypes: true });
    } catch {
      return;
    }
    for (const entry of entries) {
      const path = join(dir, entry.name);
      if (entry.isDirectory()) await walk(path);
      else if (isContent(folder, path)) count++;
    }
  }
  await walk(folder);
  return count;
}
