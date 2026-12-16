import { toCanvas } from '../../../art/canvasArt';
import { paintJourneyMap, paintMapMarker, type MapMarkerState } from '../../../art/mapArt';
import { toDataUrl } from '../../../art/toDataUrl';
import type { JournalChapter } from '../../../journal/journal';
import { element } from '../../dom';
import { dottedLine, MAP_LABELS, MAP_SIZE, MAP_STOPS, type MapPoint } from '../../map/mapLayout';
import type { MenuKey } from '../menuKeys';
import type { MenuScreen } from '../MenuStack';
import { createPanel } from '../panel';

export interface MapScreenOptions {
  readonly chapters: readonly JournalChapter[];
  /** Where she is now (a location id), if in a chapter. */
  readonly currentId: string | null;
  readonly onTravel: (chapter: JournalChapter) => void;
  readonly onClose: () => void;
}

let mapArtUrl: string | null = null;
const markerUrls = new Map<MapMarkerState, string>();

/**
 * The journey so far on an illustrated map, from Ohio to the California coast. Reached
 * places can be chosen to travel back to; the next new place shows as "?", later ones
 * are greyed out.
 */
export class MapScreen implements MenuScreen {
  readonly element: HTMLElement;
  private readonly options: MapScreenOptions;
  private readonly stops: { chapter: JournalChapter; button: HTMLButtonElement }[] = [];
  private readonly name: HTMLElement;
  private readonly status: HTMLElement;
  private readonly hint: HTMLElement;
  private index = 0;

  constructor(options: MapScreenOptions) {
    this.options = options;
    const { screen, body } = createPanel({
      title: 'Our Journey',
      className: 'chapter-map',
      onClose: options.onClose,
      veil: true,
    });
    this.element = screen;

    const view = element('div', 'chapter-map__view');
    mapArtUrl ??= toCanvas(paintJourneyMap()).toDataURL();
    const art = element('img', 'chapter-map__art');
    art.src = mapArtUrl;
    art.alt = '';
    art.draggable = false;
    view.append(art, this.drawRoute());
    for (const label of MAP_LABELS) {
      const text = element('span', 'chapter-map__label', label.text);
      place(text, label);
      view.append(text);
    }

    options.chapters.forEach((chapter) => {
      const point = MAP_STOPS[chapter.location.id];
      if (!point) return;
      const state = markerState(chapter);
      const selectable = chapter.unlocked;
      const marker = element(selectable ? 'button' : 'span', `map-stop map-stop--${state}`);
      marker.style.backgroundImage = `url(${markerUrl(state)})`;
      marker.textContent = state === 'new' ? '?' : `${chapter.location.chapter ?? ''}`;
      place(marker, point);
      if (chapter.location.id === options.currentId) {
        marker.classList.add('is-current');
        const here = element('span', 'map-here');
        place(here, point);
        view.append(here);
      }
      view.append(marker);
      if (marker instanceof HTMLButtonElement) {
        marker.type = 'button';
        const stopIndex = this.stops.length;
        marker.addEventListener('click', () => {
          if (this.index === stopIndex) this.travel();
          else this.select(stopIndex);
        });
        marker.addEventListener('focus', () => this.mark(stopIndex));
        this.stops.push({ chapter, button: marker });
      }
    });

    const info = element('div', 'chapter-map__info');
    this.name = element('p', 'chapter-map__name');
    this.status = element('p', 'chapter-map__status');
    this.hint = element('p', 'chapter-map__hint');
    this.hint.addEventListener('click', () => this.travel());
    info.append(this.name, this.status, this.hint);
    body.append(view, info);

    const current = this.stops.findIndex((stop) => stop.chapter.location.id === options.currentId);
    this.index = current >= 0 ? current : this.stops.length - 1;
  }

