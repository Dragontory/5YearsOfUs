import { playSound } from '../../audio/soundBoard';
import {
  ENVELOPE,
  paintEnvelopeBack,
  paintEnvelopePocket,
  paintFlapClosed,
  paintFlapOpen,
  paintWaxHeart,
} from '../../art/envelopeArt';
import type { PixelBuffer } from '../../art/pixelBuffer';
import { cachedDataUrl } from '../../art/toDataUrl';
import type { HandwrittenLetterContent } from '../../content/types';
import type { ActionInput } from '../../systems/ActionInput';
import { resolveAssetUrl } from '../../utils/assetUrl';
import { element, pointerButton } from '../dom';
import { classifyPhotoSource } from '../photos/photoSource';
import { UI_TEXT } from '../strings';
import {
  createPaperMesh,
  creaseContrast,
  posePaper,
  shadeTriangles,
  smooth,
  unfoldSpin,
  type PaperMesh,
} from './paperMesh';
import { PaperRenderer } from './PaperRenderer';

/** The opening, step by step (ms after it begins). */
const T = {
  /** The seal pops, then the flap swings open. */
  flap: 150,
  /** The crumpled letter rises out of the envelope… */
  rise: [700, 1500],
  /** …the envelope drops away… */
  away: 1400,
  /** …the ball floats to the middle… */
  float: [1500, 2200],
  /** …and opens out flat. */
  unfold: [2100, 4900],
  /** The flat paper gives way to the page itself. */
  settle: [4800, 5200],
} as const;
/** How big the ball is at first, compared with the flat page. */
const BALL_SCALE = 0.42;
/** Scrolling with the arrow keys (game pixels per second). */
const SCROLL_SPEED = 140;
const ENVELOPE_SCALE = 1.6;

type State = 'closed' | 'envelope' | 'opening' | 'reading';

/**
 * The handwritten letter: an envelope with a heart seal appears; opened, the seal pops,
 * the flap swings up and a crumpled ball of paper rises out of it, floats to the middle
 * of the screen and opens out, creases and all, into the letter itself (the scanned
 * pages), to read and scroll through.
 *
 * Keys: E opens (and hurries the opening) · ↑ ↓ read · ← → pages · Z bigger · Esc
 * closes. Touch: tap the envelope, scroll the pages, ✕ closes. With reduced motion (or
 * without WebGL) the letter simply fades in.
 */
export class HandwrittenLetter {
  private readonly root = element('div', 'letter');
  private readonly stage = element('div', 'letter__stage');
  /** The envelope's inside: also where the ball rises from. */
  private readonly envelope = element('span', 'letter__part letter__back');
  private readonly words = element('span', 'letter__part letter__words');
  private readonly canvas = element('canvas', 'letter__paper');
  private readonly reader = element('div', 'letter__reader');
  private readonly pagesColumn = element('div', 'letter__pages');
  private readonly hint = element('p', 'letter__hint');
  private readonly closeButton: HTMLButtonElement;
  private renderer: PaperRenderer | null | undefined;
  private mesh: PaperMesh | null = null;
  private points = new Float32Array(0);
  private shades = new Float32Array(0);
  private state: State = 'closed';
  private reducedMotion = false;
  private pages: HTMLImageElement[] = [];
  private firstPage: Promise<HTMLImageElement | HTMLCanvasElement> | null = null;
  private frame = 0;
  private startedAt = 0;
  /** The opening's sounds heard so far (the paper rising, then opening out). */
  private cues = 0;
  private resolveClosed: (() => void) | null = null;
  private scrollCarry = 0;
  private zoomed = false;

  constructor(layer: HTMLElement) {
    this.root.hidden = true;
    this.root.setAttribute('role', 'dialog');
    this.root.setAttribute('aria-modal', 'true');
    this.root.setAttribute('aria-label', UI_TEXT.letter.title);
    this.root.style.setProperty('--envelope-scale', String(ENVELOPE_SCALE));

    this.root.style.setProperty('--envelope-w', String(ENVELOPE.width));
    this.root.style.setProperty('--envelope-h', String(ENVELOPE.height));
    this.root.style.setProperty('--envelope-flap', String(ENVELOPE.flap));

    // The envelope's parts are separate layers so the paper can rise between its lining
    // and its pocket: glow, open flap, lining, (the paper), pocket, words, flap, seal.
    this.reader.append(this.pagesColumn);
    this.reader.tabIndex = -1;
    this.stage.append(
      element('span', 'letter__glow'),
      element('span', 'letter__part letter__flap-open'),
      this.envelope,
      this.canvas,
      element('span', 'letter__part letter__pocket'),
      this.words,
      element('span', 'letter__part letter__flap'),
      element('span', 'letter__part letter__seal'),
      this.reader,
    );
    this.stage.setAttribute('aria-label', UI_TEXT.letter.open);
    // A tap opens the envelope; during the opening, it skips to the letter.
    this.stage.addEventListener('pointerdown', (event) => {
      if (this.state === 'envelope') {
        event.preventDefault();
        this.startOpening();
      } else if (this.state === 'opening') {
        this.finishOpening();
      }
    });
    this.closeButton = pointerButton('letter__close pixel-plate', UI_TEXT.letter.close, () =>
      this.close(),
    );
    this.closeButton.textContent = '✕';
    this.root.append(element('div', 'letter__backdrop'), this.stage, this.hint, this.closeButton);
    layer.append(this.root);
  }

