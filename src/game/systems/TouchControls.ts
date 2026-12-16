import { paintGlyph } from '../art/indicatorArt';
import type { IndicatorIcon } from '../interactions/types';
import { PixelBuffer } from '../art/pixelBuffer';
import type { DirectionalInput } from '../utils/movement';
import { NO_DIRECTION, joystickToDirections } from '../utils/joystick';

export type TouchControlsMode = 'auto' | 'on' | 'off';

/**
 * `?touch=1` forces the controls on (handy for testing on a laptop), `?touch=0` hides
 * them, overriding the settings menu. Undefined when the address doesn't say.
 */
export function touchControlsModeFromQuery(search: string): TouchControlsMode | undefined {
  const value = new URLSearchParams(search).get('touch');
  if (value === '1' || value === 'on') return 'on';
  if (value === '0' || value === 'off') return 'off';
  return undefined;
}

/** Joystick art size in art pixels and on screen in CSS pixels (5 CSS px per art pixel). */
const BASE_ART = 22;
const KNOB_ART = 10;
const ART_SCALE = 5;
const BASE_RADIUS_CSS = (BASE_ART * ART_SCALE) / 2;
/** How far the knob can travel from the center, in CSS pixels. */
const KNOB_TRAVEL_CSS = 34;
/** Interact button art size in art pixels (shown at 4 CSS px per art pixel). */
const BUTTON_ART = 20;

/**
 * On-screen controls for phones and tablets.
 *
 * - A floating joystick: touch anywhere in the lower-left area and drag. It appears
 *   under the thumb and returns to its resting corner on release.
 * - An interact button (lower right). It lights up and shows an icon when there is
 *   something to interact with, or an arrow while dialogue is open.
 *
 * DOM-based, so the controls stay thumb-sized whatever the game's pixel scale is, and
 * multi-touch friendly (walk with one thumb while pressing the button with the other).
 */
export class TouchControls {
  private readonly root = document.createElement('div');
  private readonly zone = document.createElement('div');
  private readonly joystick = document.createElement('div');
  private readonly knob = document.createElement('div');
  private readonly button = document.createElement('div');
  private readonly buttonIcon = document.createElement('div');
  private readonly interactListeners = new Set<() => void>();
  private readonly glyphUrls = new Map<IndicatorIcon, string>();
  private hint: IndicatorIcon | null = null;
  private mode: TouchControlsMode;
  private readonly coarsePointer: MediaQueryList;
  private pointerId: number | null = null;
  private originX = 0;
  private originY = 0;
  private directions: DirectionalInput = NO_DIRECTION;
  private touchSeen = false;
  private suppressed = false;

  constructor(container: HTMLElement, mode: TouchControlsMode) {
    this.mode = mode;
    this.coarsePointer = window.matchMedia('(pointer: coarse)');

    this.root.className = 'touch-controls';
    this.zone.className = 'touch-zone';
    this.joystick.className = 'joystick is-resting';
    this.knob.className = 'joystick__knob';
    this.joystick.style.backgroundImage = `url(${joystickBaseArt()})`;
    this.knob.style.backgroundImage = `url(${joystickKnobArt()})`;
    this.joystick.append(this.knob);
    this.button.className = 'touch-button';
    this.button.style.backgroundImage = `url(${buttonBaseArt()})`;
    this.buttonIcon.className = 'touch-button__icon';
    this.button.append(this.buttonIcon);
    this.root.append(this.zone, this.joystick, this.button);
    this.root.setAttribute('aria-hidden', 'true');
    container.append(this.root);

    this.zone.addEventListener('pointerdown', this.handlePointerDown);
    this.zone.addEventListener('pointermove', this.handlePointerMove);
    this.zone.addEventListener('pointerup', this.handlePointerEnd);
    this.zone.addEventListener('pointercancel', this.handlePointerEnd);
    this.zone.addEventListener('lostpointercapture', this.handlePointerEnd);
    this.button.addEventListener('pointerdown', this.handleButtonDown);
    for (const type of ['pointerup', 'pointercancel', 'pointerleave'] as const) {
      this.button.addEventListener(type, this.handleButtonUp);
    }
    window.addEventListener('pointerdown', this.handleAnyPointer, { passive: true });
    window.addEventListener('blur', this.release);
    this.coarsePointer.addEventListener('change', this.updateVisibility);
    this.updateVisibility();
  }

  /** Currently held directions (all false when the joystick isn't touched). */
  read(): DirectionalInput {
    return this.directions;
  }

  /** Calls `listener` whenever the interact button is pressed. Returns an unsubscribe function. */
  onInteract(listener: () => void): () => void {
    this.interactListeners.add(listener);
    return () => {
      this.interactListeners.delete(listener);
    };
  }

  /** What the interact button would do now (null: nothing, shown dimmed). */
  setInteractHint(hint: IndicatorIcon | null): void {
    if (hint === this.hint) return;
    this.hint = hint;
    this.button.classList.toggle('is-ready', hint !== null);
    this.buttonIcon.style.backgroundImage = hint ? `url(${this.glyphUrl(hint)})` : '';
  }

  /** "auto" shows the controls on touch screens and after the first touch anywhere. */
  setMode(mode: TouchControlsMode): void {
    if (mode === this.mode) return;
    this.mode = mode;
    this.updateVisibility();
  }

  /**
   * Hides the joystick and button while a full-screen interface (dialogue, photos) is
   * open, so taps reach that interface instead.
   */
  setSuppressed(suppressed: boolean): void {
    if (suppressed === this.suppressed) return;
    this.suppressed = suppressed;
    this.updateVisibility();
  }

  destroy(): void {
    this.interactListeners.clear();
    window.removeEventListener('pointerdown', this.handleAnyPointer);
    window.removeEventListener('blur', this.release);
    this.coarsePointer.removeEventListener('change', this.updateVisibility);
    this.root.remove();
  }

