/**
 * Pure math for fitting the fixed-resolution game canvas into the browser viewport.
 *
 * Pixel art only looks crisp when every game pixel covers the same whole number of
 * physical screen pixels. Because browsers measure in CSS pixels and screens can have a
 * fractional devicePixelRatio, the integer step is chosen in *device* pixels and then
 * converted back to a CSS zoom.
 */

/**
 * - `integer`: always whole device-pixel steps (pixel-perfect, may leave wide borders).
 * - `fit`: fill as much of the viewport as possible (pixels may differ by 1 device pixel).
 * - `auto`: integer when that still fills at least `minIntegerFill` of the screen,
 *   otherwise fit. This avoids tiny letterboxed games on small screens.
 */
export type ScalingMode = 'integer' | 'fit' | 'auto';

export interface ScalingOptions {
  readonly mode: ScalingMode;
  /** For `auto` mode: the smallest acceptable integer/fit ratio (0–1). */
  readonly minIntegerFill: number;
}

export interface ScaleRequest extends ScalingOptions {
  /** Available space in CSS pixels. */
  readonly viewportWidth: number;
  readonly viewportHeight: number;
  readonly devicePixelRatio: number;
  /** Logical game resolution in game pixels. */
  readonly baseWidth: number;
  readonly baseHeight: number;
}

export interface ScaleResult {
  /** CSS pixels per game pixel (Phaser's ScaleManager "zoom"). */
  readonly zoom: number;
  /** Physical screen pixels per game pixel. */
  readonly devicePixelsPerGamePixel: number;
  /** True when every game pixel maps to the same whole number of device pixels. */
  readonly pixelPerfect: boolean;
  /** Final canvas size in CSS pixels. */
  readonly cssWidth: number;
  readonly cssHeight: number;
}

/** Absorbs floating-point error such as 3.9999999 when the fit is really exactly 4. */
const EPSILON = 1e-6;

export function computeScale(request: ScaleRequest): ScaleResult {
  const dpr = isPositiveNumber(request.devicePixelRatio) ? request.devicePixelRatio : 1;
  const viewportWidth = Math.max(0, request.viewportWidth);
  const viewportHeight = Math.max(0, request.viewportHeight);

  const rawFit = Math.min(
    (viewportWidth * dpr) / request.baseWidth,
    (viewportHeight * dpr) / request.baseHeight,
  );
  // A zero-sized or hidden container must not collapse the canvas to nothing.
  const fit = isPositiveNumber(rawFit) ? rawFit : 1;
  const wholeSteps = Math.floor(fit + EPSILON);

  let deviceScale: number;
  switch (request.mode) {
    case 'integer':
      deviceScale = wholeSteps >= 1 ? wholeSteps : fit;
      break;
    case 'fit':
      deviceScale = fit;
      break;
    case 'auto':
      deviceScale =
        wholeSteps >= 1 && wholeSteps / fit >= request.minIntegerFill ? wholeSteps : fit;
      break;
  }

  const zoom = deviceScale / dpr;
  return {
    zoom,
    devicePixelsPerGamePixel: deviceScale,
    pixelPerfect: Number.isInteger(deviceScale),
    cssWidth: request.baseWidth * zoom,
    cssHeight: request.baseHeight * zoom,
  };
}

function isPositiveNumber(value: number): boolean {
  return Number.isFinite(value) && value > 0;
}