  get isOpen(): boolean {
    return this.state !== 'closed';
  }

  /** What is showing: the envelope, the opening, or the letter (for tests and the dev overlay). */
  get phase(): State {
    return this.state;
  }

  /** Shows the envelope; resolves once the letter has been read and closed. */
  open(letter: HandwrittenLetterContent, options: { reducedMotion: boolean }): Promise<void> {
    this.close();
    this.reducedMotion = options.reducedMotion;
    this.state = 'envelope';
    this.zoomed = false;
    this.root.hidden = false;
    this.root.className = 'letter';
    this.root.classList.toggle('is-still', this.reducedMotion);
    this.paintEnvelope();
    this.words.textContent = letter.envelope ?? '';
    this.words.classList.toggle('is-long', (letter.envelope ?? '').trim().length > 22);
    this.words.hidden = (letter.envelope ?? '').trim() === '';
    this.setHint(UI_TEXT.letter.openKeys, UI_TEXT.letter.openTouch);
    this.buildPages(letter);
    // Shown the next frame, so the envelope's entrance plays.
    requestAnimationFrame(() => this.root.classList.add('is-shown'));
    return new Promise((resolve) => {
      this.resolveClosed = resolve;
    });
  }

  /**
   * The envelope's pictures, painted when the letter first opens rather than in every
   * place (most never show it), and only once a session.
   */
  private paintEnvelope(): void {
    if (this.root.style.getPropertyValue('--letter-back')) return;
    const art = (name: string, paint: () => PixelBuffer): void =>
      this.root.style.setProperty(name, `url("${cachedDataUrl(name, paint)}")`);
    art('--letter-back', paintEnvelopeBack);
    art('--letter-pocket', paintEnvelopePocket);
    art('--letter-flap', paintFlapClosed);
    art('--letter-flap-open', paintFlapOpen);
    art('--letter-seal', paintWaxHeart);
  }

  /** Keyboard input, every frame while open. */
  update(actions: ActionInput): void {
    if (this.state === 'envelope') {
      if (actions.consume('interact')) this.startOpening();
      // Escape skips the opening rather than leaving the letter unread.
      else if (actions.consume('cancel')) this.finishOpening();
    } else if (this.state === 'opening') {
      if (actions.consume('interact') || actions.consume('cancel')) this.finishOpening();
    } else if (this.state === 'reading') {
      if (actions.consume('cancel')) this.close();
      else if (actions.consume('previous')) this.jumpPage(-1);
      else if (actions.consume('next')) this.jumpPage(1);
      else if (actions.consume('zoom')) this.setZoomed(!this.zoomed);
      else if (actions.consume('interact'))
        this.reader.scrollBy({ top: this.reader.clientHeight / 3 });
    }
  }

  /** Scrolls the letter (−1 up, 1 down) with the movement keys. */
  scroll(direction: number, deltaMs: number): void {
    if (this.state !== 'reading' || direction === 0) return;
    const px = this.reader.clientHeight / 270;
    this.scrollCarry += direction * SCROLL_SPEED * px * (deltaMs / 1000);
    const whole = Math.trunc(this.scrollCarry);
    if (whole !== 0) {
      this.reader.scrollTop += whole;
      this.scrollCarry -= whole;
    }
  }

  close(): void {
    if (this.state === 'closed') return;
    if (this.state === 'reading') playSound('page', { volume: 0.7 });
    cancelAnimationFrame(this.frame);
    this.state = 'closed';
    this.root.hidden = true;
    this.root.className = 'letter';
    this.renderer?.clear();
    this.pagesColumn.replaceChildren();
    this.pages = [];
    this.firstPage = null;
    const resolve = this.resolveClosed;
    this.resolveClosed = null;
    resolve?.();
  }

  destroy(): void {
    this.close();
    this.renderer?.destroy();
    this.root.remove();
  }

  private setHint(keys: string, touch: string): void {
    this.hint.replaceChildren(
      element('span', 'letter__keys', keys),
      element('span', 'letter__touch', touch),
    );
  }

