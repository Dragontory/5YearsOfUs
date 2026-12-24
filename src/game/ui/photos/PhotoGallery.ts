import type { GalleryAction, GalleryPresenter } from '../../interactions/actionHandlers';
import type { ActionInput } from '../../systems/ActionInput';
import { element, pointerButton } from '../dom';
import { photoThumbnail } from '../menu/screens/photoThumbnail';
import type { PhotoPresenter } from '../photos';
import { UI_TEXT } from '../strings';
import { classifyPhotoSource } from './photoSource';

/**
 * A gallery: a grid of photographs (up to 12) with their captions. Picking one opens it
 * in the photo viewer, from where the rest can be browsed too; closing the viewer comes
 * back to the grid. Photos not added yet show the "coming soon" picture.
 *
 * Keys: ← → choose · E / Space / Enter open · Escape close. Touch: tap a photo, ✕ to close.
 */
export class PhotoGallery implements GalleryPresenter {
  private readonly root = element('div', 'gallery');
  private readonly title = element('p', 'gallery__title');
  private readonly grid = element('div', 'gallery__grid');
  private readonly photos: PhotoPresenter;
  private action: GalleryAction | null = null;
  private items: HTMLButtonElement[] = [];
  private selected = 0;
  /** A photo is open in the viewer (the grid waits underneath). */
  private viewing = false;
  private resolveClosed: (() => void) | null = null;

  constructor(layer: HTMLElement, photos: PhotoPresenter) {
    this.photos = photos;
    this.root.hidden = true;
    this.root.setAttribute('role', 'dialog');
    this.root.setAttribute('aria-modal', 'true');
    const panel = element('div', 'gallery__panel pixel-panel');
    const hint = element('p', 'gallery__hint');
    hint.append(
      element('span', 'gallery__keys', UI_TEXT.gallery.hintKeys),
      element('span', 'gallery__touch', UI_TEXT.gallery.hintTouch),
    );
    panel.append(this.title, this.grid, hint);
    const close = pointerButton('gallery__close pixel-plate', UI_TEXT.gallery.close, () =>
      this.close(),
    );
    close.textContent = '✕';
    this.root.append(element('div', 'gallery__backdrop'), panel, close);
    layer.append(this.root);
  }

  get isOpen(): boolean {
    return this.action !== null;
  }

  /** Which photo is chosen (for tests and the dev overlay). */
  get selectedIndex(): number {
    return this.selected;
  }

  show(action: GalleryAction): Promise<void> {
    this.close();
    if (action.photos.length === 0) return Promise.resolve();
    this.action = action;
    this.title.textContent = action.title ?? UI_TEXT.gallery.title;
    this.root.setAttribute('aria-label', action.title ?? UI_TEXT.gallery.title);
    this.items = action.photos.map((photo, index) => {
      const source = classifyPhotoSource(photo.src);
      const caption = photo.caption ?? (source.kind === 'placeholder' ? source.label : '');
      const item = pointerButton(
        'gallery__item',
        photo.alt ?? (caption || UI_TEXT.gallery.photo(index + 1)),
        () => {
          this.select(index);
          void this.open(index);
        },
      );
      item.append(
        photoThumbnail(photo, 'gallery__thumb', 66),
        element('span', 'gallery__caption', caption),
      );
      return item;
    });
    this.grid.replaceChildren(...this.items);
    this.grid.dataset.count = String(this.items.length);
    this.root.hidden = false;
    this.select(0);
    return new Promise((resolve) => {
      this.resolveClosed = resolve;
    });
  }

  /** Call every frame, after the photo viewer has had its input. */
  update(actions: ActionInput): void {
    if (!this.action || this.viewing || this.photos.isOpen) return;
    if (actions.consume('cancel')) this.close();
    else if (actions.consume('previous')) this.select(this.selected - 1);
    else if (actions.consume('next')) this.select(this.selected + 1);
    else if (actions.consume('interact')) void this.open(this.selected);
  }

  destroy(): void {
    this.close();
    this.root.remove();
  }

  private select(index: number): void {
    const count = this.items.length;
    if (count === 0) return;
    this.selected = ((index % count) + count) % count;
    this.items.forEach((item, i) => item.classList.toggle('is-selected', i === this.selected));
    this.items[this.selected]?.scrollIntoView?.({ block: 'nearest' });
  }

  /** Opens a photo in the viewer; back to the grid once it's closed. */
  private async open(index: number): Promise<void> {
    const action = this.action;
    if (!action || this.viewing) return;
    this.viewing = true;
    this.root.hidden = true;
    try {
      await this.photos.show({
        ...(action.title !== undefined ? { title: action.title } : {}),
        photos: action.photos,
        start: index,
      });
    } finally {
      this.viewing = false;
      if (this.action === action) this.root.hidden = false;
    }
  }

  private close(): void {
    if (!this.action) return;
    this.action = null;
    this.items = [];
    this.grid.replaceChildren();
    this.root.hidden = true;
    const resolve = this.resolveClosed;
    this.resolveClosed = null;
    resolve?.();
  }
}
