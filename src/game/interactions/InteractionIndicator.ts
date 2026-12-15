import type * as Phaser from 'phaser';
import { indicatorTextureKey } from '../art/proceduralTextures';
import { Depth } from '../systems/depth';
import { stepAlpha } from '../utils/fade';
import type { Point } from '../utils/geometry';
import type { IndicatorIcon } from './types';

/**
 * - hidden: out of range.
 * - nearby: close, but not what interact would use (too far or not faced). Shown faint.
 * - focused: interact would use it now. Shown solid, bobbing gently.
 */
export type IndicatorState = 'hidden' | 'nearby' | 'focused';

const ALPHA: Readonly<Record<IndicatorState, number>> = { hidden: 0, nearby: 0.4, focused: 1 };
const FADE_PER_SECOND = 6;
/** The bob is two whole-pixel positions, like a classic sprite animation. */
const BOB_HALF_PERIOD_MS = 450;

/** Small speech bubble floating above an interactable object. */
export class InteractionIndicator {
  private readonly image: Phaser.GameObjects.Image;
  private readonly reducedMotion: boolean;

  constructor(scene: Phaser.Scene, icon: IndicatorIcon) {
    this.image = scene.add
      .image(0, 0, indicatorTextureKey(icon))
      .setOrigin(0.5, 1)
      .setDepth(Depth.Overhead)
      .setAlpha(0)
      .setVisible(false);
    this.reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  }

  update(anchor: Point, state: IndicatorState, timeMs: number, deltaMs: number): void {
    const alpha = stepAlpha(this.image.alpha, ALPHA[state], deltaMs, FADE_PER_SECOND);
    this.image.setAlpha(alpha).setVisible(alpha > 0);
    if (alpha === 0) return;

    const bob =
      state === 'focused' &&
      !this.reducedMotion &&
      Math.floor(timeMs / BOB_HALF_PERIOD_MS) % 2 === 1
        ? -1
        : 0;
    this.image.setPosition(Math.round(anchor.x), Math.round(anchor.y) + bob);
  }

  destroy(): void {
    this.image.destroy();
  }
}