  /** The pages, ready (but hidden) for when the letter opens; the first one also textures the paper. */
  private buildPages(letter: HandwrittenLetterContent): void {
    const sources = letter.pages.length > 0 ? letter.pages : [''];
    this.pages = sources.map((src, index) => {
      const image = element('img', 'letter__page');
      image.alt =
        index === 0 ? (letter.description ?? UI_TEXT.letter.title) : UI_TEXT.letter.page(index + 1);
      image.decoding = 'async';
      image.draggable = false;
      const source = classifyPhotoSource(src);
      if (source.kind === 'file') {
        image.src = resolveAssetUrl(source.path);
        image.addEventListener('error', () => void this.showPlaceholder(image, source.path), {
          once: true,
        });
      } else {
        void this.showPlaceholder(image);
      }
      this.pagesColumn.append(image);
      return image;
    });
    const first = this.pages[0];
    this.firstPage = first ? whenLoaded(first) : null;
  }

  /** A page that isn't there yet: lined paper saying what to add (or that the file is missing). */
  private async showPlaceholder(image: HTMLImageElement, missing?: string): Promise<void> {
    const canvas = await paintPlaceholderPage(missing);
    image.src = canvas.toDataURL();
  }

  private startOpening(): void {
    if (this.state !== 'envelope') return;
    playSound('envelope');
    this.renderer ??= this.reducedMotion ? undefined : PaperRenderer.create(this.canvas);
    if (this.reducedMotion || !this.renderer) {
      playSound('unfold', { volume: 0.7 });
      this.finishOpening();
      return;
    }
    this.state = 'opening';
    this.root.classList.add('is-opening');
    this.setHint('', '');
    this.startedAt = performance.now();
    this.cues = 0;
    void this.firstPage?.then((page) => {
      if (this.state !== 'opening' || !this.renderer) return;
      this.renderer.setPage(page);
      const aspect = pageAspect(page);
      if (!this.mesh || Math.abs(this.mesh.aspect - aspect) > 0.001) {
        this.mesh = createPaperMesh(aspect);
        this.points = new Float32Array(this.mesh.flat.length);
        this.shades = new Float32Array(this.mesh.triangles.length / 3);
      }
      this.frame = requestAnimationFrame(this.animate);
    });
  }

  /** Every frame of the opening: the ball rising, floating to the middle and opening out. */
  private readonly animate = (now: number): void => {
    if (this.state !== 'opening' || !this.renderer || !this.mesh) return;
    const elapsed = now - this.startedAt;
    this.root.classList.toggle('is-away', elapsed >= T.away);
    if (this.cues === 0 && elapsed >= T.rise[0]) {
      this.cues = 1;
      playSound('crumple');
    } else if (this.cues === 1 && elapsed >= T.unfold[0]) {
      this.cues = 2;
      playSound('unfold');
    }
    this.renderer.resize();

    const box = this.root.getBoundingClientRect();
    const envelope = this.envelope.getBoundingClientRect();
    const target = this.flatTarget(box);
    const pocket = {
      x: envelope.left - box.left + envelope.width / 2,
      y: envelope.top - box.top + envelope.height * 0.55,
    };
    const risen = { x: pocket.x, y: envelope.top - box.top - envelope.height * 0.15 };
    const middle = { x: target.x, y: box.height * 0.46 };

    const rise = smooth(progress(elapsed, T.rise));
    const float = smooth(progress(elapsed, T.float));
    const open = progress(elapsed, T.unfold);
    const opened = smooth(open);
    const ballAt = mix(mix(pocket, risen, rise), middle, float);
    const at = mix(ballAt, target, opened);
    const scale = target.scale * (BALL_SCALE + (1 - BALL_SCALE) * opened);
    const spin = unfoldSpin(elapsed / 1000, open, T.unfold[0] / 1000);

    posePaper(this.mesh, open, spin, this.points);
    shadeTriangles(this.mesh, this.points, creaseContrast(open), this.shades);
    const settle = progress(elapsed, T.settle);
    this.reader.style.opacity = String(settle);
    this.renderer.draw(this.mesh, this.points, this.shades, {
      x: at.x,
      y: at.y,
      scale,
      alpha: 1 - smooth(settle),
    });
    if (elapsed >= T.settle[1]) this.finishOpening();
    else this.frame = requestAnimationFrame(this.animate);
  };

  /** Where the first page sits once the letter is open: the flat paper lands exactly there. */
  private flatTarget(box: DOMRect): { x: number; y: number; scale: number } {
    const page = this.pages[0];
    const rect = page?.getBoundingClientRect();
    if (!rect || rect.height === 0) {
      return { x: box.width / 2, y: box.height / 2, scale: box.height * 0.9 };
    }
    return {
      x: rect.left - box.left + rect.width / 2,
      y: rect.top - box.top + rect.height / 2,
      scale: rect.height,
    };
  }

