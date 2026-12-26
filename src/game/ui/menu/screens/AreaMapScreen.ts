import { playSound } from '../../../audio/soundBoard';
import {
  clampPan,
  closeScale,
  fitScale,
  keepInside,
  panToward,
  spreadLabels,
  type AreaLabel,
  type Box,
  type Inset,
} from '../../../maps/areaMap';
import type { Hint } from '../../../progress/hints';
import type { Facing } from '../../../utils/facing';
import type { Point } from '../../../utils/geometry';
import { element, pointerButton } from '../../dom';
import { UI_TEXT } from '../../strings';
import type { MenuKey } from '../menuKeys';
import type { MenuScreen } from '../MenuStack';
import { createPanel } from '../panel';

/** A way out of the place, for the map. */
export interface AreaExit {
  readonly at: Point;
  readonly direction: Facing;
  readonly open: boolean;
  readonly label: string;
}

/** Someone shown on the map, by their head. */
export interface AreaPerson {
  readonly at: Point;
  readonly name: string;
  /** Their head as a picture; a plain dot without one. */
  readonly head: string | null;
}

/** Everything the area map shows (positions in world pixels). */
export interface AreaMapView {
  readonly title: string;
  readonly world: { readonly width: number; readonly height: number };
  /** The place drawn at full size (made when the map opens). */
  readonly picture: () => HTMLCanvasElement | null;
  readonly her: AreaPerson;
  readonly him: AreaPerson | null;
  /** The memories she has found here. */
  readonly memories: readonly { readonly title: string; readonly at: Point }[];
  readonly exits: readonly AreaExit[];
  readonly labels: readonly AreaLabel[];
  /** "You're around the Oval". */
  readonly where: string;
  /** How many of the memories here she's found (none for a place without any). */
  readonly found: { readonly found: number; readonly total: number } | null;
  readonly hint: Hint;
}

export interface AreaMapScreenOptions {
  readonly view: AreaMapView;
  /** Opened from "Hint": the hint shows straight away. */
  readonly showHint: boolean;
  readonly onClose: () => void;
}

/** The map's window, in game pixels (as wide as the chapter map's, with room for words below). */
export const AREA_VIEW = { width: 440, height: 168 } as const;
/** How far one arrow press looks around the closer view (game pixels). */
const PAN_STEP = 40;
/** Area names are this tall (game pixels, their line height in main.css), with a pixel between. */
const LABEL_HEIGHT = 13;
/** The interface font at its size, for measuring names (one font pixel per game pixel). */
const LABEL_FONT = `${1400 / 75}px 'Jersey 10', ui-rounded, system-ui, sans-serif`;
/** The hint's circle is never drawn smaller than this radius (game pixels). */
const MIN_RING = 9;
/** The room each kind of marker needs around its point to be seen whole (game pixels). */
const INSETS = {
  exit: { left: 5, right: 5, top: 5, bottom: 5 },
  memory: { left: 4, right: 4, top: 4, bottom: 4 },
  // A head above the point, and her heart above that.
  her: { left: 8, right: 8, top: 21, bottom: 1 },
  him: { left: 8, right: 8, top: 13, bottom: 1 },
} as const satisfies Record<string, Inset>;

/**
 * The map of the place she's in, from the pause menu: the place in miniature, where she
 * and he are, the memories she's found, the ways out and the names of its areas. The
 * whole place fits at first; Z looks closer (around her) and the arrows or a drag look
 * around. H (or "Hint") rings roughly where a memory she hasn't found is, and says
 * which way it is.
 */
export class AreaMapScreen implements MenuScreen {
  readonly element: HTMLElement;
  private readonly view: AreaMapView;
  private readonly panel: HTMLElement;
  private readonly window: HTMLElement;
  private readonly layer: HTMLElement;
  private readonly canvas: HTMLCanvasElement;
  private readonly hintText: HTMLElement;
  private readonly keys: HTMLElement;
  private readonly zoomButton: HTMLButtonElement;
  private readonly markers: {
    node: HTMLElement;
    at: Point;
    inset: Inset;
    /** Names never cover it (the people and the hearts). */
    keepClear: boolean;
  }[] = [];
  private readonly labels: { node: HTMLElement; label: AreaLabel; width: number }[] = [];
  private ring: HTMLElement | null = null;
  /** Where her, him and the hearts are drawn, for keeping names off them. */
  private clear: Box[] = [];
  private full: HTMLCanvasElement | null = null;
  private readonly fit: number;
  private scale: number;
  private pan: Point = { x: 0, y: 0 };
  private close = false;
  private hintShown = false;
  private drag: { id: number; from: Point; pan: Point } | null = null;

