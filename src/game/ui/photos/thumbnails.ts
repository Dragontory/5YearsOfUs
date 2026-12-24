/**
 * Small copies of photos for the places that show them small (the journal, galleries,
 * the card, the memories coming together at the end). A phone photo decodes to tens of
 * megabytes however small it is drawn, and the montage shows every memory at once, which
 * can run a phone out of memory; a copy the size it is shown at takes a few hundred
 * kilobytes. The photo viewer still shows the photo itself.
 */

/** The size to copy a photo at so its long side is `maxSide` pixels; null if already small. */
export function thumbnailSize(
  width: number,
  height: number,
  maxSide: number,
): { width: number; height: number } | null {
  const long = Math.max(width, height);
  if (long <= 0 || long <= maxSide * 1.15) return null;
  const scale = maxSide / long;
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  };
}

/** How many screen pixels one game pixel takes in the interface right now. */
let gamePixel = 1;

/** Kept up to date by the interface layer as the game is scaled. */
export function setThumbnailScale(cssPixelsPerGamePixel: number): void {
  gamePixel = cssPixelsPerGamePixel;
}

/** Device pixels for something `side` game pixels long, on this screen, within limits. */
export function devicePixels(side: number): number {
  const ratio = typeof window === 'undefined' ? 1 : window.devicePixelRatio || 1;
  return Math.min(2048, Math.max(64, Math.ceil(side * gamePixel * ratio)));
}

const copies = new Map<string, Promise<string>>();

/** Photos are copied two at a time, so a dozen full-size photos are never open at once. */
const AT_ONCE = 2;
let running = 0;
const waiting: (() => void)[] = [];

async function inTurn<T>(work: () => Promise<T>): Promise<T> {
  if (running >= AT_ONCE) await new Promise<void>((resolve) => waiting.push(resolve));
  running++;
  try {
    return await work();
  } finally {
    running--;
    waiting.shift()?.();
  }
}

/**
 * A URL for the photo at `url`, at most `maxSide` pixels on its long side: a small copy
 * made once a session, or the photo itself if it is small already or can't be copied.
 * A photo that fails to load also gives its own URL, so the caller's error handling
 * (the "coming soon" picture) still works.
 */
export function thumbnailUrl(url: string, maxSide: number): Promise<string> {
  const key = `${maxSide}|${url}`;
  let copy = copies.get(key);
  if (!copy) {
    copy = inTurn(() => makeCopy(url, maxSide)).catch(() => url);
    copies.set(key, copy);
  }
  return copy;
}

async function makeCopy(url: string, maxSide: number): Promise<string> {
  const image = new Image();
  image.decoding = 'async';
  image.src = url;
  await image.decode();
  const size = thumbnailSize(image.naturalWidth, image.naturalHeight, maxSide);
  if (!size) return url;
  const canvas = document.createElement('canvas');
  canvas.width = size.width;
  canvas.height = size.height;
  const context = canvas.getContext('2d');
  if (!context) return url;
  context.imageSmoothingEnabled = true;
  context.imageSmoothingQuality = 'high';
  context.drawImage(image, 0, 0, size.width, size.height);
  // Photos with see-through parts stay PNG; the rest become small JPEGs.
  const type = /\.png$/i.test(url.split('?')[0] ?? '') ? 'image/png' : 'image/jpeg';
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, 0.9));
  return blob ? URL.createObjectURL(blob) : url;
}
