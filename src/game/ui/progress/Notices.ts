import { element } from '../dom';
import { UI_TEXT } from '../strings';

interface Notice {
  readonly className: string;
  readonly lines: readonly [string, string];
  readonly durationMs: number;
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

  constructor(parent: HTMLElement) {
    this.parent = parent;
  }

  memory(title: string): void {
    this.push({ className: 'notice', lines: [UI_TEXT.memoryCollected, title], durationMs: 2600 });
  }

  /** He has started walking with her. */
  walkingTogether(name: string): void {
    this.push({
      className: 'notice',
      lines: [UI_TEXT.walkingTogether, UI_TEXT.walkingWith(name)],
      durationMs: 2600,
    });
  }

  chapterComplete(): void {
    this.push({
      className: 'banner',
      lines: [UI_TEXT.chapterComplete, UI_TEXT.wayForward],
      durationMs: 3200,
    });
  }

  destroy(): void {
    window.clearTimeout(this.timer);
    this.queue.length = 0;
    this.current?.remove();
    this.current = null;
  }

  private push(notice: Notice): void {
    this.queue.push(notice);
    if (!this.current) this.next();
  }

  private next(): void {
    const notice = this.queue.shift();
    if (!notice) {
      this.current = null;
      return;
    }
    const root = element('div', notice.className);
    root.setAttribute('role', 'status');
    root.append(
      element('div', `${notice.className}__heading`, notice.lines[0]),
      element('div', `${notice.className}__detail`, notice.lines[1]),
    );
    this.parent.append(root);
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
