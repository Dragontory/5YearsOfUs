import type { SoundId } from '../../audio/catalog';
import { playSound } from '../../audio/soundBoard';
import { element } from '../dom';
import { UI_TEXT } from '../strings';

interface Notice {
  readonly className: string;
  readonly lines: readonly [string, string];
  readonly durationMs: number;
  /** Shown under the lines (the spotting card's row of animals). */
  readonly extra?: () => HTMLElement;
  /**
   * Notices of a kind where only the newest matters (the spotting card): a new one
   * replaces any still waiting its turn.
   */
  readonly replaces?: string;
  /** Played as it appears. */
  readonly sound?: SoundId;
}

/** One animal on the spotting card: its picture, and whether it has been spotted. */
export interface SpottingIcon {
  readonly name: string;
  readonly image: string;
  /** Size of the picture (art pixels). */
  readonly width: number;
  readonly height: number;
  readonly spotted: boolean;
  /** The one just spotted (it gets a little hop). */
  readonly fresh: boolean;
}

/**
 * Short celebratory notices ("Memory collected", "Chapter complete!"), shown one at a
 * time without blocking play.
 */
export class Notices {
  private readonly parent: HTMLElement;
  private readonly queue: Notice[] = [];
  private current: HTMLElement | null = null;
  private timer: number | undefined;
  private readonly onBusy: (busy: boolean) => void;
  /** Reads each notice out to screen readers (the notice itself is for the eyes). */
  private readonly announcer = element('p', 'visually-hidden');

  /**
   * `onBusy` hears when notices start showing (`true`) and when the last one has gone
   * (`false`), so whatever else uses the top of the screen can make way.
   */
  constructor(parent: HTMLElement, onBusy: (busy: boolean) => void = () => {}) {
    this.parent = parent;
    this.onBusy = onBusy;
    this.announcer.setAttribute('aria-live', 'polite');
    parent.append(this.announcer);
  }

  memory(title: string): void {
    this.push({
      className: 'notice',
      lines: [UI_TEXT.memoryCollected, title],
      durationMs: 2600,
      sound: 'memory',
    });
  }

  /** He has started walking with her. */
  walkingTogether(name: string): void {
    this.push({
      className: 'notice',
      lines: [UI_TEXT.walkingTogether, UI_TEXT.walkingWith(name)],
      durationMs: 2600,
      sound: 'hearts',
    });
  }

  /** An animal spotted: its name, and the card of every animal to spot. */
  spotted(name: string, icons: readonly SpottingIcon[]): void {
    const done = icons.filter((icon) => icon.spotted).length;
    this.push({
      className: 'notice',
      lines: [UI_TEXT.spotted(name), UI_TEXT.spottedCount(done, icons.length)],
      durationMs: 3000,
      extra: () => spottingRow(icons),
      replaces: 'spotting',
      sound: 'spotted',
    });
    if (done === icons.length) {
      this.push({
        className: 'notice notice--gold',
        lines: [UI_TEXT.allSpotted, UI_TEXT.allSpottedDetail(icons.length)],
        durationMs: 3000,
        sound: 'sparkle',
      });
    }
  }

  chapterComplete(): void {
    this.push({
      className: 'banner',
      lines: [UI_TEXT.chapterComplete, UI_TEXT.wayForward],
      durationMs: 3200,
      sound: 'chapter-complete',
    });
  }

  destroy(): void {
    window.clearTimeout(this.timer);
    this.queue.length = 0;
    this.current?.remove();
    this.current = null;
    this.announcer.remove();
  }

  private push(notice: Notice): void {
    if (notice.replaces) {
      const waiting = this.queue.findIndex((queued) => queued.replaces === notice.replaces);
      if (waiting >= 0) this.queue.splice(waiting, 1);
    }
    this.queue.push(notice);
    if (!this.current) this.next();
  }

  private next(): void {
    const notice = this.queue.shift();
    if (!notice) {
      this.current = null;
      this.onBusy(false);
      return;
    }
    if (!this.current) this.onBusy(true);
    const root = element('div', notice.className);
    const base = notice.className.split(' ')[0] ?? notice.className;
    root.setAttribute('aria-hidden', 'true');
    this.announcer.textContent = notice.lines.filter((line) => line.trim() !== '').join('. ');
    root.append(
      element('div', `${base}__heading`, notice.lines[0]),
      element('div', `${base}__detail`, notice.lines[1]),
    );
    if (notice.extra) root.append(notice.extra());
    this.parent.append(root);
    if (notice.sound) playSound(notice.sound);
    this.current = root;
    this.timer = window.setTimeout(() => {
      root.classList.add('is-leaving');
      this.timer = window.setTimeout(() => {
        root.remove();
        this.next();
      }, 300);
    }, notice.durationMs);
  }
}

/** The card's row of animals: spotted ones in color, the rest as dark shapes. */
function spottingRow(icons: readonly SpottingIcon[]): HTMLElement {
  const row = element('div', 'spotting-row');
  for (const icon of icons) {
    const picture = document.createElement('img');
    picture.className = [
      'spotting-row__animal',
      icon.spotted ? 'is-spotted' : '',
      icon.fresh ? 'is-fresh' : '',
    ]
      .filter((name) => name !== '')
      .join(' ');
    picture.src = icon.image;
    // Half size: the card shows every animal in one row.
    picture.style.width = `calc(${icon.width / 2} * var(--px))`;
    picture.style.height = `calc(${icon.height / 2} * var(--px))`;
    picture.alt = icon.spotted ? icon.name : '?';
    picture.title = icon.spotted ? icon.name : '?';
    row.append(picture);
  }
  return row;
}
