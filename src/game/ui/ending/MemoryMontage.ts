import type { MontageCard } from '../../content/memories';
import { element, pointerButton } from '../dom';
import { photoThumbnail } from '../menu/screens/photoThumbnail';
import { UI_TEXT } from '../strings';

/** How long each memory has the middle of the screen (ms): quicker when there are many. */
export function montageStepMs(count: number): number {
  return Math.round(Math.min(1800, Math.max(1100, 28000 / Math.max(1, count))));
}

/**
 * Where the n-th of `count` memories settles, as offsets from the middle in fractions of
 * the stage (within ±0.42 across, ±0.38 down), and its tilt in degrees. A sunflower
 * spiral: spread evenly over the whole screen, the first ones nearest the middle.
 */
export function montageSpot(index: number, count: number): { x: number; y: number; tilt: number } {
  const angle = index * 2.39996 + 0.6;
  const reach = Math.sqrt((index + 0.5) / Math.max(1, count));
  return {
    x: Math.cos(angle) * reach * 0.42,
    y: Math.sin(angle) * reach * 0.38,
    tilt: ((index * 37) % 15) - 7,
  };
}

/**
 * The memories along the way, one after another: each photo comes to the middle of the
 * screen with its title and place, then shrinks away among the others, until they make
 * a collage over the whole screen. Then it fades. A Skip button (or Escape, through `skip`) ends it.
 */
export class MemoryMontage {
  private readonly root = element('div', 'montage');
  private readonly stage = element('div', 'montage__stage');
  private playing = false;
  private skipped = false;
  /** Ends the current wait early (skipping). */
  private hurry: (() => void) | null = null;

  constructor(layer: HTMLElement) {
    this.root.hidden = true;
    this.root.setAttribute('aria-live', 'polite');
    const skip = pointerButton('montage__skip pixel-plate', UI_TEXT.ending.skip, () => this.skip());
    skip.textContent = UI_TEXT.ending.skip;
    this.root.append(element('div', 'montage__backdrop'), this.stage, skip);
    layer.append(this.root);
  }

  get isPlaying(): boolean {
    return this.playing;
  }

  /** Plays the memories; resolves once they have faded (or been skipped). */
  async play(cards: readonly MontageCard[], options: { reducedMotion: boolean }): Promise<void> {
    if (this.playing || cards.length === 0) return;
    this.playing = true;
    this.skipped = false;
    this.stage.replaceChildren();
    this.root.classList.toggle('is-still', options.reducedMotion);
    this.root.classList.remove('is-leaving');
    this.root.hidden = false;
    const step = montageStepMs(cards.length);
    try {
      await this.wait(500);
      let previous: HTMLElement | null = null;
      for (const [index, card] of cards.entries()) {
        if (this.skipped) break;
        previous?.classList.add('is-settled');
        previous = this.card(card, index, cards.length);
        this.stage.append(previous);
        await this.wait(step);
      }
      previous?.classList.add('is-settled');
      await this.wait(1400);
      this.root.classList.add('is-leaving');
      await this.wait(options.reducedMotion ? 200 : 700, true);
    } finally {
      this.root.hidden = true;
      this.stage.replaceChildren();
      this.hurry = null;
      this.playing = false;
    }
  }

  skip(): void {
    if (!this.playing) return;
    this.skipped = true;
    this.hurry?.();
  }

  destroy(): void {
    this.skip();
    this.root.remove();
  }

  private card(card: MontageCard, index: number, count: number): HTMLElement {
    const spot = montageSpot(index, count);
    const node = element('figure', 'montage__card');
    node.style.setProperty('--x', String(spot.x));
    node.style.setProperty('--y', String(spot.y));
    node.style.setProperty('--tilt', `${spot.tilt}deg`);
    node.style.setProperty('--arrive-tilt', `${index % 2 === 0 ? -3 : 3}deg`);
    const caption = element('figcaption', 'montage__caption');
    caption.append(
      element('span', 'montage__title', card.title),
      element(
        'span',
        'montage__place',
        card.chapter !== undefined
          ? `${UI_TEXT.chapterLabel(card.chapter)} · ${card.place}`
          : card.place,
      ),
    );
    node.append(photoThumbnail(card.photo, 'montage__photo', 120), caption);
    return node;
  }

  /** Waits, unless skipped (`always`: even then, for the fade). */
  private wait(ms: number, always = false): Promise<void> {
    if (this.skipped && !always) return Promise.resolve();
    return new Promise((resolve) => {
      let timer = 0;
      const finish = (): void => {
        window.clearTimeout(timer);
        this.hurry = null;
        resolve();
      };
      timer = window.setTimeout(finish, ms);
      this.hurry = always ? null : finish;
    });
  }
}
