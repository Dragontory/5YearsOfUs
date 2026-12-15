import { element } from '../dom';

const FADE_MS = 450;

/**
 * The card shown while travelling between places ("Chapter 3 · Beachwood Park"). It
 * covers the game, so it lives as long as the game does and survives scene changes.
 */
export class TitleCard {
  private readonly root = element('div', 'title-card');
  private readonly kicker = element('div', 'title-card__kicker');
  private readonly title = element('div', 'title-card__title');
  private hideTimer: number | undefined;

  constructor(parent: HTMLElement) {
    this.root.hidden = true;
    this.root.setAttribute('role', 'status');
    this.root.append(this.kicker, this.title, element('div', 'title-card__hearts'));
    parent.append(this.root);
  }

  /** Fades the card in; resolves once it fully covers the game. */
  show(kicker: string | null, title: string): Promise<void> {
    window.clearTimeout(this.hideTimer);
    this.kicker.textContent = kicker ?? '';
    this.kicker.hidden = kicker === null;
    this.title.textContent = title;
    const wasVisible = this.root.classList.contains('is-visible');
    this.root.hidden = false;
    // Apply the hidden state first so the fade runs.
    void this.root.offsetWidth;
    this.root.classList.add('is-visible');
    return wait(wasVisible ? 0 : FADE_MS);
  }

  /** Fades the card out, revealing the game. */
  hide(): void {
    this.root.classList.remove('is-visible');
    window.clearTimeout(this.hideTimer);
    this.hideTimer = window.setTimeout(() => {
      this.root.hidden = true;
    }, FADE_MS);
  }

  destroy(): void {
    window.clearTimeout(this.hideTimer);
    this.root.remove();
  }
}

export function wait(ms: number): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}
