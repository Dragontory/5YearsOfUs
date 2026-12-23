import type * as Phaser from 'phaser';
import type { Surface } from '../../audio/surfaces';
import { Depth } from '../../systems/depth';
import { FACING_VECTORS, type Facing } from '../../utils/facing';

/** The color of the ground kicked up, by surface. */
const DUST_COLORS: Partial<Record<Surface, number>> = {
  dirt: 0xc9a981,
  sand: 0xf0dfb8,
};
const PUFF_MS = 420;
/** The most specks in the air at once (the rest wait for one to settle). */
const MAX_SPECKS = 36;

/**
 * Little puffs of dust behind the heels on dirt paths and sand: a few pixels each,
 * drifting up and fading. None with reduced motion.
 */
export class Dust {
  private readonly scene: Phaser.Scene;
  private readonly reduced: () => boolean;
  private live = 0;

  constructor(scene: Phaser.Scene, reduced: () => boolean) {
    this.scene = scene;
    this.reduced = reduced;
  }

  puff(x: number, y: number, facing: Facing, surface: Surface): void {
    const color = DUST_COLORS[surface];
    if (color === undefined || this.reduced() || this.live > MAX_SPECKS - 3) return;
    const back = FACING_VECTORS[facing];
    for (let i = 0; i < 3; i++) {
      const speck = this.scene.add
        .rectangle(
          Math.round(x - back.x * 3 + (Math.random() - 0.5) * 6),
          Math.round(y - 1 - back.y * 2),
          1,
          1,
          color,
        )
        .setOrigin(0, 0)
        .setAlpha(0.85)
        .setDepth(Depth.Shadows + 1);
      this.live++;
      this.scene.tweens.add({
        targets: speck,
        x: speck.x - back.x * 3 + (Math.random() - 0.5) * 4,
        y: speck.y - 2 - Math.random() * 3,
        alpha: 0,
        duration: PUFF_MS + Math.random() * 160,
        ease: 'Sine.easeOut',
        onComplete: () => {
          speck.destroy();
          this.live--;
        },
      });
    }
  }
}
