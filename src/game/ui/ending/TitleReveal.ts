import { element } from '../dom';

/** How long the title stays before the card opens (ms), after its letters are in. */
const HOLD_MS = 2600;
const LETTER_MS = 70;

/**
 * The title, revealed letter by letter with a glow ("Happy 5 Years!"), a heart above it
 * and the date below. It stays until `hide`. Skipping shows it whole at once.
 */
export class TitleReveal {
  private readonly root = element('div', 'title-reveal');
  private readonly heading = element('h1', 'title-reveal__title');
  private readonly subtitle = element('p', 'title-reveal__date');
  private hurry: (() => void) | null = null;
  private shown = false;

  constructor(layer: HTMLElement) {
    this.root.hidden = true;
    this.root.setAttribute('aria-live', 'polite');
    this.root.append(
      element('div', 'title-reveal__glow'),
      element('span', 'title-reveal__heart'),
      this.heading,
      this.subtitle,
    );
    layer.append(this.root);
  }

  get isShowing(): boolean {
    return this.shown;
  }

  /** Reveals the title; resolves once it has been on screen a while (or skipped). */
  play(title: string, subtitle: string, options: { reducedMotion: boolean }): Promise<void> {
    this.shown = true;
    const letters = [...title];
    this.heading.setAttribute('aria-label', title);
    this.heading.replaceChildren(
      ...letters.map((letter, index) => {
        const span = element('span', 'title-reveal__letter', letter === ' ' ? '\u00a0' : letter);
        span.setAttribute('aria-hidden', 'true');
        span.style.setProperty('--i', String(index));
        return span;
      }),
    );
    this.subtitle.textContent = subtitle;
    this.subtitle.hidden = subtitle.trim() === '';
    this.subtitle.style.setProperty('--i', String(letters.length));
    this.root.classList.toggle('is-still', options.reducedMotion);
    this.root.classList.remove('is-leaving', 'is-whole');
    this.root.hidden = false;
    const ms = (options.reducedMotion ? 0 : letters.length * LETTER_MS) + HOLD_MS;
    return new Promise((resolve) => {
      let timer = 0;
      const finish = (): void => {
        window.clearTimeout(timer);
        this.root.classList.add('is-whole');
        this.hurry = null;
        resolve();
      };
      timer = window.setTimeout(finish, ms);
      this.hurry = finish;
    });
  }

  /** Shows it whole now and moves on. */
  skip(): void {
    this.hurry?.();
  }

  /** Fades it away. */
  hide(): void {
    if (!this.shown) return;
    this.shown = false;
    this.hurry?.();
    this.root.classList.add('is-leaving');
    window.setTimeout(() => {
      if (!this.shown) this.root.hidden = true;
    }, 700);
  }

  destroy(): void {
    this.hurry?.();
    this.root.remove();
  }
}
