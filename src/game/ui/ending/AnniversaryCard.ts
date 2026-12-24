import { playSound } from '../../audio/soundBoard';
import type { ActionInput } from '../../systems/ActionInput';
import { element, pointerButton } from '../dom';
import { photoThumbnail } from '../menu/screens/photoThumbnail';
import type { PhotoItem, PhotoPresenter } from '../photos';
import { classifyPhotoSource } from '../photos/photoSource';
import { UI_TEXT } from '../strings';

/** What the card says (from letter.json, and the date from game-config.json). */
export interface CardContent {
  readonly title: string;
  readonly headline: string;
  /** Shown above the headline; empty: no date. */
  readonly date: string;
  /** One entry per paragraph. */
  readonly letter: readonly string[];
  readonly photos: readonly PhotoItem[];
  readonly signature: string;
}

/** Most photos on the card itself (all of them open in the photo viewer). */
export const CARD_PHOTOS = 4;
/** The cover waits a moment, then swings open over this long (ms). */
const COVER_WAIT_MS = 700;
const COVER_OPEN_MS = 1400;
/** Scrolling the letter with the arrow keys (game pixels per second). */
const SCROLL_SPEED = 120;

/**
 * The anniversary card: a big card that opens on screen. Its cover (the title and a
 * heart) swings open onto the inside: photographs on the left, and on the right the
 * date, the headline, the letter (it scrolls when long) and the signature, in a
 * handwritten font. A pixel-art border with hearts in its corners, a few sparkles.
 *
 * Keys: ↑ ↓ read · ← → choose a photo · E view it · Esc close. Touch: scroll the letter,
 * tap a photo to view it, ✕ to close.
 */
export class AnniversaryCard {
  private readonly root = element('div', 'anniversary');
  private readonly book = element('div', 'anniversary__card');
  private readonly cover = element('div', 'anniversary__cover');
  private readonly coverTitle = element('p', 'anniversary__cover-title');
  private readonly photoColumn = element('div', 'anniversary__photos');
  private readonly page = element('div', 'anniversary__page');
  private readonly dateLine = element('p', 'anniversary__date');
  private readonly headline = element('h2', 'anniversary__headline');
  private readonly body = element('div', 'anniversary__body');
  private readonly signature = element('p', 'anniversary__signature');
  private readonly photosPresenter: PhotoPresenter;
  private content: CardContent | null = null;
  private photoButtons: HTMLButtonElement[] = [];
  private selected = -1;
  private viewing = false;
  private timers: number[] = [];
  private resolveClosed: (() => void) | null = null;
  /** Fractional scroll carried between frames (scrollTop only takes whole CSS pixels). */
  private scrollCarry = 0;

  constructor(layer: HTMLElement, photos: PhotoPresenter) {
    this.photosPresenter = photos;
    this.root.hidden = true;
    this.root.setAttribute('role', 'dialog');
    this.root.setAttribute('aria-modal', 'true');
    this.root.setAttribute('aria-label', UI_TEXT.ending.card);

    this.cover.append(
      element('span', 'anniversary__cover-heart'),
      this.coverTitle,
      element('span', 'anniversary__cover-line'),
    );
    const sign = element('div', 'anniversary__sign');
    sign.append(this.signature);
    const close = pointerButton('anniversary__done pixel-plate', UI_TEXT.ending.closeCard, () =>
      this.close(),
    );
    close.textContent = UI_TEXT.ending.close;
    this.page.append(this.dateLine, this.headline, this.body, sign, close);
    this.page.tabIndex = -1;
    const inside = element('div', 'anniversary__inside');
    inside.append(this.photoColumn, this.page);
    const sparkles = element('div', 'anniversary__sparkles');
    for (let i = 0; i < 6; i++) {
      const sparkle = element('span', 'anniversary__sparkle');
      sparkle.style.setProperty('--i', String(i));
      sparkles.append(sparkle);
    }
    this.book.append(inside, sparkles, this.cover);
    for (const corner of ['tl', 'tr', 'bl', 'br']) {
      this.book.append(element('span', `anniversary__corner anniversary__corner--${corner}`));
    }

    const hint = element('p', 'anniversary__hint');
    hint.append(
      element('span', 'anniversary__keys', UI_TEXT.ending.cardHintKeys),
      element('span', 'anniversary__touch', UI_TEXT.ending.cardHintTouch),
    );
    const x = pointerButton('anniversary__close pixel-plate', UI_TEXT.ending.closeCard, () =>
      this.close(),
    );
    x.textContent = '✕';
    this.root.append(element('div', 'anniversary__backdrop'), this.book, hint, x);
    layer.append(this.root);
  }

  get isOpen(): boolean {
    return this.content !== null;
  }

  /** Which photo is chosen (−1: none; for tests and the dev overlay). */
  get selectedPhoto(): number {
    return this.selected;
  }

