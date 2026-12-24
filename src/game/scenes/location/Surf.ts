import { getServices } from '../../services';
import type * as Phaser from 'phaser';
import { paintSurf, type SurfPictures } from '../../art/terrain';
import type { MapDefinition } from '../../maps/mapTypes';
import { Depth } from '../../systems/depth';

/** One wave: washing up and drawing back (ms), then a calm moment before the next. */
export const WAVE_MS = 2600;
export const WAVE_PERIOD_MS = 4200;

/**
 * How far a set of waves has washed up, 0–1, at a moment: up and back in WAVE_MS, then
 * calm until the next. Each set starts a little after the one before.
 */
export function waveAt(clock: number, set: number): number {
  const t = (((clock + set * 1400) % WAVE_PERIOD_MS) + WAVE_PERIOD_MS) % WAVE_PERIOD_MS;
  return t < WAVE_MS ? Math.sin((Math.PI * t) / WAVE_MS) : 0;
}

/** Where each map's waves go, worked out once (the textures are kept too). */
const placed = new Map<string, Pick<SurfPictures, 'x' | 'y'> & { readonly count: number }>();

/**
 * Waves washing up the beach wherever the map has ocean: sheets of water with foam at
 * their edge, fading in and out over the wet sand, a few stretches of shore at a time.
 * With reduced motion the sea is calm.
 */
export class Surf {
  private readonly images: Phaser.GameObjects.Image[] = [];
  private clock = 0;
  private reduced = false;

  constructor(scene: Phaser.Scene, map: MapDefinition) {
    const key = (layer: number): string => `surf-${map.id}-${layer}`;
    let where = placed.get(map.id);
    // Painted again if the pictures were let go since the last visit.
    if (!where || (where.count > 0 && !scene.textures.exists(key(0)))) {
      const surf = paintSurf(map);
      where = { x: surf?.x ?? 0, y: surf?.y ?? 0, count: surf?.layers.length ?? 0 };
      placed.set(map.id, where);
      surf?.layers.forEach((layer, index) => {
        if (scene.textures.exists(key(index))) return;
        const texture = scene.textures.createCanvas(key(index), layer.width, layer.height);
        if (!texture) return;
        texture
          .getContext()
          .putImageData(
            new ImageData(new Uint8ClampedArray(layer.data), layer.width, layer.height),
            0,
            0,
          );
        texture.refresh();
      });
    }
    for (let index = 0; index < where.count; index++) {
      getServices(scene).placeTextures.claim(key(index));
      if (!scene.textures.exists(key(index))) continue;
      this.images.push(
        scene.add
          .image(where.x, where.y, key(index))
          .setOrigin(0, 0)
          .setDepth(Depth.Ground + 1)
          .setAlpha(0),
      );
    }
  }

  /** How many sets of waves there are (none without sea). */
  get sets(): number {
    return this.images.length;
  }

  /** How far each set has washed up, 0–1 (for tests and checks). */
  get levels(): number[] {
    return this.images.map((image) => image.alpha);
  }

  setReducedMotion(reduced: boolean): void {
    this.reduced = reduced;
    if (reduced) for (const image of this.images) image.setAlpha(0);
  }

  update(delta: number): void {
    if (this.reduced || this.images.length === 0) return;
    this.clock += delta;
    this.images.forEach((image, set) => image.setAlpha(waveAt(this.clock, set)));
  }

  destroy(): void {
    for (const image of this.images) image.destroy();
    this.images.length = 0;
  }
}