  constructor(options: AreaMapScreenOptions) {
    this.view = options.view;
    const { screen, panel, body } = createPanel({
      title: this.view.title,
      className: 'area-map',
      onClose: options.onClose,
      veil: true,
    });
    this.element = screen;
    this.panel = panel;

    this.window = element('div', 'area-map__view');
    this.window.setAttribute('role', 'img');
    const { found } = this.view;
    this.window.setAttribute(
      'aria-label',
      UI_TEXT.areaMap.described(
        this.view.title,
        this.view.where,
        found ? UI_TEXT.areaMap.foundLong(found.found, found.total) : null,
      ),
    );
    this.layer = element('div', 'area-map__layer');
    this.canvas = element('canvas', 'area-map__picture');
    this.layer.append(this.canvas);
    this.window.append(this.layer);
    this.addMarkers();
    this.listenForDrags();

    const info = element('div', 'area-map__info');
    const text = element('div', 'area-map__text');
    const where = element('p', 'area-map__where', this.view.where);
    if (found) {
      where.append(
        ' · ',
        element('span', 'area-map__found', UI_TEXT.areaMap.found(found.found, found.total)),
      );
    }
    this.hintText = element('p', 'area-map__hint');
    this.hintText.setAttribute('aria-live', 'polite');
    this.keys = element('p', 'area-map__keys', UI_TEXT.areaMap.keys);
    text.append(where, this.hintText, this.keys);
    const buttons = element('div', 'area-map__buttons');
    this.zoomButton = pointerButton('area-map__button pixel-plate', UI_TEXT.areaMap.zoomIn, () =>
      this.toggleZoom(),
    );
    this.zoomButton.textContent = UI_TEXT.areaMap.zoomIn;
    const hintButton = pointerButton('area-map__button pixel-plate', UI_TEXT.areaMap.hint, () =>
      this.showHint(),
    );
    hintButton.textContent = UI_TEXT.areaMap.hint;
    buttons.append(this.zoomButton, hintButton);
    info.append(text, buttons);
    body.append(this.window, info);

    this.fit = fitScale(this.view.world, AREA_VIEW);
    this.scale = this.fit;
    this.drawPicture();
    if (options.showHint) this.showHint(false);
  }

  handleKey(key: MenuKey): boolean {
    switch (key) {
      case 'zoom':
      case 'confirm':
        this.toggleZoom();
        return true;
      case 'hint':
        this.showHint();
        return true;
      case 'left':
      case 'right':
      case 'up':
      case 'down': {
        if (!this.close) return true;
        const dx = key === 'left' ? PAN_STEP : key === 'right' ? -PAN_STEP : 0;
        const dy = key === 'up' ? PAN_STEP : key === 'down' ? -PAN_STEP : 0;
        this.moveTo({ x: this.pan.x + dx, y: this.pan.y + dy });
        return true;
      }
      default:
        return false;
    }
  }

  activate(): void {}

  destroy(): void {
    // The full-size picture can be big (a theme park is 1920 × 1344): let it go.
    if (this.full) this.full.width = 0;
    this.full = null;
    this.canvas.width = 0;
  }

  /** Shows the hint: its words, and its circle on the map (looked at, when closer). */
  private showHint(withSound = true): void {
    const { hint } = this.view;
    if (withSound && !this.hintShown) playSound('menu-select');
    this.hintShown = true;
    this.hintText.textContent = hint.lines.join(' ');
    this.panel.classList.add('has-hint');
    if (hint.circle && !this.ring) {
      this.ring = element('span', 'area-map__ring');
      this.layer.append(this.ring);
    }
    if (hint.circle && this.close) {
      this.moveTo(panToward(hint.circle, this.scale, this.view.world, AREA_VIEW));
    }
    this.placeMarkers();
  }

