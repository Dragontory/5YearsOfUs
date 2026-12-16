import { element } from '../../dom';
import { MenuList, type MenuItem } from '../MenuList';
import type { MenuKey } from '../menuKeys';
import type { MenuScreen } from '../MenuStack';

export interface TitleScreenOptions {
  readonly title: string;
  /** Shown under "Continue Adventure" (e.g. "Chapter 3"); null when there is no save. */
  readonly continueDetail: string | null;
  /** False when the browser won't keep progress (private browsing). */
  readonly persistent: boolean;
  readonly onContinue: () => void;
  readonly onStart: () => void;
  readonly onSettings: () => void;
  readonly onCredits: () => void;
}

/** The game's title over the animated scene, with the main menu under it. */
export class TitleScreen implements MenuScreen {
  readonly element: HTMLElement;
  private readonly list: MenuList;

  constructor(options: TitleScreenOptions) {
    this.element = element('div', 'title-screen');
    const heading = element('h1', 'title-screen__title', options.title);
    const items: MenuItem[] = [];
    if (options.continueDetail !== null) {
      items.push({
        label: 'Continue Adventure',
        detail: options.continueDetail,
        onSelect: options.onContinue,
      });
    }
    items.push(
      { label: 'Start Adventure', onSelect: options.onStart },
      { label: 'Settings', onSelect: options.onSettings },
      { label: 'Credits', onSelect: options.onCredits },
    );
    this.list = new MenuList(items, 'menu-list--plates');
    this.element.append(heading, this.list.element);
    if (!options.persistent) {
      this.element.append(
        element(
          'p',
          'title-screen__note pixel-plate',
          "This browser isn't saving progress (private browsing?), so it lasts until the tab closes.",
        ),
      );
    }
  }

  handleKey(key: MenuKey): boolean {
    return this.list.handleKey(key);
  }

  activate(): void {
    this.list.focus();
  }

  destroy(): void {}
}
