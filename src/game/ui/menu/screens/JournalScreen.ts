import type { JournalChapter, JournalMemory } from '../../../journal/journal';
import { element, pointerButton } from '../../dom';
import type { MenuKey } from '../menuKeys';
import type { MenuScreen } from '../MenuStack';
import { photoThumbnail } from './photoThumbnail';

export interface JournalScreenOptions {
  readonly chapters: readonly JournalChapter[];
  /** The chapter to open at (where she is now). */
  readonly startAt?: string;
  readonly onOpenMemory: (chapter: JournalChapter, memory: JournalMemory) => void;
  readonly onClose: () => void;
}

/**
 * The memory journal: a little scrapbook with the chapters on the left page and the
 * chosen chapter's memories on the right. Places she hasn't reached stay "???", and
 * memories not found yet are blank cards, so nothing is spoiled.
 */
export class JournalScreen implements MenuScreen {
  readonly element: HTMLElement;
  private readonly options: JournalScreenOptions;
  private readonly chapterButtons: HTMLButtonElement[] = [];
  private readonly rightPage: HTMLElement;
  private memoryButtons: HTMLButtonElement[] = [];
  private chapterIndex: number;
  private memoryIndex = 0;
  private column: 'chapters' | 'memories' = 'chapters';

  constructor(options: JournalScreenOptions) {
    this.options = options;
    this.element = element('div', 'menu-screen menu-screen--veil');
    const book = element('section', 'book journal');
    book.setAttribute('aria-label', 'Memory Journal');

    const left = element('div', 'book__page book__page--left');
    const found = options.chapters.reduce((sum, chapter) => sum + chapter.found, 0);
    left.append(
      element('h2', 'book__title', 'Memory Journal'),
      element('p', 'journal__summary', `${found} ${found === 1 ? 'memory' : 'memories'} collected`),
    );
    const list = element('div', 'journal__chapters');
    options.chapters.forEach((chapter, index) => list.append(this.chapterButton(chapter, index)));
    left.append(list);

    this.rightPage = element('div', 'book__page book__page--right');
    book.append(
      left,
      element('div', 'book__spine'),
      this.rightPage,
      pointerButton('book__close pixel-plate', 'Close', options.onClose),
    );
    this.element.append(book);

    const start = options.chapters.findIndex((chapter) => chapter.location.id === options.startAt);
    this.chapterIndex = Math.max(0, start);
    this.showChapter(this.chapterIndex);
  }

  handleKey(key: MenuKey): boolean {
    if (this.column === 'chapters') {
      switch (key) {
        case 'up':
        case 'down': {
          const count = this.options.chapters.length;
          const step = key === 'up' ? -1 : 1;
          this.selectChapter((this.chapterIndex + step + count) % count);
          return true;
        }
        case 'right':
        case 'confirm':
          if (this.memoryButtons.length > 0) this.selectMemory(0);
          return true;
        default:
          return false;
      }
    }
    switch (key) {
      case 'up':
      case 'down': {
        const count = this.memoryButtons.length;
        const step = key === 'up' ? -1 : 1;
        this.selectMemory((this.memoryIndex + step + count) % count);
        return true;
      }
      // Escape (back) is left unhandled: it closes the journal from either page.
      case 'left':
        this.selectChapter(this.chapterIndex);
        return true;
      case 'confirm':
        this.memoryButtons[this.memoryIndex]?.click();
        return true;
      default:
        return false;
    }
  }

  activate(): void {
    if (this.column === 'memories' && this.memoryButtons.length > 0) {
      this.selectMemory(this.memoryIndex);
    } else {
      this.selectChapter(this.chapterIndex);
    }
  }

  destroy(): void {}

