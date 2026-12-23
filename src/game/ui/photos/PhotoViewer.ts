import { playSound } from '../../audio/soundBoard';
import type { ActionInput } from '../../systems/ActionInput';
import { resolveAssetUrl } from '../../utils/assetUrl';
import { element, pointerButton } from '../dom';
import type { PhotoItem, PhotoPresenter, PhotoRequest } from '../photos';
import { classifyPhotoSource } from './photoSource';

/** Minimum horizontal drag (CSS px) that counts as a swipe. */
const SWIPE_DISTANCE = 40;
/** How long a photo may take to load before the "developing" card appears. */
const PENDING_DELAY_MS = 150;
/** Tallest a photo is shown in the frame, in game pixels (it shrinks for long captions). */
const PHOTO_HEIGHT = 150;
const MIN_PHOTO_HEIGHT = 60;
/** Caption width under narrow photos, and the wider width used for long captions. */
const CAPTION_WIDTH = 200;
const WIDE_CAPTION_WIDTH = 300;
const CAPTION_LINE_HEIGHT = 16;

/**
 * Shows a memory's photographs in a Polaroid-style frame, at full resolution (photos
 * are never pixelated), with title, date, caption and navigation.
 *
 * Keys: ← → (or A D) browse · E / Space / Enter next, closing after the last ·
 * Z enlarge · Escape close. Touch: arrows, swipe, tap the photo to enlarge, ✕ to close.
 */
export class PhotoViewer implements PhotoPresenter {
  private readonly root = element('div', 'photos');
  private readonly backdrop = element('div', 'photos__backdrop');
  private readonly header = element('div', 'photos__header');
  private readonly title = element('span', 'photos__title');
  private readonly date = element('span', 'photos__date');
  private readonly stage = element('div', 'photos__stage');
  private readonly polaroid = element('figure', 'polaroid');
  private readonly slot = element('div', 'polaroid__photo');
  private readonly caption = element('figcaption', 'polaroid__caption');
  private readonly footer = element('div', 'photos__footer');
  private readonly dots = element('div', 'photos__dots');
  private readonly hint = element('p', 'photos__hint');
  private readonly previousButton: HTMLButtonElement;
  private readonly nextButton: HTMLButtonElement;
  private readonly zoomButton: HTMLButtonElement;
  private readonly enlarged = element('div', 'photo-enlarged');
  private readonly enlargedImage = element('img', 'photo-enlarged__image');
  private readonly enlargedCaption = element('p', 'photo-enlarged__caption');

  private request: PhotoRequest | null = null;
  private index = 0;
  private loadToken = 0;
  private pendingTimer = 0;
  private loadedImage: HTMLImageElement | null = null;
  private resolveClosed: (() => void) | null = null;
  private swipeStart: { x: number; y: number; id: number } | null = null;

  constructor(layer: HTMLElement, overlayRoot: HTMLElement) {
    this.previousButton = pointerButton('photos__nav photos__nav--previous', 'Previous photo', () =>
      this.go(-1),
    );
    this.nextButton = pointerButton('photos__nav photos__nav--next', 'Next photo', () =>
      this.go(1),
    );
    this.zoomButton = pointerButton('polaroid__zoom', 'Enlarge photo', () =>
      this.setEnlarged(true),
    );
    const closeButton = pointerButton('photos__close', 'Close photos', () => this.close());

    this.root.hidden = true;
    this.root.setAttribute('role', 'dialog');
    this.root.setAttribute('aria-modal', 'true');
    this.header.append(this.title, this.date);
    this.polaroid.append(this.slot, this.caption, this.zoomButton);
    this.stage.append(this.previousButton, this.polaroid, this.nextButton);
    this.footer.append(this.dots, this.hint);
    this.root.append(this.backdrop, this.header, this.stage, this.footer, closeButton);
    layer.append(this.root);

    this.enlarged.hidden = true;
    this.enlargedImage.draggable = false;
    this.enlarged.append(this.enlargedImage, this.enlargedCaption);
    overlayRoot.append(this.enlarged);

    // Swipe to browse; a tap on the photo enlarges it.
    for (const surface of [this.stage, this.enlarged]) {
      surface.addEventListener('pointerdown', this.handleSwipeStart);
      surface.addEventListener('pointerup', this.handleSwipeEnd);
      surface.addEventListener('pointercancel', () => (this.swipeStart = null));
    }
  }

  get isOpen(): boolean {
    return this.request !== null;
  }

