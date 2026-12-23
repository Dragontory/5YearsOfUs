import { playSound } from '../../audio/soundBoard';
import { menuKeyFor, type MenuKey } from './menuKeys';

/** One screen of the menus: the title menu, settings, the journal… */
export interface MenuScreen {
  readonly element: HTMLElement;
  /**
   * Shown over the screen below instead of replacing it (a confirmation, for example).
   */
  readonly overlay?: boolean;
  /** Handles a key; returns false to leave it to the stack ("back" closes the screen). */
  handleKey(key: MenuKey): boolean;
  /** Called when the screen appears or is uncovered again: focus something. */
  activate(): void;
  destroy(): void;
}

/**
 * The open menu screens, newest on top. The top screen gets every menu key. Keys are
 * read from the page before the game sees them (capture phase, default prevented), so
 * a key used by a menu never also moves the player or reopens the menu.
 */
export class MenuStack {
  private readonly root: HTMLElement;
  private readonly screens: MenuScreen[] = [];
  /** Keys whose press a menu used: their release is hidden from the game too. */
  private readonly usedKeys = new Set<string>();
  private readonly onBackFromRoot: () => void;
  private suspended = false;

  constructor(root: HTMLElement, onBackFromRoot: () => void) {
    this.root = root;
    this.onBackFromRoot = onBackFromRoot;
    window.addEventListener('keydown', this.handleKeyDown, true);
    window.addEventListener('keyup', this.handleKeyUp, true);
  }

  get top(): MenuScreen | undefined {
    return this.screens[this.screens.length - 1];
  }

  push(screen: MenuScreen): void {
    const below = this.top;
    if (below && !screen.overlay) below.element.hidden = true;
    this.screens.push(screen);
    this.root.append(screen.element);
    screen.activate();
  }

  /** Closes the top screen and returns to the one below. */
  pop(): void {
    const screen = this.screens.pop();
    if (!screen) return;
    screen.destroy();
    screen.element.remove();
    const below = this.top;
    if (below) {
      below.element.hidden = false;
      below.activate();
    }
  }

  /** While suspended (e.g. the photo viewer is open), keys go to the game as usual. */
  setSuspended(suspended: boolean): void {
    this.suspended = suspended;
  }

  destroy(): void {
    window.removeEventListener('keydown', this.handleKeyDown, true);
    window.removeEventListener('keyup', this.handleKeyUp, true);
    while (this.screens.length > 0) {
      const screen = this.screens.pop();
      screen?.destroy();
      screen?.element.remove();
    }
  }

  private readonly handleKeyDown = (event: KeyboardEvent): void => {
    const screen = this.top;
    if (this.suspended || !screen) return;
    const key = menuKeyFor(event);
    if (!key) return;
    event.preventDefault();
    this.usedKeys.add(event.code);
    // Held keys repeat: fine for moving through a list, never for choosing.
    if (event.repeat && (key === 'confirm' || key === 'back')) return;
    if (screen.handleKey(key)) return;
    if (key === 'back') {
      playSound('menu-back');
      if (this.screens.length > 1) this.pop();
      else this.onBackFromRoot();
    }
  };

  private readonly handleKeyUp = (event: KeyboardEvent): void => {
    if (this.usedKeys.delete(event.code)) event.preventDefault();
  };
}