  private chapterButton(chapter: JournalChapter, index: number): HTMLButtonElement {
    const button = element('button', 'journal-chapter');
    button.type = 'button';
    const number = chapter.location.chapter ?? index + 1;
    button.append(
      element('span', 'journal-chapter__number', `${number}`),
      element('span', 'journal-chapter__name', chapter.name ?? '???'),
    );
    if (chapter.visited && chapter.total > 0) {
      const count = element('span', 'journal-chapter__count', `${chapter.found}/${chapter.total}`);
      button.append(count);
    } else if (!chapter.unlocked) {
      button.append(element('span', 'journal-chapter__lock'));
    }
    button.classList.toggle('is-complete', chapter.completed);
    button.classList.toggle('is-unknown', !chapter.visited);
    button.setAttribute(
      'aria-label',
      chapter.visited
        ? `Chapter ${number}: ${chapter.name ?? ''}, ${chapter.found} of ${chapter.total} memories${chapter.completed ? ', complete' : ''}`
        : `Chapter ${number}: not discovered yet`,
    );
    button.addEventListener('click', () => {
      this.selectChapter(index);
      if (this.memoryButtons.length > 0) this.selectMemory(0);
    });
    button.addEventListener('pointermove', () => {
      if (this.column !== 'chapters' || index !== this.chapterIndex) this.selectChapter(index);
    });
    this.chapterButtons.push(button);
    return button;
  }

  private selectChapter(index: number): void {
    this.column = 'chapters';
    if (index !== this.chapterIndex) this.showChapter(index);
    this.chapterIndex = index;
    this.chapterButtons.forEach((button, i) => {
      button.classList.toggle('is-selected', i === index);
      button.classList.toggle('is-open', i === index);
    });
    this.memoryButtons.forEach((button) => button.classList.remove('is-selected'));
    this.chapterButtons[index]?.focus({ preventScroll: false });
  }

  private selectMemory(index: number): void {
    this.column = 'memories';
    this.memoryIndex = index;
    // The open chapter keeps its band; the heart moves to the memory.
    this.chapterButtons.forEach((button) => button.classList.remove('is-selected'));
    this.memoryButtons.forEach((button, i) => button.classList.toggle('is-selected', i === index));
    this.memoryButtons[index]?.focus({ preventScroll: false });
  }

  /** Fills the right page with a chapter's memories. */
  private showChapter(index: number): void {
    const chapter = this.options.chapters[index];
    this.memoryButtons = [];
    this.memoryIndex = 0;
    if (!chapter) return;
    const number = chapter.location.chapter ?? index + 1;
    const page = this.rightPage;
    page.replaceChildren(element('p', 'journal__kicker', `Chapter ${number}`));

    if (!chapter.visited) {
      page.append(
        element('h3', 'journal__name', '???'),
        element('div', 'journal__mystery'),
        element(
          'p',
          'journal__status',
          chapter.unlocked ? 'A new place awaits.' : 'Not discovered yet.',
        ),
      );
      return;
    }
    page.append(element('h3', 'journal__name', chapter.name ?? ''));
    const status = chapter.completed
      ? 'Chapter complete'
      : `${chapter.found} of ${chapter.total} ${chapter.total === 1 ? 'memory' : 'memories'} found`;
    page.append(element('p', `journal__status${chapter.completed ? ' is-complete' : ''}`, status));

    const cards = element('div', 'journal__memories');
    for (const memory of chapter.memories) {
      if (!memory.collected) {
        const card = element('div', 'memory-card is-missing');
        card.append(
          element('span', 'memory-card__thumb'),
          element('span', 'memory-card__title', '? ? ?'),
          element('span', 'memory-card__date', 'Not found yet'),
        );
        cards.append(card);
        continue;
      }
      const card = element('button', 'memory-card');
      card.type = 'button';
      const thumb = photoThumbnail(memory.entry.photos[0], 'memory-card__thumb', 32);
      card.append(thumb, element('span', 'memory-card__title', memory.entry.title));
      const details = [memory.entry.date, photoCount(memory.entry.photos.length)].filter(Boolean);
      card.append(element('span', 'memory-card__date', details.join(' · ')));
      card.setAttribute('aria-label', `${memory.entry.title}. ${details.join(', ')}`);
      const cardIndex = this.memoryButtons.length;
      card.addEventListener('click', () => {
        this.selectMemory(cardIndex);
        this.options.onOpenMemory(chapter, memory);
      });
      card.addEventListener('pointermove', () => {
        if (this.column !== 'memories' || cardIndex !== this.memoryIndex) {
          this.selectMemory(cardIndex);
        }
      });
      this.memoryButtons.push(card);
      cards.append(card);
    }
    if (chapter.memories.length === 0) {
      cards.append(element('p', 'journal__empty', 'No memories here.'));
    }
    page.append(cards);
  }
}

function photoCount(count: number): string {
  if (count === 0) return '';
  return count === 1 ? '1 photo' : `${count} photos`;
}
