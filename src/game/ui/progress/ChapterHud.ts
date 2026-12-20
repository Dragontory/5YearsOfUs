import { element } from '../dom';
import { UI_TEXT } from '../strings';

/** A small heart counter in the corner: how many of the chapter's memories are found. */
export class ChapterHud {
  private readonly root = element('div', 'chapter-hud pixel-plate');
  private readonly count = element('span', 'chapter-hud__count');

  constructor(parent: HTMLElement) {
    this.root.hidden = true;
    this.root.append(element('span', 'chapter-hud__heart'), this.count);
    parent.append(this.root);
  }

  update(done: number, total: number): void {
    this.root.hidden = total === 0;
    this.count.textContent = `${done}/${total}`;
    this.root.setAttribute('aria-label', UI_TEXT.hudLabel(done, total));
    this.root.classList.toggle('is-complete', total > 0 && done >= total);
  }

  /** Steps out of the way of a mini-game's own controls in the corner (or comes back). */
  setTucked(tucked: boolean): void {
    this.root.classList.toggle('is-tucked', tucked);
  }

  /** Draws the eye to the counter (e.g. when the way forward is still closed). */
  pulse(): void {
    this.root.classList.remove('is-pulsing');
    void this.root.offsetWidth;
    this.root.classList.add('is-pulsing');
  }

  destroy(): void {
    this.root.remove();
  }
}
