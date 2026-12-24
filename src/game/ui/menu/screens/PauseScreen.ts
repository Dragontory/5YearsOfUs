import { element } from '../../dom';
import { UI_TEXT } from '../../strings';
import { MenuList } from '../MenuList';
import type { MenuKey } from '../menuKeys';
import type { MenuScreen } from '../MenuStack';
import { createPanel } from '../panel';

export interface PauseScreenOptions {
  /** Where she is, e.g. "Chapter 2 · Thornton Park Ice Arena". */
  readonly place: string;
  /** e.g. "1/2 memories found" (drawn with a heart); omitted outside the story. */
  readonly status?: string;
  readonly onResume: () => void;
  /** The map of this place (and its hint); left out where there's no map. */
  readonly onAreaMap?: () => void;
  readonly onHint?: () => void;
  readonly onJournal: () => void;
  readonly onMap: () => void;
  readonly onSettings: () => void;
  readonly onMainMenu: () => void;
}

/** The pause menu. Escape (or the close button) resumes. */
export class PauseScreen implements MenuScreen {
  readonly element: HTMLElement;
  private readonly list: MenuList;

  constructor(options: PauseScreenOptions) {
    const { screen, body } = createPanel({
      title: 'Paused',
      className: 'pause-menu',
      onClose: options.onResume,
      veil: true,
    });
    this.element = screen;
    body.append(element('p', 'pause-menu__place', options.place));
    if (options.status) body.append(element('p', 'pause-menu__status', options.status));
    this.list = new MenuList([
      { label: 'Resume', onSelect: options.onResume },
      ...(options.onAreaMap
        ? [{ label: UI_TEXT.areaMap.menuItem, onSelect: options.onAreaMap }]
        : []),
      ...(options.onHint ? [{ label: UI_TEXT.hints.menuItem, onSelect: options.onHint }] : []),
      { label: 'Memory Journal', onSelect: options.onJournal },
      { label: 'Chapter Map', onSelect: options.onMap },
      { label: 'Settings', onSelect: options.onSettings },
      { label: 'Main Menu', onSelect: options.onMainMenu },
    ]);
    body.append(this.list.element);
  }

  handleKey(key: MenuKey): boolean {
    return this.list.handleKey(key);
  }

  activate(): void {
    this.list.focus();
  }

  destroy(): void {}
}
