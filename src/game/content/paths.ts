/** Matches placeholder text such as "[INSERT PHOTO FROM DISNEYLAND]". */
const PLACEHOLDER = /\[INSERT[^\]]*\]/g;

/** True for a whole-value placeholder label like "[INSERT PHOTO]" (never fetched). */
export function isPlaceholderLabel(value: string): boolean {
  return /^\[.*\]$/s.test(value.trim());
}

/** Every "[INSERT …]" placeholder in a piece of text. */
export function findPlaceholders(text: string): string[] {
  return text.match(PLACEHOLDER) ?? [];
}

export type ContentPath =
  { readonly ok: true; readonly path: string } | { readonly ok: false; readonly reason: string };

/**
 * Turns a path written in a content file into a path inside `public/`.
 *
 * - "photos/beach.jpg" is relative to the folder of the file that mentions it, so a
 *   location's photos sit right next to its content.json.
 * - "/content/shared/us.jpg" (leading slash) starts from the `public/` folder.
 * - Placeholder labels ("[INSERT …]") and full URLs are left as they are.
 */
export function resolveContentPath(src: string, folder: string): ContentPath {
  const trimmed = src.trim();
  if (trimmed === '' || isPlaceholderLabel(trimmed)) return { ok: true, path: trimmed };
  if (/^[a-z][a-z\d+.-]*:/i.test(trimmed) || trimmed.startsWith('//')) {
    return { ok: true, path: trimmed };
  }
  if (trimmed.includes('\\')) {
    return { ok: false, reason: 'Use forward slashes (/) in paths, not backslashes (\\).' };
  }
  const start = trimmed.startsWith('/') ? [] : folder.split('/').filter(Boolean);
  const parts = [...start];
  for (const part of trimmed.split('/')) {
    if (part === '' || part === '.') continue;
    if (part === '..') {
      if (parts.length === 0) {
        return { ok: false, reason: 'This path points outside the public/ folder.' };
      }
      parts.pop();
    } else {
      parts.push(part);
    }
  }
  return { ok: true, path: parts.join('/') };
}

/** The folder part of a file path ("content/a/b.json" → "content/a"). */
export function folderOf(file: string): string {
  const slash = file.lastIndexOf('/');
  return slash === -1 ? '' : file.slice(0, slash);
}
