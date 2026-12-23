import { playSound } from '../../audio/soundBoard';
import { element } from '../dom';
import type { MenuKey } from './menuKeys';

export interface MenuItem {
  readonly label: string;
  /** A second, smaller line (e.g. "Chapter 3"). */
  readonly detail?: string;
  readonly disabled?: boolean;
  readonly onSelect: () => void;
}

/**
 * A vertical list of choices. The selected one has keyboard focus and a heart beside
 * it; the arrow keys (or W/S) move, E/Space/Enter choose, and pointing or tapping works
 * too. Disabled choices are skipped.
 */
export class MenuList {
  readonly element: HTMLElement;
  private readonly buttons: HTMLButtonElement[] = [];
  private readonly items: readonly MenuItem[];
  private index = 0;

  constructor(items: readonly MenuItem[], className = '') {
    this.items = items;
    this.element = element('div', `menu-list ${className}`.trim());
    this.element.setAttribute('role', 'menu');
    items.forEach((item, index) => {
      const button = element('button', 'menu-item');
      button.type = 'button';
      button.setAttribute('role', 'menuitem');
      button.append(element('span', 'menu-item__label', item.label));
      if (item.detail) button.append(element('span', 'menu-item__detail', item.detail));
      if (item.disabled) {
        button.setAttribute('aria-disabled', 'true');
        button.classList.add('is-disabled');
      }
      button.addEventListener('click', () => this.choose(index));
      button.addEventListener('pointermove', () => {
        if (!item.disabled && index !== this.index) {
          this.select(index);
          playSound('menu-move', { volume: 0.6 });
        }
      });
      button.addEventListener('focus', () => this.mark(index));
      this.buttons.push(button);
      this.element.append(button);
    });
    this.index = Math.max(0, this.firstEnabled(0, 1));
    this.mark(this.index);
  }

  get selectedIndex(): number {
    return this.index;
  }

  /** Focuses the selected choice (or the given one). */
  focus(index = this.index): void {
    this.select(index);
  }

  handleKey(key: MenuKey): boolean {
    switch (key) {
      case 'up':
        this.move(this.firstEnabled(this.index - 1, -1));
        return true;
      case 'down':
        this.move(this.firstEnabled(this.index + 1, 1));
        return true;
      case 'confirm':
        this.choose(this.index);
        return true;
      default:
        return false;
    }
  }

  private choose(index: number): void {
    const item = this.items[index];
    if (!item || item.disabled) {
      if (item) playSound('blocked', { volume: 0.6 });
      return;
    }
    this.select(index);
    playSound('menu-select');
    item.onSelect();
  }

  private move(index: number): void {
    if (index >= 0 && index !== this.index) playSound('menu-move');
    this.select(index);
  }

  private select(index: number): void {
    if (index < 0) return;
    this.mark(index);
    this.buttons[index]?.focus({ preventScroll: true });
  }

  private mark(index: number): void {
    this.index = index;
    this.buttons.forEach((button, i) => button.classList.toggle('is-selected', i === index));
  }

  /** The first enabled choice from `start` in `step` direction, wrapping around. */
  private firstEnabled(start: number, step: 1 | -1): number {
    const count = this.items.length;
    for (let i = 0; i < count; i++) {
      const index = (((start + i * step) % count) + count) % count;
      if (!this.items[index]?.disabled) return index;
    }
    return -1;
  }
}