  private readonly updateVisibility = (): void => {
    const visible =
      !this.suppressed &&
      (this.mode === 'on' ||
        (this.mode === 'auto' && (this.coarsePointer.matches || this.touchSeen)));
    this.root.hidden = !visible;
    if (!visible) this.release();
  };

  private readonly handleAnyPointer = (event: PointerEvent): void => {
    if (event.pointerType === 'touch' && !this.touchSeen) {
      this.touchSeen = true;
      this.updateVisibility();
    }
  };

  private readonly handlePointerDown = (event: PointerEvent): void => {
    if (this.pointerId !== null) return;
    event.preventDefault();
    this.pointerId = event.pointerId;
    this.zone.setPointerCapture(event.pointerId);

    // Keep the whole joystick on screen even when touching near an edge.
    this.originX = Math.max(
      BASE_RADIUS_CSS,
      Math.min(window.innerWidth - BASE_RADIUS_CSS, event.clientX),
    );
    this.originY = Math.max(
      BASE_RADIUS_CSS,
      Math.min(window.innerHeight - BASE_RADIUS_CSS, event.clientY),
    );
    this.joystick.style.left = `${this.originX}px`;
    this.joystick.style.top = `${this.originY}px`;
    this.joystick.classList.remove('is-resting');
    this.joystick.classList.add('is-active');
    this.track(event);
  };

  private readonly handlePointerMove = (event: PointerEvent): void => {
    if (event.pointerId === this.pointerId) {
      this.track(event);
    }
  };

  private readonly handlePointerEnd = (event: PointerEvent): void => {
    if (event.pointerId === this.pointerId) {
      this.release();
    }
  };

  private readonly release = (): void => {
    this.pointerId = null;
    this.directions = NO_DIRECTION;
    this.knob.style.transform = '';
    this.joystick.style.left = '';
    this.joystick.style.top = '';
    this.joystick.classList.remove('is-active');
    this.joystick.classList.add('is-resting');
  };

  private readonly handleButtonDown = (event: PointerEvent): void => {
    event.preventDefault();
    this.button.classList.add('is-pressed');
    for (const listener of this.interactListeners) {
      listener();
    }
  };

  private readonly handleButtonUp = (): void => {
    this.button.classList.remove('is-pressed');
  };

  private glyphUrl(icon: IndicatorIcon): string {
    let url = this.glyphUrls.get(icon);
    if (!url) {
      url = toDataUrl(paintGlyph(icon, '#fff6ec'));
      this.glyphUrls.set(icon, url);
    }
    return url;
  }

  private track(event: PointerEvent): void {
    const dx = event.clientX - this.originX;
    const dy = event.clientY - this.originY;
    this.directions = joystickToDirections(dx, dy, KNOB_TRAVEL_CSS);

    const distance = Math.hypot(dx, dy);
    const limit = distance > KNOB_TRAVEL_CSS ? KNOB_TRAVEL_CSS / distance : 1;
    // Snap the knob to whole art pixels so it moves like pixel art, not a smooth blob.
    const snap = (value: number): number => Math.round((value * limit) / ART_SCALE) * ART_SCALE;
    this.knob.style.transform = `translate(${snap(dx)}px, ${snap(dy)}px)`;
  }
}

/** Ring with four small direction arrows, as a data URL. */
function joystickBaseArt(): string {
  const art = new PixelBuffer(BASE_ART, BASE_ART);
  const center = BASE_ART / 2;
  art.fillEllipse(center, center, center - 1, center - 1, 'rgba(246, 231, 216, 0.5)');
  art.fillEllipse(center, center, center - 3, center - 3, 'rgba(27, 20, 36, 0.45)');
  const arrow = 'rgba(246, 231, 216, 0.85)';
  for (let i = 0; i < 2; i++) {
    // Up, down, left, right chevrons, each 2 rows deep.
    art.fillRect(center - 1 - i, 4 + i, 2 + i * 2, 1, arrow);
    art.fillRect(center - 1 - i, BASE_ART - 5 - i, 2 + i * 2, 1, arrow);
    art.fillRect(4 + i, center - 1 - i, 1, 2 + i * 2, arrow);
    art.fillRect(BASE_ART - 5 - i, center - 1 - i, 1, 2 + i * 2, arrow);
  }
  art.outline('rgba(34, 22, 31, 0.6)');
  return toDataUrl(art);
}

/** Round button base for the interact button, as a data URL. */
function buttonBaseArt(): string {
  const art = new PixelBuffer(BUTTON_ART, BUTTON_ART);
  const center = BUTTON_ART / 2;
  art.fillEllipse(center, center, center - 1, center - 1, 'rgba(246, 231, 216, 0.55)');
  art.fillEllipse(center, center, center - 2.5, center - 2.5, 'rgba(90, 61, 85, 0.7)');
  art.outline('rgba(34, 22, 31, 0.7)');
  return toDataUrl(art);
}

function joystickKnobArt(): string {
  const art = new PixelBuffer(KNOB_ART, KNOB_ART);
  const center = KNOB_ART / 2;
  art.fillEllipse(center, center, center - 1, center - 1, (x, y) =>
    x + y < KNOB_ART - 4 ? '#fff6ec' : x + y < KNOB_ART + 1 ? '#f2dccb' : '#d8bfae',
  );
  art.outline('#22161f');
  return toDataUrl(art);
}

function toDataUrl(art: PixelBuffer): string {
  const canvas = document.createElement('canvas');
  canvas.width = art.width;
  canvas.height = art.height;
  const ctx = canvas.getContext('2d');
  if (ctx) art.draw(ctx);
  return canvas.toDataURL();
}
