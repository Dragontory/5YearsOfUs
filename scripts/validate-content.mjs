// Checks everything in public/content/, public/maps/ and public/assets/audio/audio.json
// without starting the game: JSON syntax, required fields, duplicate ids, broken
// references and missing photos or recordings.
//
//   npm run validate
//   npm run validate:private   the private copy: private/ files replacing public/ ones
//
// The checks themselves live in src/game/content/ (the game uses the same code while
// loading), so this script only reads files from disk and prints the report.
import { readdir, readFile, stat } from 'node:fs/promises';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { runnerImport } from 'vite';

const root = fileURLToPath(new URL('..', import.meta.url));
const publicDir = join(root, 'public');
const privateCopy = process.argv.includes('--private');
// The private copy's folders, in order: a file in a later one replaces an earlier one's.
const folders = privateCopy ? [publicDir, join(root, 'private')] : [publicDir];

/**
 * Every file under content/, maps/ and assets/audio/ → its size in bytes and the folder
 * it's read from.
 */
async function listFiles() {
  const files = new Map();
  async function walk(base, dir) {
    let entries;
    try {
      entries = await readdir(dir, { withFileTypes: true });
    } catch {
      return;
    }
    for (const entry of entries) {
      if (entry.name.startsWith('.')) continue;
      const path = join(dir, entry.name);
      if (entry.isDirectory()) await walk(base, path);
      else {
        const name = relative(base, path).split(sep).join('/');
        files.set(name, { size: (await stat(path)).size, base });
      }
    }
  }
  for (const base of folders) {
    await walk(base, join(base, 'content'));
    await walk(base, join(base, 'maps'));
    await walk(base, join(base, 'assets', 'audio'));
  }
  return files;
}

/** Where a file is shown in the report: public/… or private/…. */
const shown = (path) =>
  `${relative(root, files.get(path)?.base ?? publicDir)
    .split(sep)
    .join('/')}/${path}`;

const { module } = await runnerImport('/src/game/content/validateContent.ts', {
  root,
  configFile: false,
  logLevel: 'error',
});
const { formatIssue } = (
  await runnerImport('/src/game/content/issues.ts', { root, configFile: false, logLevel: 'error' })
).module;

const files = await listFiles();
const report = await module.validateContent({
  files: new Map([...files].map(([path, file]) => [path, file.size])),
  // Only files that really exist, with exactly this capitalization, can be read.
  read: async (path) => {
    const file = files.get(path);
    return file ? readFile(join(file.base, ...path.split('/')), 'utf8') : undefined;
  },
});

const color = process.stdout.isTTY && !process.env.NO_COLOR;
const paint = (code, text) => (color ? `\x1b[${code}m${text}\x1b[0m` : text);

if (privateCopy) {
  const replaced = [...files.values()].filter((file) => file.base !== publicDir).length;
  console.log(
    `${paint(1, 'Private copy')} ${replaced} file(s) from private/ replace or add to public/\n`,
  );
}
console.log(paint(1, 'Locations'));
for (const location of report.locations) {
  const label = location.chapter ? `${String(location.chapter).padStart(2)}.` : ' –';
  const details = [
    `${location.interactions} interaction(s)`,
    `${location.required} required`,
    `${location.memories} memor${location.memories === 1 ? 'y' : 'ies'}`,
    `${location.photos} photo(s)`,
    location.hasMap ? 'map ✓' : location.chapter ? 'temporary map' : 'no map',
  ].join(' · ');
  console.log(`  ${label} ${location.displayName.padEnd(34)} ${paint(2, details)}`);
}

const total = [...report.placeholders.values()].reduce((sum, count) => sum + count, 0);
console.log(
  `\n${paint(1, 'Placeholders')} ${total} "[INSERT …]" placeholder(s) left to fill in` +
    (total > 0 ? paint(2, ' (fine while you work; listed per file below)') : ' 🎉'),
);
for (const [file, count] of report.placeholders) {
  console.log(paint(2, `  ${String(count).padStart(3)}  ${shown(file)}`));
}

// In the private copy, a file from private/ is named as such.
const describe = (issue) =>
  formatIssue(
    privateCopy && files.get(issue.file)?.base !== publicDir && files.has(issue.file)
      ? { ...issue, file: shown(issue.file) }
      : issue,
  );
const errors = report.issues.filter((issue) => issue.level === 'error');
const warnings = report.issues.filter((issue) => issue.level === 'warning');
if (warnings.length > 0) {
  console.log(`\n${paint('1;33', `Warnings (${warnings.length})`)}`);
  for (const issue of warnings) console.log(`  ${paint(33, '!')} ${describe(issue)}`);
}
if (errors.length > 0) {
  console.log(`\n${paint('1;31', `Errors (${errors.length})`)}`);
  for (const issue of errors) console.log(`  ${paint(31, '✗')} ${describe(issue)}`);
  console.log(
    `\n${paint('1;31', 'Content has errors.')} The game still runs, but the parts with errors are skipped or replaced.`,
  );
  process.exitCode = 1;
} else {
  console.log(
    `\n${paint('1;32', '✓ Content is valid.')}${warnings.length ? ' (See the warnings above.)' : ''}`,
  );
}
