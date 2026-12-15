/**
 * Turns a content path such as "content/photos/beach.jpg" into a URL that works both
 * locally and on a GitHub Pages subpath. Paths are relative to the site root (the
 * `public/` folder); a leading "/" is ignored so it can't escape the project's subpath.
 * Full URLs (https:, data:, blob:) are returned unchanged.
 */
export function resolveAssetUrl(path: string, base: string = import.meta.env.BASE_URL): string {
  const trimmed = path.trim();
  if (/^(?:[a-z][a-z\d+.-]*:|\/\/)/i.test(trimmed)) {
    return trimmed;
  }
  const clean = trimmed.replace(/^(?:\.\/|\/)+/, '');
  return base.endsWith('/') ? `${base}${clean}` : `${base}/${clean}`;
}