  handleKey(key: MenuKey): boolean {
    const count = this.stops.length;
    if (count === 0) return false;
    switch (key) {
      case 'left':
      case 'up':
        this.select((this.index - 1 + count) % count);
        return true;
      case 'right':
      case 'down':
        this.select((this.index + 1) % count);
        return true;
      case 'confirm':
        this.travel();
        return true;
      default:
        return false;
    }
  }

  activate(): void {
    this.select(this.index);
  }

  destroy(): void {}

  private travel(): void {
    const stop = this.stops[this.index];
    if (!stop || stop.chapter.location.id === this.options.currentId) return;
    this.options.onTravel(stop.chapter);
  }

  private select(index: number): void {
    this.mark(index);
    this.stops[index]?.button.focus({ preventScroll: true });
  }

  private mark(index: number): void {
    this.index = index;
    this.stops.forEach((stop, i) => stop.button.classList.toggle('is-selected', i === index));
    const chapter = this.stops[index]?.chapter;
    if (!chapter) return;
    const number = chapter.location.chapter ?? index + 1;
    this.name.textContent = `Chapter ${number} · ${chapter.name ?? '???'}`;
    this.status.textContent = !chapter.visited
      ? 'A new place awaits.'
      : chapter.completed
        ? `Complete · ${memoriesText(chapter)}`
        : memoriesText(chapter);
    this.status.classList.toggle('has-heart', chapter.visited && chapter.total > 0);
    const here = chapter.location.id === this.options.currentId;
    this.hint.textContent = here ? 'You are here' : 'Travel here ▸';
    this.hint.classList.toggle('is-action', !here);
    this.stops[index]?.button.setAttribute(
      'aria-label',
      `${this.name.textContent}. ${this.status.textContent} ${here ? 'You are here.' : ''}`,
    );
  }

  /** The route between the chapters, in story order: walked, next, and still ahead. */
  private drawRoute(): HTMLCanvasElement {
    const canvas = element('canvas', 'chapter-map__route');
    canvas.width = MAP_SIZE.width;
    canvas.height = MAP_SIZE.height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return canvas;
    const { chapters } = this.options;
    for (let i = 0; i + 1 < chapters.length; i++) {
      const from = chapters[i];
      const to = chapters[i + 1];
      const a = from ? MAP_STOPS[from.location.id] : undefined;
      const b = to ? MAP_STOPS[to.location.id] : undefined;
      if (!a || !b || !to) continue;
      if (to.visited) {
        dots(ctx, a, b, 5, 2, '#b3607e');
      } else if (to.unlocked) {
        dots(ctx, a, b, 5, 2, '#fff6ec');
      } else {
        dots(ctx, a, b, 4, 1, 'rgba(90, 70, 90, 0.45)');
      }
    }
    return canvas;
  }
}

function dots(
  ctx: CanvasRenderingContext2D,
  a: MapPoint,
  b: MapPoint,
  spacing: number,
  size: number,
  color: string,
): void {
  ctx.fillStyle = color;
  for (const dot of dottedLine(a, b, spacing)) {
    ctx.fillRect(dot.x - Math.floor(size / 2), dot.y - Math.floor(size / 2), size, size);
  }
}

function markerState(chapter: JournalChapter): MapMarkerState {
  if (!chapter.unlocked) return 'locked';
  if (!chapter.visited) return 'new';
  return chapter.completed ? 'complete' : 'visited';
}

function markerUrl(state: MapMarkerState): string {
  let url = markerUrls.get(state);
  if (!url) {
    url = toDataUrl(paintMapMarker(state));
    markerUrls.set(state, url);
  }
  return url;
}

function memoriesText(chapter: JournalChapter): string {
  if (chapter.total === 0) return 'No memories here';
  return `${chapter.found}/${chapter.total} ${chapter.total === 1 ? 'memory' : 'memories'}`;
}

/** Positions an element's center on a map point (in game pixels, scaled by --px). */
function place(node: HTMLElement, point: MapPoint): void {
  node.style.setProperty('--x', `${point.x}`);
  node.style.setProperty('--y', `${point.y}`);
}
