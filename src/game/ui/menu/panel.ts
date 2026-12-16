import { element, pointerButton } from '../dom';

export interface Panel {
  /** Fills the game area and centers the panel. */
  readonly screen: HTMLElement;
  readonly panel: HTMLElement;
  readonly body: HTMLElement;
}

/**
 * A titled pixel panel centered over the game, with a close button for pointer and
 * touch users (keyboard users press Escape).
 */
export function createPanel(options: {
  readonly title: string;
  readonly className: string;
  readonly onClose?: () => void;
  /** Covers what is below with a soft veil. */
  readonly veil?: boolean;
}): Panel {
  const screen = element('div', `menu-screen${options.veil ? ' menu-screen--veil' : ''}`);
  const panel = element('section', `menu-panel pixel-panel ${options.className}`);
  panel.setAttribute('aria-label', options.title);
  const header = element('header', 'menu-panel__header');
  header.append(element('h2', 'menu-panel__title', options.title));
  if (options.onClose) {
    const close = pointerButton('menu-panel__close pixel-plate', 'Close', options.onClose);
    header.append(close);
  }
  const body = element('div', 'menu-panel__body');
  panel.append(header, body);
  screen.append(panel);
  return { screen, panel, body };
}
