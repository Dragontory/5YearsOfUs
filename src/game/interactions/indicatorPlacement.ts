import type { Point } from '../utils/geometry';

/** Indicator bubble size in pixels (see art/indicatorArt.ts). */
export const INDICATOR_WIDTH = 9;
export const INDICATOR_HEIGHT = 9;

export interface StandingFigure {
  /** Center of the feet. */
  readonly x: number;
  /** Bottom of the feet. */
  readonly y: number;
  /** Visible height in pixels. */
  readonly height: number;
  /** Visible width in pixels. */
  readonly width: number;
}

/**
 * Where to draw an indicator whose tail should touch `anchor`, without covering the
 * player. Indicators sit above everything, so one for a short object right behind the
 * player would otherwise be drawn over the player's face. In that case it is lifted
 * to just above the player's head.
 */
export function placeIndicator(anchor: Point, player: StandingFigure): Point {
  const headTop = player.y - player.height;
  const overlapsX = Math.abs(anchor.x - player.x) < (INDICATOR_WIDTH + player.width) / 2;
  const overlapsY = anchor.y > headTop && anchor.y - INDICATOR_HEIGHT < player.y;
  return overlapsX && overlapsY ? { x: anchor.x, y: headTop - 1 } : anchor;
}
