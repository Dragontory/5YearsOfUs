import {
  paintJourneyArrow,
  paintPaperLantern,
  paintPlane,
  paintRoadTripCar,
} from '../../art/journeyArt';
import { toDataUrl } from '../../art/toDataUrl';
import { element } from '../dom';
import { journeyMapUrl } from '../map/journeyMapUrl';
import type { MapPoint } from '../map/mapLayout';
import {
  JOURNEY_MS,
  easeInOut,
  headingOnPath,
  journeyPath,
  pointOnPath,
  trailDots,
  type JourneyVehicle,
} from '../map/journeyPath';
import { UI_TEXT } from '../strings';
import { wait } from './TitleCard';

const FADE_MS = 450;
/** A moment to see where they have arrived before the title card. */
const ARRIVED_MS = 500;
/** With reduced motion: the whole trip at once, shown this long. */
const STILL_MS = 1600;
/** Dots of the trail, this far apart along the way (game pixels). */
const TRAIL_SPACING = 5;

export interface JourneyOptions {
  readonly from: MapPoint;
  readonly to: MapPoint;
  readonly vehicle: JourneyVehicle;
  /** The two places' names, for the caption. */
  readonly fromName: string;
  readonly toName: string;
  readonly reducedMotion: boolean;
}

/**
 * The journey between two far-apart chapters (Ohio to California), played on the chapter
 * map between leaving one and the next one's title card: a plane flies (or a car drives,
 * or a lantern drifts) from one stop to the other, leaving a dotted trail. Interact, Escape or a tap skips to
 * the end. It lives as long as the game, under the title card.
 */
export class Journey {
  private readonly root = element('div', 'journey');
  private readonly view = element('div', 'journey__view');
  private readonly map = document.createElement('img');
  private readonly trail = element('div', 'journey__trail');
  private readonly shadow = document.createElement('img');
  private readonly vehicle = document.createElement('img');
  private readonly fromName = element('span', 'journey__place');
  private readonly toName = element('span', 'journey__place');
  private readonly stops = [element('span', 'journey__stop'), element('span', 'journey__stop')];
  private readonly pictures = new Map<JourneyVehicle, string>();
  private frame = 0;
  private hideTimer: number | undefined;
  private skip: (() => void) | null = null;

  constructor(parent: HTMLElement) {
    this.root.hidden = true;
    this.root.setAttribute('role', 'status');
    this.map.className = 'journey__map';
    this.map.alt = '';
    this.shadow.className = 'journey__shadow';
    this.shadow.alt = '';
    this.vehicle.className = 'journey__vehicle';
    this.vehicle.alt = '';
    this.stops[1]!.classList.add('journey__stop--to');
    this.view.append(this.map, this.trail, ...this.stops, this.shadow, this.vehicle);
    const arrow = document.createElement('img');
    arrow.className = 'journey__arrow';
    arrow.alt = '';
    arrow.src = toDataUrl(paintJourneyArrow());
    const caption = element('p', 'journey__caption');
    caption.append(this.fromName, arrow, this.toName);
    this.root.append(this.view, caption);
    this.root.addEventListener('pointerdown', () => this.skip?.());
    parent.append(this.root);
  }

  /** True while a journey is on screen. */
  get isPlaying(): boolean {
    return !this.root.hidden;
  }

