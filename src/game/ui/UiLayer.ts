import { setThumbnailScale } from './photos/thumbnails';
import { toDataUrl } from '../art/toDataUrl';
import {
  UI_COLORS,
  paintIcon,
  paintCardFrame,
  paintPanel,
  paintPhotoPlaceholder,
  paintPlate,
  paintPlateSelected,
  paintPortraitFrame,
} from '../art/uiArt';
import type { ViewportScaler } from '../systems/ViewportScaler';

/**
 * The DOM layer that sits exactly on top of the game canvas, for interface elements
 * that need real text and full-resolution photos (dialogue, photo viewer).
 *
 * It is sized in game pixels: CSS can use `calc(N * var(--px))` for N game pixels, so
 * the interface scales with the game and pixel-art frames stay crisp.
 */
export class UiLayer {
  readonly element: HTMLElement;
  private readonly frame: HTMLElement;
  private readonly unsubscribe: () => void;

  constructor(frame: HTMLElement, element: HTMLElement, scaler: ViewportScaler) {
    this.frame = frame;
    this.element = element;
    this.setScale(scaler.current.zoom);
    this.unsubscribe = scaler.onChange((scale) => this.setScale(scale.zoom));
    installUiArt(document.documentElement);
  }

  destroy(): void {
    this.unsubscribe();
  }

  private setScale(cssPixelsPerGamePixel: number): void {
    this.frame.style.setProperty('--px', `${cssPixelsPerGamePixel}px`);
    setThumbnailScale(cssPixelsPerGamePixel);
  }
}

/** Publishes the pixel-art UI pieces as CSS custom properties (data URLs). */
function installUiArt(root: HTMLElement): void {
  const art: Record<string, string> = {
    '--ui-panel': toDataUrl(paintPanel()),
    '--ui-card-frame': toDataUrl(paintCardFrame()),
    '--ui-plate': toDataUrl(paintPlate()),
    '--ui-portrait-frame': toDataUrl(paintPortraitFrame()),
    '--ui-photo-placeholder': toDataUrl(paintPhotoPlaceholder()),
    '--icon-next': toDataUrl(paintIcon('next', UI_COLORS.frame)),
    '--icon-left': toDataUrl(paintIcon('left', UI_COLORS.plateText)),
    '--icon-right': toDataUrl(paintIcon('right', UI_COLORS.plateText)),
    '--icon-close': toDataUrl(paintIcon('close', UI_COLORS.plateText)),
    '--icon-zoom-ink': toDataUrl(paintIcon('zoom', UI_COLORS.ink)),
    '--icon-heart': toDataUrl(paintIcon('heart', UI_COLORS.plateText)),
    '--icon-heart-rose': toDataUrl(paintIcon('heart', UI_COLORS.frame)),
    '--icon-heart-gold': toDataUrl(paintIcon('heart', UI_COLORS.gold)),
    '--icon-heart-ink': toDataUrl(paintIcon('heart', UI_COLORS.ink)),
    '--icon-menu': toDataUrl(paintIcon('menu', UI_COLORS.plateText)),
    '--icon-paw': toDataUrl(paintIcon('paw', UI_COLORS.plateText)),
    '--icon-paw-gold': toDataUrl(paintIcon('paw', UI_COLORS.gold)),
    '--icon-paw-rose': toDataUrl(paintIcon('paw', UI_COLORS.frame)),
    '--icon-lock': toDataUrl(paintIcon('lock', '#9c9095')),
    '--icon-close-ink': toDataUrl(paintIcon('close', UI_COLORS.ink)),
    '--icon-left-ink': toDataUrl(paintIcon('left', UI_COLORS.ink)),
    '--icon-right-ink': toDataUrl(paintIcon('right', UI_COLORS.ink)),
    '--ui-plate-selected': toDataUrl(paintPlateSelected()),
  };
  for (const [name, url] of Object.entries(art)) {
    root.style.setProperty(name, `url("${url}")`);
  }
}
