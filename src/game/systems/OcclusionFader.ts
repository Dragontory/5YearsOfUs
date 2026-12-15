import type * as Phaser from 'phaser';
import { stepAlpha } from '../utils/fade';
import { isHiddenBehind } from '../utils/occlusion';

/** How see-through a prop becomes while the player is behind it. */
const FADED_ALPHA = 0.5;
const FADE_PER_SECOND = 4;

/**
 * Fades tall props (like tree canopies) while the player walks behind them, so the
 * player is never fully hidden. Props must use a bottom origin (y = their base).
 */
export class OcclusionFader {
  private readonly props: Phaser.GameObjects.Image[] = [];

  add(prop: Phaser.GameObjects.Image): void {
    this.props.push(prop);
  }

  update(watched: Phaser.GameObjects.Sprite, deltaMs: number): void {
    const character = watched.getBounds();
    for (const prop of this.props) {
      const hidden = isHiddenBehind(character, watched.y, prop.getBounds(), prop.y);
      const alpha = stepAlpha(prop.alpha, hidden ? FADED_ALPHA : 1, deltaMs, FADE_PER_SECOND);
      if (alpha !== prop.alpha) {
        prop.setAlpha(alpha);
      }
    }
  }
}
