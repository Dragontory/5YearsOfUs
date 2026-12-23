// Checks everything in public/content/, public/maps/ and public/assets/audio/audio.json
// without starting the game: JSON syntax, required fields, duplicate ids, broken
// references and missing photos or recordings.
//
//   npm run validate
//
// The checks themselves live in src/game/content/ (the game uses the same code while
// loading), so this script only reads files from disk and prints the report.
import { readdir, readFile, stat } from 'node:fs/promises';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { runnerImport } from 'vite';

const root = fileURLToPath(new URL('..', import.meta.url));
const publicDir = join(root, 'public');

/** Every file under public/content, public/maps and public/assets/audio → its size in bytes. */
async function listFiles() {
  const files = new Map();
  async function walk(dir) {
    let entries;
    try {
      entries = await readdir(dir, { withFileTypes: true });
    } catch {
      return;
    }
    for (const entry of entries) {
      const path = join(dir, entry.name);
      if (entry.isDirectory()) await walk(path);
      else files.set(relative(publicDir, path).split(sep).join('/'), (await stat(path)).size);
    }
  }
  await walk(join(publicDir, 'content'));
  await walk(join(publicDir, 'maps'));
  await walk(join(publicDir, 'assets', 'audio'));
  return files;
}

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
  files,
  // Only files that really exist, with exactly this capitalization, can be read.
  read: async (path) =>
    files.has(path) ? readFile(join(publicDir, ...path.split('/')), 'utf8') : undefined,
});

const color = process.stdout.isTTY && !process.env.NO_COLOR;
const paint = (code, text) => (color ? `\x1b[${code}m${text}\x1b[0m` : text);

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
  console.log(paint(2, `  ${String(count).padStart(3)}  public/${file}`));
}

const errors = report.issues.filter((issue) => issue.level === 'error');
const warnings = report.issues.filter((issue) => issue.level === 'warning');
if (warnings.length > 0) {
  console.log(`\n${paint('1;33', `Warnings (${warnings.length})`)}`);
  for (const issue of warnings) console.log(`  ${paint(33, '!')} ${formatIssue(issue)}`);
}
if (errors.length > 0) {
  console.log(`\n${paint('1;31', `Errors (${errors.length})`)}`);
  for (const issue of errors) console.log(`  ${paint(31, '✗')} ${formatIssue(issue)}`);
  console.log(
    `\n${paint('1;31', 'Content has errors.')} The game still runs, but the parts with errors are skipped or replaced.`,
  );
  process.exitCode = 1;
} else {
  console.log(
    `\n${paint('1;32', '✓ Content is valid.')}${warnings.length ? ' (See the warnings above.)' : ''}`,
  );
}
