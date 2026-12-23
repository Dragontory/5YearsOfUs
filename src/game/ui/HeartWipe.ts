const SVG = 'http://www.w3.org/2000/svg';
/** The game's size in pixels: the wipe is drawn in the same pixels as the world. */
const WIDTH = 480;
const HEIGHT = 270;
/** A heart about 1 unit across, its middle at (0, 0). */
const HEART_PATH =
  'M0 0.38 C-0.42 0.08 -0.62 -0.22 -0.5 -0.44 C-0.38 -0.64 -0.1 -0.62 0 -0.4 ' +
  'C0.1 -0.62 0.38 -0.64 0.5 -0.44 C0.62 -0.22 0.42 0.08 0 0.38 Z';
let wipes = 0;

/**
 * Closes the screen down to a heart around (x, y) in game pixels, then to nothing, in
 * the color of the fades; calls `covered` once it has closed. Returns the overlay, to
 * remove once something else covers the screen.
 */
export function heartWipe(
  parent: HTMLElement,
  at: { readonly x: number; readonly y: number },
  ms: number,
  color: readonly [number, number, number],
  covered: () => void,
): SVGSVGElement {
  const id = `heart-wipe-${++wipes}`;
  const svg = document.createElementNS(SVG, 'svg');
  svg.setAttribute('class', 'heart-wipe');
  svg.setAttribute('viewBox', `0 0 ${WIDTH} ${HEIGHT}`);
  svg.setAttribute('preserveAspectRatio', 'none');
  svg.setAttribute('aria-hidden', 'true');
  svg.setAttribute('shape-rendering', 'crispEdges');
  const mask = document.createElementNS(SVG, 'mask');
  mask.id = id;
  const all = document.createElementNS(SVG, 'rect');
  all.setAttribute('width', String(WIDTH));
  all.setAttribute('height', String(HEIGHT));
  all.setAttribute('fill', 'white');
  const heart = document.createElementNS(SVG, 'path');
  heart.setAttribute('d', HEART_PATH);
  heart.setAttribute('fill', 'black');
  mask.append(all, heart);
  const cover = document.createElementNS(SVG, 'rect');
  cover.setAttribute('width', String(WIDTH));
  cover.setAttribute('height', String(HEIGHT));
  cover.setAttribute('fill', `rgb(${color.join(' ')})`);
  cover.setAttribute('mask', `url(#${id})`);
  svg.append(mask, cover);
  parent.append(svg);

  // Big enough at first to clear every corner, wherever she stands.
  const reach = Math.hypot(Math.max(at.x, WIDTH - at.x), Math.max(at.y, HEIGHT - at.y));
  const start = reach * 2.6;
  const began = performance.now();
  const step = (now: number): void => {
    if (!svg.isConnected) return;
    const t = Math.min(1, (now - began) / ms);
    // Slow at first, then quickly closing; whole pixels, like the world.
    const size = Math.round(start * (1 - t) ** 2.2);
    heart.setAttribute(
      'transform',
      `translate(${Math.round(at.x)} ${Math.round(at.y)}) scale(${size})`,
    );
    if (t < 1) requestAnimationFrame(step);
    else covered();
  };
  step(began);
  return svg;
}
