import type { CreditSection } from '../../../content/types';
import { element } from '../../dom';
import type { MenuKey } from '../menuKeys';
import type { MenuScreen } from '../MenuStack';
import { createPanel } from '../panel';

/** Credits for the tools, font and art, after the personal ones from game-config.json. */
export const TECHNICAL_CREDITS: readonly CreditSection[] = [
  { heading: 'Pixel art', lines: ['Drawn in code for this game'] },
  {
    heading: 'Music and sounds',
    lines: ['Written for this game', 'Played by its own synthesizer'],
  },
  {
    heading: 'Lettering',
    lines: [
      'Jersey 10 by The Soft Type Project Authors',
      'Caveat by The Caveat Project Authors',
      'SIL Open Font License 1.1',
    ],
  },
  { heading: 'Built with', lines: ['Phaser 3 (MIT License)', 'TypeScript and Vite'] },
];

/** Who made the game and with what. Up/down scroll; Escape closes. */
export class CreditsScreen implements MenuScreen {
  readonly element: HTMLElement;
  private readonly scroller: HTMLElement;

  constructor(options: {
    readonly sections: readonly CreditSection[];
    readonly onClose: () => void;
  }) {
    const { screen, body } = createPanel({
      title: 'Credits',
      className: 'credits',
      onClose: options.onClose,
      veil: true,
    });
    this.element = screen;
    this.scroller = element('div', 'credits__scroll');
    this.scroller.tabIndex = 0;
    for (const section of [...options.sections, ...TECHNICAL_CREDITS]) {
      const block = element('section', 'credits__section');
      block.append(element('h3', 'credits__heading', section.heading));
      for (const line of section.lines) block.append(element('p', 'credits__line', line));
      this.scroller.append(block);
    }
    this.scroller.append(element('div', 'credits__heart'));
    body.append(this.scroller);
    // Fade the bottom edge while there is more to read below it.
    this.scroller.addEventListener('scroll', this.updateFade, { passive: true });
  }

  handleKey(key: MenuKey): boolean {
    const step = this.scroller.clientHeight / 3;
    if (key === 'up' || key === 'down') {
      this.scroller.scrollBy({ top: key === 'up' ? -step : step });
      return true;
    }
    return false;
  }

  activate(): void {
    this.scroller.focus({ preventScroll: true });
    this.updateFade();
  }

  destroy(): void {
    this.scroller.removeEventListener('scroll', this.updateFade);
  }

  private readonly updateFade = (): void => {
    const { scrollTop, scrollHeight, clientHeight } = this.scroller;
    this.scroller.classList.toggle('has-more', scrollTop + clientHeight < scrollHeight - 2);
  };
}