  private get isEnlarged(): boolean {
    return !this.enlarged.hidden;
  }

  show(request: PhotoRequest): Promise<void> {
    this.close();
    if (request.photos.length === 0) return Promise.resolve();

    this.request = request;
    this.title.textContent = request.title ?? '';
    this.title.hidden = !request.title;
    this.date.textContent = request.date ?? '';
    this.date.hidden = !request.date;
    this.header.hidden = !request.title && !request.date;
    this.root.setAttribute('aria-label', request.title ?? 'Photos');
    const several = request.photos.length > 1;
    this.dots.hidden = !several;
    this.hint.replaceChildren(
      element(
        'span',
        'photos__hint-keys',
        several
          ? '← → browse · Z enlarge · E continue · Esc close'
          : 'Z enlarge · E continue · Esc close',
      ),
      element(
        'span',
        'photos__hint-touch',
        several ? 'Swipe to browse · tap the photo to enlarge' : 'Tap the photo to enlarge',
      ),
    );

    this.root.hidden = false;
    playSound('photo');
    this.showPhoto(Math.min(Math.max(0, request.start ?? 0), request.photos.length - 1));
    return new Promise((resolve) => {
      this.resolveClosed = resolve;
    });
  }

  update(actions: ActionInput): void {
    if (!this.isOpen) return;
    if (this.isEnlarged) {
      if (actions.consume('previous')) this.go(-1);
      else if (actions.consume('next')) this.go(1);
      else if (
        actions.consume('cancel') ||
        actions.consume('interact') ||
        actions.consume('zoom')
      ) {
        this.setEnlarged(false);
      }
      return;
    }
    if (actions.consume('cancel')) this.close();
    else if (actions.consume('zoom')) this.setEnlarged(true);
    else if (actions.consume('previous')) this.go(-1);
    else if (actions.consume('next')) this.go(1);
    else if (actions.consume('interact')) this.continue();
  }

  destroy(): void {
    this.close();
    this.root.remove();
    this.enlarged.remove();
  }

  /** Next photo, or close after the last one. */
  private continue(): void {
    const count = this.request?.photos.length ?? 0;
    if (this.index < count - 1) this.go(1);
    else this.close();
  }

  private go(step: number): void {
    const count = this.request?.photos.length ?? 0;
    const target = this.index + step;
    if (target >= 0 && target < count) {
      playSound('page');
      this.showPhoto(target);
    }
  }

  private close(): void {
    if (this.request) playSound('menu-back', { volume: 0.6 });
    this.loadToken++;
    window.clearTimeout(this.pendingTimer);
    this.request = null;
    this.root.hidden = true;
    this.enlarged.hidden = true;
    const resolve = this.resolveClosed;
    this.resolveClosed = null;
    resolve?.();
  }

  private showPhoto(index: number): void {
    const photos = this.request?.photos ?? [];
    const photo = photos[index];
    if (!photo) return;
    this.index = index;

    this.previousButton.hidden = index === 0;
    this.nextButton.hidden = index === photos.length - 1;
    this.dots.replaceChildren(
      ...photos.map((_, i) =>
        element('span', i === index ? 'photos__dot is-current' : 'photos__dot'),
      ),
    );
    this.load(photo);
    this.preload(photos[index + 1]);
  }

  /**
   * Swaps in the photo once it has loaded, so browsing between cached photos doesn't
   * flash. A slow photo shows a "developing" card after a moment.
   */
  private load(photo: PhotoItem): void {
    const token = ++this.loadToken;
    window.clearTimeout(this.pendingTimer);

    const source = classifyPhotoSource(photo.src);
    if (source.kind === 'placeholder') {
      this.showMissing(photo, source.label, null);
      return;
    }

    const image = element('img', 'polaroid__image');
    image.alt = photo.alt ?? photo.caption ?? 'Photo';
    image.decoding = 'async';
    image.draggable = false;
    image.addEventListener('load', () => {
      if (token !== this.loadToken) return;
      window.clearTimeout(this.pendingTimer);
      this.present(photo, image, 'is-loaded');
      this.loadedImage = image;
      this.zoomButton.hidden = false;
      if (this.isEnlarged) this.setEnlarged(true);
    });
    image.addEventListener('error', () => {
      if (token !== this.loadToken) return;
      window.clearTimeout(this.pendingTimer);
      console.warn(`Photo not found: ${source.path}`);
      this.showMissing(photo, 'Photo coming soon', source.path);
    });
    this.pendingTimer = window.setTimeout(() => {
      if (token !== this.loadToken) return;
      this.present(photo, element('div', 'polaroid__developing', 'Developing…'), 'is-loading');
    }, PENDING_DELAY_MS);
    image.src = resolveAssetUrl(source.path);
  }

