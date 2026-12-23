import { element } from '../dom';
import { UI_TEXT } from '../strings';

/**
 * A small heart counter in the corner: how many of the chapter's memories are found.
 * Where there are animals to spot (the zoo), a paw counter sits beside it.
 */
export class ChapterHud {
  private readonly root = element('div', 'chapter-hud pixel-plate');
  private readonly memories = element('span', 'chapter-hud__group');
  private readonly count = element('span', 'chapter-hud__count');
  private readonly spotting = element('span', 'chapter-hud__group chapter-hud__spotting');
  private readonly spottedCount = element('span', 'chapter-hud__count');
  private memoryLabel = '';
  private spottingLabel = '';
  /** The counts last shown (-1: none yet), so a new find can bump its counter. */
  private lastDone = -1;
  private lastSpotted = -1;

  constructor(parent: HTMLElement) {
    this.root.hidden = true;
    this.memories.append(element('span', 'chapter-hud__heart'), this.count);
    this.spotting.append(element('span', 'chapter-hud__paw'), this.spottedCount);
    this.spotting.hidden = true;
    this.root.append(this.memories, this.spotting);
    parent.append(this.root);
  }

  update(done: number, total: number): void {
    this.memories.hidden = total === 0;
    this.count.textContent = `${done}/${total}`;
    if (this.lastDone >= 0 && done > this.lastDone) bump(this.memories);
    this.lastDone = done;
    this.memoryLabel = total > 0 ? UI_TEXT.hudLabel(done, total) : '';
    // The plate itself says whether the chapter's memories are all found.
    this.memories.classList.toggle('is-complete', total > 0 && done >= total);
    this.root.classList.toggle('is-complete', total > 0 && done >= total);
    this.refresh();
  }

  /** The spotting counter (hidden when there is nothing to spot). */
  updateSpotting(done: number, total: number): void {
    this.spotting.hidden = total === 0;
    this.spottedCount.textContent = `${done}/${total}`;
    if (this.lastSpotted >= 0 && done > this.lastSpotted) bump(this.spotting);
    this.lastSpotted = done;
    this.spottingLabel = total > 0 ? UI_TEXT.spottingLabel(done, total) : '';
    this.spotting.classList.toggle('is-complete', total > 0 && done >= total);
    this.refresh();
  }

  private refresh(): void {
    this.root.hidden = this.memories.hidden && this.spotting.hidden;
    this.root.setAttribute(
      'aria-label',
      [this.memoryLabel, this.spottingLabel].filter((label) => label !== '').join(', '),
    );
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

/** A little hop of the counter's icon: one more found. */
function bump(group: HTMLElement): void {
  group.classList.remove('is-bumped');
  void group.offsetWidth;
  group.classList.add('is-bumped');
}
