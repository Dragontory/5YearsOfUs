import { describe, expect, it } from 'vitest';
import { devicePixels, setThumbnailScale, thumbnailSize } from '../src/game/ui/photos/thumbnails';

describe('photo thumbnails', () => {
  it('copies a big photo at the size it is shown, keeping its shape', () => {
    expect(thumbnailSize(4032, 3024, 720)).toEqual({ width: 720, height: 540 });
    expect(thumbnailSize(3024, 4032, 720)).toEqual({ width: 540, height: 720 });
  });

  it('leaves photos that are already about that small alone', () => {
    expect(thumbnailSize(800, 600, 720)).toBeNull();
    expect(thumbnailSize(640, 480, 720)).toBeNull();
    expect(thumbnailSize(0, 0, 720)).toBeNull();
  });

  it('works out the size from the game pixels, the scale and the screen', () => {
    setThumbnailScale(4);
    // The montage's photo is 120 game pixels wide: 480 screen pixels at ×4.
    expect(devicePixels(120)).toBe(480);
    setThumbnailScale(100);
    expect(devicePixels(180)).toBe(2048);
    setThumbnailScale(0.1);
    expect(devicePixels(32)).toBe(64);
    setThumbnailScale(1);
  });
});