  /** The placeholder card shown when there is no photo yet (or the file is missing). */
  private showMissing(photo: PhotoItem, label: string, path: string | null): void {
    const card = element('div', 'polaroid__missing');
    card.append(
      element('span', 'polaroid__missing-art'),
      element('span', 'polaroid__missing-label', label),
    );
    // The file name helps whoever is adding photos; it isn't shown in the finished game.
    if (path && import.meta.env.DEV) {
      card.append(element('span', 'polaroid__missing-path', path));
    }
    this.present(photo, card, 'is-missing');
  }

  private present(photo: PhotoItem, content: HTMLElement, state: string): void {
    this.loadedImage = null;
    this.zoomButton.hidden = true;
    if (this.isEnlarged) this.setEnlarged(false);
    this.slot.replaceChildren(content);
    this.polaroid.className = `polaroid ${state}`;
    this.caption.textContent = photo.caption ?? '';
    this.caption.hidden = !photo.caption;
    this.fitToStage();
  }

  /**
   * Makes the frame fit between the title and the hints: a long caption first gets a
   * wider strip, then the photo shrinks, and as a last resort the caption is cut short
   * (it is shown in full in the enlarged view).
   */
  private fitToStage(): void {
    const style = this.polaroid.style;
    const px = parseFloat(getComputedStyle(this.root).getPropertyValue('--px')) || 1;
    const overflow = (): number => (this.polaroid.offsetHeight - this.stage.clientHeight) / px;
    let height = PHOTO_HEIGHT;
    style.setProperty('--photo-height', String(height));
    style.setProperty('--caption-width', String(CAPTION_WIDTH));
    style.removeProperty('--caption-lines');
    this.polaroid.classList.remove('is-cramped');

    if (overflow() > 0) {
      style.setProperty('--caption-width', String(WIDE_CAPTION_WIDTH));
    }
    // A smaller photo can change how the caption wraps, so settle over a few passes.
    for (let pass = 0; pass < 4 && overflow() > 0 && height > MIN_PHOTO_HEIGHT; pass++) {
      height = Math.max(MIN_PHOTO_HEIGHT, Math.floor(height - overflow() - 1));
      style.setProperty('--photo-height', String(height));
    }
    const excess = overflow();
    if (excess > 0) {
      const lines = Math.floor((this.caption.offsetHeight / px - excess) / CAPTION_LINE_HEIGHT);
      style.setProperty('--caption-lines', String(Math.max(1, lines)));
      this.polaroid.classList.add('is-cramped');
      if (import.meta.env.DEV) {
        console.warn('Photo caption is too long to fit; it is cut short (enlarge to read it all).');
      }
    }
  }

  private preload(photo: PhotoItem | undefined): void {
    const source = classifyPhotoSource(photo?.src);
    if (source.kind === 'file') {
      const image = new Image();
      image.decoding = 'async';
      image.src = resolveAssetUrl(source.path);
    }
  }

  private setEnlarged(enlarged: boolean): void {
    if (enlarged && !this.loadedImage) return;
    this.enlarged.hidden = !enlarged;
    if (enlarged && this.loadedImage) {
      this.enlargedImage.src = this.loadedImage.src;
      this.enlargedImage.alt = this.loadedImage.alt;
      this.enlargedCaption.textContent = this.caption.textContent;
      this.enlargedCaption.hidden = this.caption.hidden;
    }
  }

  private readonly handleSwipeStart = (event: PointerEvent): void => {
    event.preventDefault();
    this.swipeStart = { x: event.clientX, y: event.clientY, id: event.pointerId };
  };

  private readonly handleSwipeEnd = (event: PointerEvent): void => {
    const start = this.swipeStart;
    this.swipeStart = null;
    if (!start || start.id !== event.pointerId) return;
    const dx = event.clientX - start.x;
    const dy = event.clientY - start.y;
    if (Math.abs(dx) >= SWIPE_DISTANCE && Math.abs(dx) > Math.abs(dy)) {
      this.go(dx < 0 ? 1 : -1);
    } else if (this.isEnlarged) {
      this.setEnlarged(false);
    } else if (event.target instanceof Node && this.slot.contains(event.target)) {
      this.setEnlarged(true);
    }
  };
}
