import type { PixelBuffer } from './pixelBuffer';

/** A new canvas holding the art (fast path for large, hex-colored art). */
export function toCanvas(art: PixelBuffer): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = art.width;
  canvas.height = art.height;
  canvas.getContext('2d')?.putImageData(new ImageData(art.toRgba(), art.width, art.height), 0, 0);
  return canvas;
}
