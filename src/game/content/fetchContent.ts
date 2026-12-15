import { resolveAssetUrl } from '../utils/assetUrl';
import type { TextReader } from './loadContent';

/**
 * Reads content files over HTTP. `no-cache` asks the browser to check for a newer
 * version each time, so edited content shows up on the next reload.
 */
export function createFetchReader(base: string = import.meta.env.BASE_URL): TextReader {
  return async (path) => {
    try {
      const response = await fetch(resolveAssetUrl(path, base), {
        cache: 'no-cache',
        headers: { Accept: 'application/json' },
      });
      // The development server answers unknown paths with index.html instead of a 404.
      const type = response.headers.get('content-type') ?? '';
      if (!response.ok || type.includes('text/html')) return undefined;
      return await response.text();
    } catch {
      return undefined;
    }
  };
}