  /** Straight to the letter (the end of the opening, or instead of it). */
  private finishOpening(): void {
    if (this.state !== 'envelope' && this.state !== 'opening') return;
    cancelAnimationFrame(this.frame);
    this.state = 'reading';
    this.renderer?.clear();
    this.reader.style.opacity = '';
    this.root.classList.add('is-opening', 'is-away', 'is-reading');
    this.reader.scrollTop = 0;
    this.reader.focus({ preventScroll: true });
    this.setHint(UI_TEXT.letter.readKeys, UI_TEXT.letter.readTouch);
  }

  /** Scrolls to the top of the page before or after the one at the top. */
  private jumpPage(step: number): void {
    if (this.pages.length < 2) {
      this.reader.scrollBy({ top: (step * this.reader.clientHeight) / 2 });
      return;
    }
    const tops = this.pages.map((page) => page.offsetTop - this.pagesColumn.offsetTop);
    const current = this.reader.scrollTop + 2;
    let index = 0;
    tops.forEach((top, i) => {
      if (top <= current) index = i;
    });
    const next = Math.max(0, Math.min(tops.length - 1, index + step));
    if (next !== index) playSound('page');
    this.reader.scrollTo({ top: tops[next] ?? 0 });
  }

  private setZoomed(zoomed: boolean): void {
    const ratio = this.reader.scrollTop / Math.max(1, this.reader.scrollHeight);
    this.zoomed = zoomed;
    this.root.classList.toggle('is-zoomed', zoomed);
    this.reader.scrollTop = ratio * this.reader.scrollHeight;
  }
}

function progress(elapsed: number, [from, to]: readonly [number, number]): number {
  return Math.min(1, Math.max(0, (elapsed - from) / (to - from)));
}

function mix(
  a: { readonly x: number; readonly y: number },
  b: { readonly x: number; readonly y: number },
  t: number,
): { x: number; y: number } {
  return { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t };
}

function pageAspect(page: HTMLImageElement | HTMLCanvasElement): number {
  const width = page instanceof HTMLImageElement ? page.naturalWidth : page.width;
  const height = page instanceof HTMLImageElement ? page.naturalHeight : page.height;
  return width > 0 && height > 0 ? width / height : 0.77;
}

/** Resolves with the image once it has loaded (placeholders included). */
function whenLoaded(image: HTMLImageElement): Promise<HTMLImageElement> {
  return new Promise((resolve) => {
    const check = (): void => {
      if (image.complete && image.naturalWidth > 0) resolve(image);
      else image.addEventListener('load', check, { once: true });
    };
    check();
  });
}

let placeholderFont: Promise<unknown> | null = null;

/**
 * A page drawn in code for a letter that hasn't been scanned yet: cream lined paper with
 * a note in the handwriting font saying what to add (or which file couldn't be loaded).
 */
export async function paintPlaceholderPage(missing?: string): Promise<HTMLCanvasElement> {
  // Both weights are separate font files: wait for each, or the canvas uses a fallback.
  placeholderFont ??= Promise.all([
    document.fonts.load('48px Caveat'),
    document.fonts.load('600 48px Caveat'),
  ]).catch(() => undefined);
  await placeholderFont;
  const canvas = document.createElement('canvas');
  canvas.width = 900;
  canvas.height = 1200;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;
  ctx.fillStyle = '#fbf5e8';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = '#c9d6e8';
  ctx.lineWidth = 2;
  for (let y = 180; y < canvas.height - 60; y += 56) {
    ctx.beginPath();
    ctx.moveTo(60, y);
    ctx.lineTo(canvas.width - 60, y);
    ctx.stroke();
  }
  ctx.strokeStyle = '#eeb4b4';
  ctx.beginPath();
  ctx.moveTo(130, 60);
  ctx.lineTo(130, canvas.height - 40);
  ctx.stroke();
  ctx.fillStyle = '#4a3b52';
  ctx.textAlign = 'center';
  const lines = missing ? UI_TEXT.letter.missing(missing) : UI_TEXT.letter.placeholder;
  // (Squeezed to fit between the margin and the edge, should a line be too long.)
  const room = canvas.width - 200;
  ctx.font = '600 54px Caveat, cursive';
  ctx.fillText(lines[0] ?? '', canvas.width / 2 + 30, 340, room);
  ctx.font = '42px Caveat, cursive';
  lines.slice(1).forEach((line, index) => {
    ctx.fillText(line, canvas.width / 2 + 30, 452 + index * 56, room);
  });
  ctx.fillStyle = '#d9577a';
  ctx.font = '64px Caveat, cursive';
  ctx.fillText('♥', canvas.width / 2 + 30, 760);
  return canvas;
}