  private toggleZoom(): void {
    playSound('menu-move');
    this.close = !this.close;
    this.scale = this.close ? closeScale(this.fit) : this.fit;
    const focus =
      this.close && this.hintShown && this.view.hint.circle
        ? this.view.hint.circle
        : this.view.her.at;
    this.pan = panToward(focus, this.scale, this.view.world, AREA_VIEW);
    this.zoomButton.textContent = this.close ? UI_TEXT.areaMap.zoomOut : UI_TEXT.areaMap.zoomIn;
    this.zoomButton.setAttribute(
      'aria-label',
      this.close ? UI_TEXT.areaMap.zoomOut : UI_TEXT.areaMap.zoomIn,
    );
    this.keys.textContent = this.close ? UI_TEXT.areaMap.keysClose : UI_TEXT.areaMap.keys;
    this.window.classList.toggle('is-close', this.close);
    this.drawPicture();
  }

  private moveTo(pan: Point): void {
    this.pan = clampPan(pan, this.scale, this.view.world, AREA_VIEW);
    this.layer.style.setProperty('--pan-x', `${this.pan.x}`);
    this.layer.style.setProperty('--pan-y', `${this.pan.y}`);
    this.placeLabels();
  }

  /** Draws the picture at the current scale, then puts everything on it. */
  private drawPicture(): void {
    const size = this.pictureSize();
    this.full ??= this.view.picture();
    if (this.full) {
      const small = shrinkPicture(this.full, size.width, size.height);
      this.canvas.width = small.width;
      this.canvas.height = small.height;
      this.canvas.getContext('2d')?.drawImage(small, 0, 0);
      small.width = 0;
    } else {
      this.canvas.width = size.width;
      this.canvas.height = size.height;
    }
    this.canvas.style.setProperty('--w', `${size.width}`);
    this.canvas.style.setProperty('--h', `${size.height}`);
    this.moveTo(this.pan);
    this.placeMarkers();
  }

  /** The picture's size at the current scale (game pixels). */
  private pictureSize(): { width: number; height: number } {
    return {
      width: Math.max(1, Math.round(this.view.world.width * this.scale)),
      height: Math.max(1, Math.round(this.view.world.height * this.scale)),
    };
  }

  /** Puts the markers, names and hint circle where they go at the current scale. */
  private placeMarkers(): void {
    const size = this.pictureSize();
    const at = (point: Point): Point => ({ x: point.x * this.scale, y: point.y * this.scale });
    const clear: Box[] = [];
    for (const marker of this.markers) {
      const point = keepInside(at(marker.at), marker.inset, size);
      place(marker.node, point);
      if (marker.keepClear) {
        const { left, right, top, bottom } = marker.inset;
        clear.push({
          left: point.x - left,
          right: point.x + right,
          top: point.y - top,
          bottom: point.y + bottom,
        });
      }
    }
    this.clear = clear;
    this.placeLabels();
    const circle = this.view.hint.circle;
    if (this.ring && circle) {
      place(this.ring, at(circle));
      const radius = Math.max(MIN_RING, Math.round(circle.radius * this.scale));
      this.ring.style.setProperty('--r', `${radius}`);
    }
  }

  /**
   * Area names: inside the picture, apart from each other, off her, him and the hearts
   * (stepping just below or above one if they'd cover it), and (looking closer) only those
   * wholly in sight.
   */
  private placeLabels(): void {
    const size = this.pictureSize();
    const sight = {
      left: -this.pan.x,
      right: -this.pan.x + AREA_VIEW.width,
      top: -this.pan.y,
      bottom: -this.pan.y + AREA_VIEW.height,
    };
    const names = this.labels.map((entry, index) => {
      const half = entry.width / 2 + 2;
      const inset = { left: half, right: half, top: 7, bottom: 7 };
      const point = keepInside(
        { x: entry.label.x * this.scale, y: entry.label.y * this.scale },
        inset,
        size,
      );
      const inSight =
        point.x - half >= sight.left &&
        point.x + half <= sight.right &&
        point.y - 7 >= sight.top &&
        point.y + 7 <= sight.bottom;
      return { ...point, width: entry.width, index, inSight };
    });
    const candidates = names.filter((name) => name.inSight);
    const within = {
      left: Math.max(sight.left, 0),
      right: Math.min(sight.right, size.width),
      top: Math.max(sight.top, 0),
      bottom: Math.min(sight.bottom, size.height),
    };
    const shown = new Map(
      spreadLabels(candidates, LABEL_HEIGHT, this.clear, 3, within).map((n) => [n.index, n]),
    );
    for (const name of names) {
      const entry = this.labels[name.index];
      if (!entry) continue;
      const spot = shown.get(name.index);
      entry.node.hidden = !spot;
      place(entry.node, spot ?? name);
    }
  }

