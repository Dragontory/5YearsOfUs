import type { PixelBuffer } from './pixelBuffer';

/** Encodes pixel art as a PNG data URL, for use in DOM elements and CSS. Browser only. */
export function toDataUrl(art: PixelBuffer): string {
  const canvas = document.createElement('canvas');
  canvas.width = art.width;
  canvas.height = art.height;
  const ctx = canvas.getContext('2d');
  if (ctx) art.draw(ctx);
  return canvas.toDataURL();
}

/** Pictures already encoded this session, by name. */
const encoded = new Map<string, string>();

/**
 * The art's data URL, painted and encoded only the first time it is asked for by this
 * name in the session (encoding a PNG is slow, especially on phones), then shared by
 * every place and screen that shows it. The art must be the same for the same name.
 */
export function cachedDataUrl(name: string, paint: () => PixelBuffer): string {
  let url = encoded.get(name);
  if (url === undefined) {
    url = toDataUrl(paint());
    encoded.set(name, url);
  }
  return url;
}
