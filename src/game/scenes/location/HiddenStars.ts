import type * as Phaser from 'phaser';
import { TextureKeys } from '../../art/textureKeys';
import { sparkle } from '../../interactions/effects';
import type { MapDefinition, MapStar } from '../../maps/mapTypes';
import { Depth } from '../../systems/depth';
import type { Point } from '../../utils/geometry';
import { playSound } from '../../audio/soundBoard';

const TILE = 16;
/** A star begins to brighten when she comes within this distance (px, 4 tiles). */
export const NOTICE_RADIUS = 64;
/** And she picks it up when her feet come this near its middle (px). */
export const FOUND_RADIUS = 8;
/** How faintly an unnoticed star glints (alpha), and how it breathes about that. */
const FAINT = 0.16;
const GLINT = 0.12;
const GOLD = 0xffd56a;

/**
 * How close she is to a star, from 0 (beyond NOTICE_RADIUS) to 1 (about to pick it up),
 * easing in, so a star stays subtle until she is really near.
 */
export function starNearness(distance: number): number {
  const t = (NOTICE_RADIUS - distance) / (NOTICE_RADIUS - FOUND_RADIUS * 1.5);
  const clamped = Math.max(0, Math.min(1, t));
  return clamped * clamped * (3 - 2 * clamped);
}

interface Placed {
  readonly star: MapStar;
  readonly image: Phaser.GameObjects.Image;
  readonly glow: Phaser.GameObjects.Image;
  readonly phase: number;
  /** ms until its next little sparkle when she is near. */
  wait: number;
}

/**
 * The map's hidden stars still to be found (see map `stars` and secrets.json): each lies
 * on the ground, a barely-there glint until she comes near, when it brightens, glows
 * and sparkles. Walking onto one finds it. Not part of the story: nothing else in the
 * game mentions them until one is found.
 */
export class HiddenStars {
  private readonly scene: Phaser.Scene;
  private readonly placed: Placed[] = [];
  private reduced = false;
  private clock = 0;

  constructor(scene: Phaser.Scene, map: MapDefinition, isFound: (id: string) => boolean) {
    this.scene = scene;
    map.stars.forEach((star, index) => {
      if (isFound(star.id)) return;
      const x = star.x * TILE + TILE / 2;
      const y = star.y * TILE + TILE / 2 + 2;
      this.placed.push({
        star,
        image: scene.add
          .image(x, y, TextureKeys.HiddenStar)
          .setDepth(Depth.Shadows + 10)
          .setAlpha(FAINT),
        glow: scene.add
          .image(x, y, TextureKeys.LightGlow)
          .setTint(GOLD)
          .setBlendMode('ADD')
          .setDepth(Depth.Overhead + 52)
          .setAlpha(0)
          .setVisible(false),
        phase: index * 2.3,
        wait: 400,
      });
    });
  }

  /** Stars here still to be found. */
  get remaining(): number {
    return this.placed.length;
  }

  setReducedMotion(reduced: boolean): void {
    this.reduced = reduced;
  }

  /**
   * Call every frame with where her feet are. Returns the star she has walked onto (if
   * `canFind`: she is free to move), which stays put until `celebrate` takes it away.
   */
  update(delta: number, feet: Point, canFind: boolean): MapStar | undefined {
    this.clock += delta / 1000;
    let reached: MapStar | undefined;
    for (const placed of this.placed) {
      const { image, glow } = placed;
      const distance = Math.hypot(feet.x - image.x, feet.y - image.y);
      const near = starNearness(distance);
      const glint = this.reduced
        ? 0
        : GLINT * (0.5 + 0.5 * Math.sin(this.clock * 2.1 + placed.phase)) ** 6;
      image.setAlpha(Math.min(1, FAINT + glint + near * (1 - FAINT)));
      image.setScale(1 + near * 0.15 * (this.reduced ? 0 : Math.sin(this.clock * 4)));
      glow
        .setVisible(near > 0)
        .setAlpha(near * 0.55)
        .setScale((10 + near * 12) / 32);
      if (near > 0.35 && !this.reduced) {
        placed.wait -= delta;
        if (placed.wait <= 0) {
          placed.wait = 520 + ((placed.phase * 997) % 400);
          sparkle(this.scene, { x: image.x - 6, y: image.y - 8, width: 12, height: 8 });
        }
      }
      if (canFind && !reached && distance <= FOUND_RADIUS) reached = placed.star;
    }
    return reached;
  }

  /**
   * The star she found rises from the ground, turning and shining, and bursts into
   * sparkles; then it's gone. Resolves when done (at once with reduced motion).
   */
  celebrate(id: string): Promise<void> {
    const index = this.placed.findIndex((placed) => placed.star.id === id);
    const placed = this.placed[index];
    if (!placed) return Promise.resolve();
    this.placed.splice(index, 1);
    playSound('star');
    const { image, glow } = placed;
    image.setAlpha(1).setDepth(Depth.Overhead + 53);
    glow.setVisible(true).setAlpha(0.7);
    if (this.reduced) {
      image.destroy();
      glow.destroy();
      return Promise.resolve();
    }
    return new Promise((resolve) => {
      this.scene.tweens.add({
        targets: [image, glow],
        y: image.y - 22,
        duration: 900,
        ease: 'Sine.easeOut',
      });
      this.scene.tweens.add({ targets: image, angle: 360, scale: 1.6, duration: 900 });
      this.scene.tweens.add({
        targets: glow,
        scale: 48 / 32,
        alpha: 0.9,
        duration: 900,
        onComplete: () => {
          sparkle(this.scene, { x: image.x - 16, y: image.y - 16, width: 32, height: 24 });
          this.scene.tweens.add({
            targets: [image, glow],
            alpha: 0,
            scale: 0.4,
            duration: 350,
            onComplete: () => {
              image.destroy();
              glow.destroy();
              resolve();
            },
          });
        },
      });
    });
  }

  destroy(): void {
    for (const { image, glow } of this.placed) {
      image.destroy();
      glow.destroy();
    }
    this.placed.length = 0;
  }
}
