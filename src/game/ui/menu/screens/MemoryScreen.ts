import type { JournalChapter, JournalMemory } from '../../../journal/journal';
import { element, pointerButton } from '../../dom';
import type { MenuKey } from '../menuKeys';
import type { MenuScreen } from '../MenuStack';
import { photoThumbnail } from './photoThumbnail';

export interface MemoryScreenOptions {
  readonly chapter: JournalChapter;
  readonly memory: JournalMemory;
  /** Opens the photo viewer at this photo. */
  readonly onViewPhotos: (start: number) => void;
  readonly onClose: () => void;
}

/**
 * One memory, as a scrapbook spread: its photos on the left page (left/right to leaf
 * through, Enter to view them large) and its words on the right (up/down to scroll).
 */
export class MemoryScreen implements MenuScreen {
  readonly element: HTMLElement;
  private readonly options: MemoryScreenOptions;
  private readonly photoSlot: HTMLElement;
  private readonly caption: HTMLElement;
  private readonly counter: HTMLElement;
  private readonly view: HTMLButtonElement;
  private readonly text: HTMLElement;
  private index = 0;

  constructor(options: MemoryScreenOptions) {
    this.options = options;
    const { entry } = options.memory;
    this.element = element('div', 'menu-screen menu-screen--veil');
    const book = element('section', 'book memory-page');
    book.setAttribute('aria-label', entry.title);

    const left = element('div', 'book__page book__page--left memory-page__photos');
    this.view = element('button', 'memory-page__photo');
    this.view.type = 'button';
    this.photoSlot = element('span', 'memory-page__frame');
    this.view.append(this.photoSlot);
    this.view.addEventListener('click', () => this.openPhotos());
    this.caption = element('p', 'memory-page__caption');
    this.counter = element('div', 'memory-page__counter');
    const previous = pointerButton(
      'memory-page__nav memory-page__nav--left',
      'Previous photo',
      () => this.showPhoto(this.index - 1),
    );
    const next = pointerButton('memory-page__nav memory-page__nav--right', 'Next photo', () =>
      this.showPhoto(this.index + 1),
    );
    const nav = element('div', 'memory-page__nav-row');
    nav.append(previous, this.counter, next);
    left.append(this.view, this.caption, nav);

    const right = element('div', 'book__page book__page--right memory-page__words');
    right.append(element('h2', 'memory-page__title', entry.title));
    const meta = [entry.date, options.chapter.name].filter(Boolean).join(' · ');
    right.append(element('p', 'memory-page__meta', meta));
    this.text = element('div', 'memory-page__text');
    this.text.tabIndex = -1;
    for (const paragraph of entry.text) this.text.append(element('p', '', paragraph));
    right.append(this.text);

    book.append(
      left,
      element('div', 'book__spine'),
      right,
      pointerButton('book__close pixel-plate', 'Back to the journal', options.onClose),
    );
    this.element.append(book);
    nav.hidden = entry.photos.length < 2;
    this.showPhoto(0);
  }

  handleKey(key: MenuKey): boolean {
    switch (key) {
      case 'left':
        this.showPhoto(this.index - 1);
        return true;
      case 'right':
        this.showPhoto(this.index + 1);
        return true;
      case 'up':
      case 'down':
        this.text.scrollBy({ top: (key === 'up' ? -1 : 1) * (this.text.clientHeight / 2) });
        return true;
      case 'confirm':
        this.openPhotos();
        return true;
      default:
        return false;
    }
  }

  activate(): void {
    this.view.focus({ preventScroll: true });
  }

  destroy(): void {}

  private openPhotos(): void {
    if (this.options.memory.entry.photos.length > 0) this.options.onViewPhotos(this.index);
  }

  private showPhoto(index: number): void {
    const { photos } = this.options.memory.entry;
    if (photos.length === 0) {
      this.photoSlot.replaceChildren(element('span', 'memory-page__no-photo'));
      this.caption.textContent = '';
      this.view.disabled = true;
      this.view.setAttribute('aria-label', 'No photos');
      return;
    }
    this.index = Math.min(photos.length - 1, Math.max(0, index));
    const photo = photos[this.index];
    this.photoSlot.replaceChildren(photoThumbnail(photo, 'memory-page__image', 180));
    this.caption.textContent = photo?.caption ?? '';
    this.counter.textContent = `${this.index + 1} / ${photos.length}`;
    this.view.setAttribute(
      'aria-label',
      `Photo ${this.index + 1} of ${photos.length}${photo?.caption ? `: ${photo.caption}` : ''}. View larger.`,
    );
  }
}