  /**
   * Opens the card; resolves once it is closed. As a `book` (the secret ending's), it is
   * dressed as a night-blue book with a star on its cover.
   */
  open(
    content: CardContent,
    options: { readonly reducedMotion: boolean; readonly variant?: 'card' | 'book' },
  ): Promise<void> {
    this.close();
    this.content = content;
    this.coverTitle.textContent = content.title;
    this.dateLine.textContent = content.date;
    this.dateLine.hidden = content.date.trim() === '';
    this.headline.textContent = content.headline;
    this.body.replaceChildren(...content.letter.map((paragraph) => element('p', '', paragraph)));
    this.signature.textContent = content.signature;
    this.photoButtons = content.photos.slice(0, CARD_PHOTOS).map((photo, index) => {
      const source = classifyPhotoSource(photo.src);
      const caption = photo.caption ?? (source.kind === 'placeholder' ? source.label : '');
      const button = pointerButton(
        'anniversary__photo',
        photo.alt ?? (caption || UI_TEXT.ending.photo(index + 1)),
        () => {
          this.select(index);
          void this.view(index);
        },
      );
      button.style.setProperty('--i', String(index));
      button.append(
        photoThumbnail(photo, 'anniversary__thumb', 88),
        element('span', 'anniversary__caption', caption),
      );
      return button;
    });
    this.photoColumn.replaceChildren(...this.photoButtons);
    this.photoColumn.hidden = this.photoButtons.length === 0;
    this.book.classList.toggle('has-photos', this.photoButtons.length > 0);
    this.selected = -1;
    this.page.scrollTop = 0;
    this.scrollCarry = 0;
    this.root.classList.toggle('is-still', options.reducedMotion);
    this.root.classList.toggle('anniversary--book', options.variant === 'book');
    this.root.setAttribute(
      'aria-label',
      options.variant === 'book' ? content.title : UI_TEXT.ending.card,
    );
    this.root.classList.remove('is-opening', 'is-open', 'is-leaving');
    this.root.hidden = false;
    if (options.reducedMotion) {
      playSound('card');
      this.root.classList.add('is-open');
    } else {
      this.later(COVER_WAIT_MS, () => {
        playSound('card');
        this.root.classList.add('is-opening');
      });
      this.later(COVER_WAIT_MS + COVER_OPEN_MS, () => this.root.classList.add('is-open'));
    }
    return new Promise((resolve) => {
      this.resolveClosed = resolve;
    });
  }

  /** Call every frame, after the photo viewer has had its input. */
  update(actions: ActionInput): void {
    if (!this.content || this.viewing || this.photosPresenter.isOpen) return;
    if (actions.consume('cancel')) {
      this.close();
      return;
    }
    // Until the cover is open, a press opens it at once.
    if (!this.root.classList.contains('is-open')) {
      if (actions.consume('interact')) this.openNow();
      return;
    }
    const count = this.photoButtons.length;
    if (count > 0 && actions.consume('previous'))
      this.select(this.selected <= 0 ? count - 1 : this.selected - 1);
    else if (count > 0 && actions.consume('next')) this.select((this.selected + 1) % count);
    else if (actions.consume('interact')) {
      if (this.selected >= 0) void this.view(this.selected);
      else this.scrollBy(60);
    }
  }

  /** Scrolls the letter while an arrow is held: −1 up, 1 down (game pixels/second). */
  scroll(direction: number, deltaMs: number): void {
    if (!this.content || this.viewing || direction === 0) return;
    this.scrollBy((direction * SCROLL_SPEED * Math.min(deltaMs, 50)) / 1000);
  }

  close(): void {
    for (const timer of this.timers) window.clearTimeout(timer);
    this.timers = [];
    if (!this.content) return;
    playSound('page', { volume: 0.7 });
    this.content = null;
    this.root.hidden = true;
    this.photoButtons = [];
    this.photoColumn.replaceChildren();
    const resolve = this.resolveClosed;
    this.resolveClosed = null;
    resolve?.();
  }

  destroy(): void {
    this.close();
    this.root.remove();
  }

  /** Skips the cover's opening. */
  private openNow(): void {
    for (const timer of this.timers) window.clearTimeout(timer);
    this.timers = [];
    if (!this.root.classList.contains('is-opening')) playSound('card');
    this.root.classList.add('is-opening', 'is-open');
  }

  private select(index: number): void {
    if (index !== this.selected) playSound('menu-move');
    this.selected = index;
    this.photoButtons.forEach((button, i) => button.classList.toggle('is-selected', i === index));
  }

  private async view(index: number): Promise<void> {
    const content = this.content;
    if (!content || this.viewing) return;
    this.viewing = true;
    this.root.classList.add('is-viewing');
    try {
      await this.photosPresenter.show({
        title: content.title,
        photos: content.photos,
        start: index,
      });
    } finally {
      this.viewing = false;
      this.root.classList.remove('is-viewing');
    }
  }

  /** Scrolls by game pixels (the page is measured in CSS pixels). */
  private scrollBy(gamePixels: number): void {
    const px = parseFloat(getComputedStyle(this.root).getPropertyValue('--px')) || 1;
    this.scrollCarry += gamePixels * px;
    const whole = Math.trunc(this.scrollCarry);
    if (whole === 0) return;
    this.scrollCarry -= whole;
    this.page.scrollTop += whole;
  }

  private later(ms: number, run: () => void): void {
    this.timers.push(window.setTimeout(run, ms));
  }
}