  private addMarkers(): void {
    const measure = textMeasurer();
    for (const label of this.view.labels) {
      const node = element('span', 'area-map__label', label.text);
      this.labels.push({ node, label, width: measure(label.text) });
      this.layer.append(node);
    }
    for (const exit of this.view.exits) {
      const node = element('span', `area-map__exit area-map__exit--${exit.direction}`);
      node.classList.toggle('is-closed', !exit.open);
      node.title = exit.label;
      this.add(node, exit.at, INSETS.exit);
    }
    for (const memory of this.view.memories) {
      const node = element('span', 'area-map__memory');
      node.title = memory.title;
      this.add(node, memory.at, INSETS.memory, true);
    }
    if (this.view.him) {
      const him = this.person(this.view.him, 'area-map__person');
      this.add(him, this.view.him.at, INSETS.him, true);
    }
    const her = this.person(this.view.her, 'area-map__person area-map__person--her');
    this.add(her, this.view.her.at, INSETS.her, true);
  }

  private person(person: AreaPerson, className: string): HTMLElement {
    const node = element('span', className);
    node.title = person.name;
    if (person.head) {
      const head = element('img', 'area-map__head');
      head.src = person.head;
      head.alt = '';
      head.draggable = false;
      node.append(head);
    } else {
      node.classList.add('is-dot');
    }
    return node;
  }

  private add(node: HTMLElement, at: Point, inset: Inset, keepClear = false): void {
    this.markers.push({ node, at, inset, keepClear });
    this.layer.append(node);
  }

  /** In the closer view, dragging (finger or mouse) looks around. */
  private listenForDrags(): void {
    this.window.addEventListener('pointerdown', (event) => {
      if (!this.close) return;
      this.drag = {
        id: event.pointerId,
        from: { x: event.clientX, y: event.clientY },
        pan: this.pan,
      };
      this.window.setPointerCapture?.(event.pointerId);
      event.preventDefault();
    });
    this.window.addEventListener('pointermove', (event) => {
      const drag = this.drag;
      if (!drag || drag.id !== event.pointerId) return;
      // Screen pixels to game pixels: the window is AREA_VIEW.width game pixels wide.
      const perPixel = AREA_VIEW.width / Math.max(1, this.window.getBoundingClientRect().width);
      this.moveTo({
        x: drag.pan.x + (event.clientX - drag.from.x) * perPixel,
        y: drag.pan.y + (event.clientY - drag.from.y) * perPixel,
      });
    });
    const end = (event: PointerEvent): void => {
      if (this.drag?.id === event.pointerId) this.drag = null;
    };
    this.window.addEventListener('pointerup', end);
    this.window.addEventListener('pointercancel', end);
  }
}

/** Positions a marker's center on a point of the picture (game pixels). */
function place(node: HTMLElement, at: Point): void {
  node.style.setProperty('--x', `${Math.round(at.x)}`);
  node.style.setProperty('--y', `${Math.round(at.y)}`);
}

/** How wide a name is in the interface font (game pixels), or a fair guess without it. */
function textMeasurer(): (text: string) => number {
  const ctx = document.createElement('canvas').getContext('2d');
  if (ctx) ctx.font = LABEL_FONT;
  return (text) => Math.ceil(ctx ? ctx.measureText(text).width : text.length * 6.6);
}

/**
 * Shrinks a picture to a size, halving step by step so the colors of everything in it
 * are kept (one big step would skip whole rows of pixels).
 */
function shrinkPicture(
  source: HTMLCanvasElement,
  width: number,
  height: number,
): HTMLCanvasElement {
  let current = source;
  while (current.width / 2 >= width && current.height / 2 >= height) {
    const half = document.createElement('canvas');
    half.width = Math.ceil(current.width / 2);
    half.height = Math.ceil(current.height / 2);
    const ctx = half.getContext('2d');
    if (!ctx) break;
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(current, 0, 0, half.width, half.height);
    if (current !== source) current.width = 0;
    current = half;
  }
  const out = document.createElement('canvas');
  out.width = Math.max(1, Math.round(width));
  out.height = Math.max(1, Math.round(height));
  const ctx = out.getContext('2d');
  if (ctx) {
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(current, 0, 0, out.width, out.height);
  }
  if (current !== source) current.width = 0;
  return out;
}
