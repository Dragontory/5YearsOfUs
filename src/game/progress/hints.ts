import { GAME_CONFIG } from '../config/gameConfig';
import { UI_TEXT } from '../ui/strings';
import type { Point } from '../utils/geometry';

/**
 * Hints for the memories in the place she's in: the nearest one she hasn't found (one
 * needed to finish the chapter first, then the extras), said as a distance, a direction
 * and the name of the area it's in, plus a circle around roughly where it is for the
 * map. Never about hidden stars or the secret: only memories, and him at the ending.
 */

/** A memory she hasn't found yet, where it is on the map. */
export interface HintMemory {
  readonly id: string;
  readonly at: Point;
  /** Needed to finish the chapter (asked about before the extras). */
  readonly required: boolean;
  /** A hint written in the content, said first. */
  readonly hint?: string;
}

export interface HintRequest {
  /** Where she is (world pixels). */
  readonly her: Point;
  /** The memories here she hasn't found that are on the map. */
  readonly unfound: readonly HintMemory[];
  /** How many memories this place has in all. */
  readonly total: number;
  /** Him, when the place's ending is still waiting for her to reach him. */
  readonly waiting?: { readonly name: string; readonly at: Point } | null;
  /** Whether the way forward is open (null where there's none). */
  readonly wayForwardOpen: boolean | null;
  /** The name of the area a point is in, if it has one. */
  readonly regionAt: (point: Point) => string | undefined;
}

/** Roughly where to look, for the map (world pixels). */
export interface HintCircle {
  readonly x: number;
  readonly y: number;
  readonly radius: number;
}

export interface Hint {
  readonly lines: readonly string[];
  readonly circle: HintCircle | null;
  /** The memory it's about, if any. */
  readonly memoryId: string | null;
}

export type CompassDirection =
  'north' | 'north-east' | 'east' | 'south-east' | 'south' | 'south-west' | 'west' | 'north-west';

const COMPASS: readonly CompassDirection[] = [
  'east',
  'south-east',
  'south',
  'south-west',
  'west',
  'north-west',
  'north',
  'north-east',
];

/** Closer than this (in tiles) is "right here". */
export const HINT_CLOSE_TILES = 3;
const NEAR_TILES = 12;
const MIDDLE_TILES = 30;
/** The circle on the map: about this many tiles across its radius, and how far off center. */
const CIRCLE_TILES = 3;
const WOBBLE_TILES = 1;

/** The direction from one point to another, with up the map as north. */
export function compassDirection(from: Point, to: Point): CompassDirection {
  const angle = Math.atan2(to.y - from.y, to.x - from.x);
  const step = Math.round(angle / (Math.PI / 4));
  return COMPASS[(step + 8) % 8]!;
}

/** "not far", "a little way" or "a long way", by distance in tiles. */
export function distanceWords(tiles: number): string {
  const words = UI_TEXT.hints.distance;
  if (tiles < NEAR_TILES) return words.near;
  if (tiles < MIDDLE_TILES) return words.middle;
  return words.far;
}

export function memoryHint(request: HintRequest): Hint {
  const tile = GAME_CONFIG.tileSize;
  const tilesTo = (point: Point): number =>
    Math.hypot(point.x - request.her.x, point.y - request.her.y) / tile;
  const nearest = (list: readonly HintMemory[]): HintMemory | undefined =>
    [...list].sort((a, b) => tilesTo(a.at) - tilesTo(b.at))[0];
  const target =
    nearest(request.unfound.filter((memory) => memory.required)) ?? nearest(request.unfound);

  if (target) {
    const tiles = tilesTo(target.at);
    const lines: string[] = [];
    if (target.hint && target.hint.trim() !== '') lines.push(target.hint.trim());
    if (tiles < HINT_CLOSE_TILES) {
      lines.push(target.required ? UI_TEXT.hints.memoryClose : UI_TEXT.hints.extraClose);
    } else {
      const theirs = request.regionAt(target.at);
      const region = theirs && theirs !== request.regionAt(request.her) ? inSentence(theirs) : null;
      const say = target.required ? UI_TEXT.hints.memory : UI_TEXT.hints.extra;
      lines.push(say(distanceWords(tiles), compassDirection(request.her, target.at), region));
    }
    return { lines, circle: circleAround(target), memoryId: target.id };
  }

  const waiting = request.waiting;
  if (waiting) {
    const tiles = tilesTo(waiting.at);
    return {
      lines: [
        tiles < HINT_CLOSE_TILES
          ? UI_TEXT.hints.companionClose(waiting.name)
          : UI_TEXT.hints.companion(
              waiting.name,
              distanceWords(tiles),
              compassDirection(request.her, waiting.at),
            ),
      ],
      circle: { x: waiting.at.x, y: waiting.at.y, radius: 2 * tile },
      memoryId: null,
    };
  }

  if (request.total === 0) return { lines: [UI_TEXT.hints.none], circle: null, memoryId: null };
  return {
    lines: [UI_TEXT.hints.allFound, ...(request.wayForwardOpen ? [UI_TEXT.hints.wayOpen] : [])],
    circle: null,
    memoryId: null,
  };
}

/**
 * A circle that holds the memory but isn't centered on it, so it says "around here"
 * rather than "exactly here". The same memory always gets the same circle.
 */
export function circleAround(memory: HintMemory): HintCircle {
  const tile = GAME_CONFIG.tileSize;
  const angle = (hash(memory.id) % 360) * (Math.PI / 180);
  const wobble = WOBBLE_TILES * tile;
  return {
    x: Math.round(memory.at.x + Math.cos(angle) * wobble),
    y: Math.round(memory.at.y + Math.sin(angle) * wobble),
    radius: CIRCLE_TILES * tile,
  };
}

/** A region's name in the middle of a sentence ("The Oval" → "the Oval"). */
export function inSentence(name: string): string {
  return name.startsWith('The ') ? `the ${name.slice(4)}` : name;
}

function hash(text: string): number {
  let value = 0;
  for (const char of text) value = (value * 31 + char.charCodeAt(0)) >>> 0;
  return value;
}
