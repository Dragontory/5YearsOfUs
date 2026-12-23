import { playSound } from '../../audio/soundBoard';
import type { ActionInput } from '../../systems/ActionInput';
import { createRng } from '../../utils/random';
import { element, pointerButton } from '../dom';
import { UI_TEXT } from '../strings';

const SVG = 'http://www.w3.org/2000/svg';
/** Faint stars scattered round the constellation. */
const FIELD_STARS = 70;

/**
 * The constellation: ten stars on the outline of a heart (in a 100 × 100 view), from the
 * dip at its top round to its point and back. Pure, for tests.
 */
export function heartConstellation(): readonly { readonly x: number; readonly y: number }[] {
  const at = [0, 0.6, 1.15, 1.75, 2.45, Math.PI];
  const ts = [
    ...at,
    ...at
      .slice(1, -1)
      .reverse()
      .map((t) => Math.PI * 2 - t),
  ];
  return ts.map((t) => {
    const x = 16 * Math.sin(t) ** 3;
    const y = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
    return { x: Math.round((50 + x * 2.2) * 10) / 10, y: Math.round((46 - y * 2.2) * 10) / 10 };
  });
}

/**
 * Looking through the telescope: a round view of the night sky, faint stars drifting a
 * little, in which a heart-shaped constellation draws itself star by star, with a
 * caption under it. E, Escape or a tap closes it.
 */
export class TelescopeView {
  private readonly root = element('div', 'telescope');
  private readonly sky = document.createElementNS(SVG, 'svg');
  private readonly caption = element('p', 'telescope__caption');
  private resolveClosed: (() => void) | null = null;
  private opened = 0;

  constructor(layer: HTMLElement) {
    this.root.hidden = true;
    this.root.setAttribute('role', 'dialog');
    this.root.setAttribute('aria-modal', 'true');
    this.root.setAttribute('aria-label', UI_TEXT.telescope.title);
    this.sky.setAttribute('viewBox', '0 0 100 100');
    this.sky.setAttribute('class', 'telescope__sky');
    this.sky.setAttribute('aria-hidden', 'true');
    const lens = element('div', 'telescope__lens');
    lens.append(this.sky, element('div', 'telescope__rim'));
    const hint = element('p', 'telescope__hint');
    hint.append(
      element('span', 'telescope__keys', UI_TEXT.telescope.keys),
      element('span', 'telescope__touch', UI_TEXT.telescope.touch),
    );
    this.root.append(element('div', 'telescope__backdrop'), lens, this.caption, hint);
    this.root.addEventListener('pointerdown', (event) => {
      event.preventDefault();
      this.close();
    });
    const close = pointerButton('telescope__close pixel-plate', UI_TEXT.telescope.close, () =>
      this.close(),
    );
    close.textContent = '✕';
    this.root.append(close);
    layer.append(this.root);
  }

  get isOpen(): boolean {
    return this.resolveClosed !== null;
  }

  /** Opens the view; resolves once it is closed. */
  show(action: { readonly caption?: string }, options: { reducedMotion: boolean }): Promise<void> {
    this.close();
    this.drawSky();
    this.caption.textContent = action.caption ?? '';
    this.caption.hidden = (action.caption ?? '').trim() === '';
    this.root.classList.toggle('is-still', options.reducedMotion);
    this.root.classList.remove('is-shown');
    this.root.hidden = false;
    playSound('telescope');
    this.opened = performance.now();
    requestAnimationFrame(() => this.root.classList.add('is-shown'));
    return new Promise((resolve) => {
      this.resolveClosed = resolve;
    });
  }

  /** Call every frame: E or Escape closes it (after a moment, so it isn't closed at once). */
  update(actions: ActionInput): void {
    if (!this.isOpen) return;
    const early = performance.now() - this.opened < 400;
    if (actions.consume('cancel') || (actions.consume('interact') && !early)) this.close();
  }

  close(): void {
    if (!this.resolveClosed) return;
    this.root.hidden = true;
    this.sky.replaceChildren();
    const resolve = this.resolveClosed;
    this.resolveClosed = null;
    resolve();
  }

  destroy(): void {
    this.close();
    this.root.remove();
  }

  private drawSky(): void {
    const rng = createRng(523);
    const field = document.createElementNS(SVG, 'g');
    field.setAttribute('class', 'telescope__field');
    for (let i = 0; i < FIELD_STARS; i++) {
      const star = document.createElementNS(SVG, 'circle');
      star.setAttribute('cx', (rng() * 100).toFixed(1));
      star.setAttribute('cy', (rng() * 100).toFixed(1));
      star.setAttribute('r', (0.25 + rng() * 0.45).toFixed(2));
      star.setAttribute('opacity', (0.3 + rng() * 0.5).toFixed(2));
      star.style.setProperty('--i', String(i % 7));
      field.append(star);
    }
    const points = heartConstellation();
    const lines = document.createElementNS(SVG, 'g');
    lines.setAttribute('class', 'telescope__lines');
    const stars = document.createElementNS(SVG, 'g');
    stars.setAttribute('class', 'telescope__stars');
    points.forEach((point, index) => {
      const next = points[(index + 1) % points.length]!;
      const line = document.createElementNS(SVG, 'line');
      line.setAttribute('x1', String(point.x));
      line.setAttribute('y1', String(point.y));
      line.setAttribute('x2', String(next.x));
      line.setAttribute('y2', String(next.y));
      line.setAttribute('pathLength', '1');
      line.style.setProperty('--i', String(index));
      lines.append(line);
      const star = document.createElementNS(SVG, 'path');
      const { x, y } = point;
      // A little four-pointed sparkle.
      star.setAttribute(
        'd',
        `M${x} ${y - 2.4}L${x + 0.6} ${y - 0.6}L${x + 2.4} ${y}L${x + 0.6} ${y + 0.6}L${x} ${y + 2.4}L${x - 0.6} ${y + 0.6}L${x - 2.4} ${y}L${x - 0.6} ${y - 0.6}Z`,
      );
      star.style.setProperty('--i', String(index));
      stars.append(star);
    });
    this.sky.replaceChildren(field, lines, stars);
  }
}
