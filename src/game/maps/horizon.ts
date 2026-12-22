import { SUN_SIZE } from '../art/beachSky';
import { GAME_CONFIG } from '../config/gameConfig';
import type { Point } from '../utils/geometry';
import type { MapDefinition, MapHorizon } from './mapTypes';
import { terrainTileIndices } from './tilesets';

/**
 * Where the sky meets the sea on a beach map, and where the sun is as it goes down: the
 * pure part, so it can be tested without a game running (scenes/location/Horizon.ts
 * draws it).
 */

/** How high the sun's middle stands over the horizon before it starts going down (pixels). */
export const SUN_REST = 15;

/** The horizon's y (pixels): the bottom of the sky. */
export function horizonY(horizon: MapHorizon): number {
  return horizon.rows * GAME_CONFIG.tileSize;
}

/**
 * The sun's middle when it has gone `progress` of the way down: 0 resting low over the
 * sea, 1 just under the horizon, out of sight.
 */
export function sunAt(horizon: MapHorizon, progress: number): Point {
  const p = Math.max(0, Math.min(1, progress));
  const tile = GAME_CONFIG.tileSize;
  const drop = SUN_REST + SUN_SIZE / 2 + 1;
  return { x: (horizon.sun + 0.5) * tile, y: horizonY(horizon) - SUN_REST + p * drop };
}

/** Watching the sunset, at most this much of the sky shows above the horizon (pixels). */
export const SKY_SHOWN = 76;

/**
 * …while their feet stay this far above the bottom of the screen, clear of the words
 * (the dialogue box covers the bottom 76 pixels).
 */
export const WORDS_CLEARANCE = 84;

/** The top of the view (pixels) for watching the sunset sitting with their feet at `feetY`. */
export function sunsetViewTop(horizon: MapHorizon, feetY: number): number {
  return Math.max(feetY + WORDS_CLEARANCE - GAME_CONFIG.height, horizonY(horizon) - SKY_SHOWN);
}

/**
 * Whether, sitting on row `row`, the whole sun shows above them with them above the words;
 * and the lowest row where it does.
 */
export function sunsetFits(horizon: MapHorizon, row: number): boolean {
  const feetY = row * GAME_CONFIG.tileSize + GAME_CONFIG.tileSize - 3;
  return sunsetViewTop(horizon, feetY) <= sunAt(horizon, 0).y - SUN_SIZE / 2 - 2;
}

export function lowestSunsetRow(horizon: MapHorizon): number {
  let row = horizon.rows;
  while (sunsetFits(horizon, row + 1)) row++;
  return row;
}

/** How many rows of the sun's picture show above the horizon, its middle at `sunY`. */
export function sunShowing(horizon: MapHorizon, sunY: number): number {
  const top = sunY - SUN_SIZE / 2;
  return Math.max(0, Math.min(SUN_SIZE, Math.round(horizonY(horizon) - top)));
}

/**
 * How far the sun's path on the water reaches below the horizon (pixels): down to a
 * little short of the shore under the sun.
 */
export function sunPathLength(map: MapDefinition, horizon: MapHorizon): number {
  const tile = GAME_CONFIG.tileSize;
  const ocean = terrainTileIndices(map.tileset).get('ocean');
  let row = horizon.rows;
  while (row < map.height && ocean?.has(map.tiles[row]?.[horizon.sun] ?? -1)) row++;
  return Math.max(tile, row * tile - horizonY(horizon) - 14);
}