  /**
   * Fades in over the (already dark) game, plays the trip and resolves once it has
   * arrived. The overlay stays up until hide(), so the title card can fade in over it.
   */
  async play(options: JourneyOptions): Promise<void> {
    window.clearTimeout(this.hideTimer);
    const path = journeyPath(options.from, options.to, options.vehicle);
    const dots = trailDots(path, TRAIL_SPACING).map((dot) => {
      const node = element('span', 'journey__dot');
      place(node, dot);
      return { node, t: dot.t };
    });
    this.trail.replaceChildren(...dots.map((dot) => dot.node));
    this.map.src = journeyMapUrl();
    this.vehicle.src = this.picture(options.vehicle);
    this.shadow.src = this.vehicle.src;
    this.shadow.hidden = options.vehicle !== 'plane';
    this.root.dataset.vehicle = options.vehicle;
    this.fromName.textContent = options.fromName;
    this.toName.textContent = options.toName;
    this.root.setAttribute('aria-label', UI_TEXT.journey(options.fromName, options.toName));
    place(this.stops[0]!, options.from);
    place(this.stops[1]!, options.to);

    const draw = (t: number): void => {
      this.drawTrail(dots, t);
      const at = pointOnPath(path, t);
      const heading = headingOnPath(path, t);
      if (options.vehicle === 'plane') {
        // The art points west; turn it to the course. Its shadow falls below and right.
        this.vehicle.style.setProperty('--turn', `${heading - Math.PI}rad`);
        this.shadow.style.setProperty('--turn', `${heading - Math.PI}rad`);
        const climb = Math.sin(Math.PI * t) * 10;
        place(this.vehicle, { x: at.x, y: at.y - climb });
        place(this.shadow, { x: at.x + 3, y: at.y + 4 });
      } else if (options.vehicle === 'lantern') {
        // Drifting on the air: swaying gently, bobbing as it floats.
        this.vehicle.style.setProperty('--turn', `${Math.sin(t * Math.PI * 5) * 0.12}rad`);
        this.vehicle.classList.remove('is-flipped');
        const sway = Math.sin(t * Math.PI * 6) * 1.5;
        const bob = 7 + Math.sin(t * Math.PI * 4) * 2;
        place(this.vehicle, { x: at.x + sway, y: at.y - bob });
      } else {
        this.vehicle.style.setProperty('--turn', '0rad');
        this.vehicle.classList.toggle('is-flipped', Math.cos(heading) > 0);
        const bump = Math.round(t * 60) % 2;
        place(this.vehicle, { x: at.x, y: at.y - 4 - bump });
      }
    };

    draw(0);
    this.root.hidden = false;
    void this.root.offsetWidth;
    this.root.classList.add('is-visible');
    await wait(FADE_MS);

    if (options.reducedMotion) {
      draw(1);
      await wait(STILL_MS);
      return;
    }
    await new Promise<void>((resolve) => {
      const duration = JOURNEY_MS[options.vehicle];
      const start = performance.now();
      const finish = (): void => {
        this.stopListening();
        draw(1);
        resolve();
      };
      const onKey = (event: KeyboardEvent): void => {
        if (['Enter', ' ', 'e', 'E', 'Escape'].includes(event.key)) finish();
      };
      this.skip = finish;
      window.addEventListener('keydown', onKey);
      const tick = (now: number): void => {
        const t = Math.min(1, (now - start) / duration);
        draw(easeInOut(t));
        if (t >= 1) {
          finish();
          return;
        }
        this.frame = requestAnimationFrame(tick);
      };
      this.frame = requestAnimationFrame(tick);
      this.stopListening = () => {
        cancelAnimationFrame(this.frame);
        window.removeEventListener('keydown', onKey);
        this.skip = null;
        this.stopListening = () => {};
      };
    });
    await wait(ARRIVED_MS);
  }

  /** Fades the journey out (once the title card covers it). */
  hide(): void {
    this.root.classList.remove('is-visible');
    window.clearTimeout(this.hideTimer);
    this.hideTimer = window.setTimeout(() => {
      this.root.hidden = true;
    }, FADE_MS);
  }

  destroy(): void {
    this.stopListening();
    window.clearTimeout(this.hideTimer);
    this.root.remove();
  }

  private stopListening: () => void = () => {};

  /** Shows the trail up to `t` of the way. */
  private drawTrail(dots: readonly { node: HTMLElement; t: number }[], t: number): void {
    for (const dot of dots) {
      const hidden = dot.t > t;
      if (dot.node.hidden !== hidden) dot.node.hidden = hidden;
    }
  }

  private picture(vehicle: JourneyVehicle): string {
    let url = this.pictures.get(vehicle);
    if (!url) {
      url = toDataUrl(
        vehicle === 'plane'
          ? paintPlane()
          : vehicle === 'lantern'
            ? paintPaperLantern()
            : paintRoadTripCar(),
      );
      this.pictures.set(vehicle, url);
    }
    return url;
  }
}

/** Positions an element's center on a map point (in game pixels, scaled by --px). */
function place(node: HTMLElement, point: MapPoint): void {
  node.style.setProperty('--x', `${point.x}`);
  node.style.setProperty('--y', `${point.y}`);
}
