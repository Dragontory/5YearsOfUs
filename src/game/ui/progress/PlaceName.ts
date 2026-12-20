import { element } from '../dom';

const SHOW_MS = 2400;
const FADE_MS = 400;

/**
 * The name of the part of a place she has just walked into ("Solon"), shown briefly at
 * the top of the screen. A new name replaces the one showing.
 */
export class PlaceName {
  private readonly parent: HTMLElement;
  private current: HTMLElement | null = null;
  private timers: number[] = [];

  constructor(parent: HTMLElement) {
    this.parent = parent;
  }

  show(name: string): void {
    this.clear();
    const root = element('div', 'place-name');
    root.setAttribute('role', 'status');
    root.append(element('div', 'place-name__text', name));
    this.parent.append(root);
    this.current = root;
    this.timers.push(
      window.setTimeout(() => {
        root.classList.add('is-leaving');
        this.timers.push(window.setTimeout(() => this.clear(), FADE_MS));
      }, SHOW_MS),
    );
  }

  /** The name showing now, if any (for tests and the dev overlay). */
  get text(): string | null {
    return this.current?.textContent ?? null;
  }

  destroy(): void {
    this.clear();
  }

  private clear(): void {
    for (const timer of this.timers) window.clearTimeout(timer);
    this.timers = [];
    this.current?.remove();
    this.current = null;
  }
}
