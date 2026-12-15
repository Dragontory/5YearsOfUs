import type * as Phaser from 'phaser';
import { TextureKeys } from '../art/proceduralTextures';
import { Depth } from '../systems/depth';
import type { Rect } from '../utils/geometry';

const SHAKE_OFFSETS = [1, -1, 1, -1, 1, 0];
const SHAKE_STEP_MS = 45;
const shaking = new WeakSet<Phaser.GameObjects.Image>();

/**
 * Wiggles a prop one pixel left and right, like a rustling bush. Resolves when done.
 * Meant for static props; physics-driven sprites would fight their bodies.
 */
export function shake(scene: Phaser.Scene, target: Phaser.GameObjects.Image): Promise<void> {
  if (shaking.has(target)) {
    return Promise.resolve();
  }
  shaking.add(target);
  const baseX = target.x;
  return new Promise((resolve) => {
    let step = 0;
    scene.time.addEvent({
      delay: SHAKE_STEP_MS,
      repeat: SHAKE_OFFSETS.length - 1,
      callback: () => {
        target.x = baseX + (SHAKE_OFFSETS[step] ?? 0);
        step++;
        if (step === SHAKE_OFFSETS.length) {
          shaking.delete(target);
          resolve();
        }
      },
    });
  });
}

/** Little twinkles rising from an area, e.g. flowers being admired. Doesn't wait. */
export function sparkle(scene: Phaser.Scene, area: Rect): void {
  const count = Math.min(14, Math.max(5, Math.round((area.width * area.height) / 1200)));
  for (let i = 0; i < count; i++) {
    const x = Math.round(area.x + Math.random() * area.width);
    const y = Math.round(area.y + Math.random() * area.height);
    const star = scene.add
      .image(x, y, TextureKeys.Sparkle)
      .setDepth(Depth.Overhead - 1)
      .setAlpha(0);
    scene.tweens.add({
      targets: star,
      y: y - 8,
      alpha: { from: 1, to: 0 },
      delay: i * 70,
      duration: 650,
      ease: 'Sine.easeOut',
      onComplete: () => star.destroy(),
    });
  }
}
