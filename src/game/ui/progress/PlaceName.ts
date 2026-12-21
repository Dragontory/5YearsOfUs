import { element } from '../dom';

const SHOW_MS = 2400;
const FADE_MS = 400;

/**
 * The name of the part of a place she has just walked into ("Solon"), shown briefly at
 * the top of the screen. A new name replaces the one showing. While a notice has the
 * top of the screen (`hold`), the name showing fades early and a new one waits its turn.
 */
export class PlaceName {
  private readonly parent: HTMLElement;
  private current: HTMLElement | null = null;
  private timers: number[] = [];
  private held = false;
  private waiting: string | null = null;

  constructor(parent: HTMLElement) {
    this.parent = parent;
  }

  show(name: string): void {
    if (this.held) {
      this.waiting = name;
      return;
    }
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

  /** Make way for a notice (`true`), or show a name that waited (`false`). */
  hold(held: boolean): void {
    this.held = held;
    if (held) {
      this.leave();
      return;
    }
    const name = this.waiting;
    this.waiting = null;
    if (name !== null) this.show(name);
  }

  /** The name showing now, if any (for tests and the dev overlay). */
  get text(): string | null {
    return this.current?.textContent ?? null;
  }

  destroy(): void {
    this.waiting = null;
    this.clear();
  }

  private leave(): void {
    const root = this.current;
    if (!root || root.classList.contains('is-leaving')) return;
    for (const timer of this.timers) window.clearTimeout(timer);
    root.classList.add('is-leaving');
    this.timers = [window.setTimeout(() => this.clear(), FADE_MS)];
  }

  private clear(): void {
    for (const timer of this.timers) window.clearTimeout(timer);
    this.timers = [];
    this.current?.remove();
    this.current = null;
  }
}
