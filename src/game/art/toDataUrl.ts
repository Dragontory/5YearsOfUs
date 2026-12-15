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
