import { TITLE_CARD_ART } from '../../art/skylineArt';
import { toDataUrl } from '../../art/toDataUrl';
import { element } from '../dom';

const FADE_MS = 450;

/**
 * The card shown while travelling between places ("Chapter 3 · Beachwood Park"). It
 * covers the game, so it lives as long as the game does and survives scene changes.
 */
export class TitleCard {
  private readonly root = element('div', 'title-card');
  private readonly art = document.createElement('img');
  /** Pictures already painted, by location id. */
  private readonly pictures = new Map<string, string>();
  private readonly kicker = element('div', 'title-card__kicker');
  private readonly title = element('div', 'title-card__title');
  private hideTimer: number | undefined;

  constructor(parent: HTMLElement) {
    this.root.hidden = true;
    this.root.setAttribute('role', 'status');
    this.art.className = 'title-card__art';
    this.art.alt = '';
    this.art.hidden = true;
    this.root.append(this.art, this.kicker, this.title, element('div', 'title-card__hearts'));
    parent.append(this.root);
  }

  /**
   * Fades the card in; resolves once it fully covers the game. A place with a picture
   * (see art/skylineArt.ts) shows it above the title.
   */
  show(kicker: string | null, title: string, placeId?: string): Promise<void> {
    window.clearTimeout(this.hideTimer);
    const picture = placeId === undefined ? undefined : this.picture(placeId);
    this.art.hidden = picture === undefined;
    if (picture !== undefined) this.art.src = picture;
    this.kicker.textContent = kicker ?? '';
    this.kicker.hidden = kicker === null;
    this.title.textContent = title;
    const wasVisible = this.root.classList.contains('is-visible');
    this.root.hidden = false;
    // Apply the hidden state first so the fade runs.
    void this.root.offsetWidth;
    this.root.classList.add('is-visible');
    return wait(wasVisible ? 0 : FADE_MS);
  }

  /** Fades the card out, revealing the game. */
  hide(): void {
    this.root.classList.remove('is-visible');
    window.clearTimeout(this.hideTimer);
    this.hideTimer = window.setTimeout(() => {
      this.root.hidden = true;
    }, FADE_MS);
  }

  destroy(): void {
    window.clearTimeout(this.hideTimer);
    this.root.remove();
  }

  private picture(placeId: string): string | undefined {
    const cached = this.pictures.get(placeId);
    if (cached !== undefined) return cached;
    const paint = TITLE_CARD_ART[placeId];
    if (!paint) return undefined;
    const url = toDataUrl(paint());
    this.pictures.set(placeId, url);
    return url;
  }
}

export function wait(ms: number): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}
