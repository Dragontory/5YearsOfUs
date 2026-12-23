import type * as Phaser from 'phaser';
import type { Emote } from '../../art/indicatorArt';
import { emoteTextureKey } from '../../art/proceduralTextures';
import type { Expression } from '../../characters/expressions';
import type { Character } from '../../entities/Character';
import { Depth } from '../../systems/depth';

/** The bubble each expression shows over the speaker (none for neutral). */
const EMOTE_FOR: Readonly<Partial<Record<Expression, Emote>>> = {
  happy: 'happy',
  blush: 'blush',
  surprised: 'surprised',
  thinking: 'thinking',
  sad: 'sad',
};
const SHOW_MS = 1700;

/**
 * A little bubble over whoever is speaking (a note, a heart, "!", "?" or a tear), when
 * their expression changes: the world shows it as well as the portrait.
 */
export class Emotes {
  private readonly scene: Phaser.Scene;
  private readonly reduced: () => boolean;
  private bubble: Phaser.GameObjects.Image | null = null;
  private over: Character | null = null;
  private last = '';
  private timer: Phaser.Time.TimerEvent | null = null;

  constructor(scene: Phaser.Scene, reduced: () => boolean) {
    this.scene = scene;
    this.reduced = reduced;
  }

  /** A line begins: `speaker` (if in the world) with `expression`; null when it closes. */
  line(speaker: Character | undefined, expression: Expression | undefined): void {
    const key = speaker && expression ? `${speaker.definition.id}:${expression}` : '';
    if (key === this.last) return;
    this.last = key;
    const emote = expression ? EMOTE_FOR[expression] : undefined;
    if (!speaker || !emote) return;
    this.hide();
    this.over = speaker;
    const bubble = this.scene.add
      .image(0, 0, emoteTextureKey(emote))
      .setOrigin(0.5, 1)
      .setDepth(Depth.Overhead + 40);
    this.bubble = bubble;
    this.place();
    if (!this.reduced()) {
      bubble.setScale(0.3);
      this.scene.tweens.add({ targets: bubble, scale: 1, duration: 220, ease: 'Back.easeOut' });
    }
    this.timer = this.scene.time.delayedCall(SHOW_MS, () => {
      this.timer = null;
      if (this.bubble !== bubble) return;
      this.scene.tweens.add({
        targets: bubble,
        alpha: 0,
        y: bubble.y - 3,
        duration: 260,
        onComplete: () => {
          if (this.bubble === bubble) this.hide();
        },
      });
    });
  }

  /** The dialogue closed: the next line starts fresh. */
  reset(): void {
    this.last = '';
  }

  /** Call every frame: the bubble follows its speaker. */
  update(): void {
    if (this.bubble && this.bubble.alpha === 1) this.place();
  }

  destroy(): void {
    this.hide();
  }

  private place(): void {
    const { bubble, over } = this;
    if (!bubble || !over) return;
    bubble.setPosition(Math.round(over.x + 7), Math.round(over.y - over.height - 1));
  }

  private hide(): void {
    this.timer?.remove();
    this.timer = null;
    this.bubble?.destroy();
    this.bubble = null;
    this.over = null;
  }
}
