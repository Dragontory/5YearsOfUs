import { GAME_CONFIG } from '../config/gameConfig';
import type { Point } from '../utils/geometry';
import { propBody } from './collision';
import type { MapDefinition } from './mapTypes';
import { regionAt } from './regions';

/**
 * What the pause menu's map of the current place needs from its map file, worked out
 * without Phaser: where each interaction is, the names of its regions, and how big to
 * draw it. (The picture itself is painted from the world: scenes/location/areaPicture.)
 */

/** Where each interaction on the map is (world pixels, the middle of what holds it). */
export function interactionSpots(map: MapDefinition): ReadonlyMap<string, Point> {
  const tile = GAME_CONFIG.tileSize;
  const spots = new Map<string, Point>();
  const add = (id: string | undefined, point: Point): void => {
    if (id && !spots.has(id)) spots.set(id, point);
  };
  for (const prop of map.props) {
    if (!prop.interaction) continue;
    const body = propBody(prop);
    add(prop.interaction, { x: body.x + body.width / 2, y: body.y + body.height / 2 });
  }
  for (const area of map.areas) {
    add(area.interaction, {
      x: (area.x + area.width / 2) * tile,
      y: (area.y + area.height / 2) * tile,
    });
  }
  // People and pets: where they start (pets wander, so this is roughly where they are).
  for (const placement of [map.player, ...map.characters, ...map.pets]) {
    add(placement.interaction, { x: (placement.x + 0.5) * tile, y: (placement.y + 0.5) * tile });
  }
  return spots;
}

/** A region's name, placed at its middle (world pixels). */
export interface AreaLabel {
  readonly text: string;
  readonly x: number;
  readonly y: number;
}

/**
 * One label per region name, at the middle of its biggest part (a name used for
 * several rectangles, like a park split around a lake, is shown once).
 */
export function regionLabels(map: MapDefinition): readonly AreaLabel[] {
  const tile = GAME_CONFIG.tileSize;
  const biggest = new Map<string, { area: number; label: AreaLabel }>();
  for (const region of map.regions) {
    const area = region.width * region.height;
    const known = biggest.get(region.name);
    if (known && known.area >= area) continue;
    biggest.set(region.name, {
      area,
      label: {
        text: region.name,
        x: (region.x + region.width / 2) * tile,
        y: (region.y + region.height / 2) * tile,
      },
    });
  }
  return [...biggest.values()].map((entry) => entry.label);
}

/** The region at a world point, if any. */
export function regionNameAt(map: MapDefinition, point: Point): string | undefined {
  const tile = GAME_CONFIG.tileSize;
  return regionAt(map, Math.floor(point.x / tile), Math.floor(point.y / tile))?.name;
}

/** The scale that fits the whole place in the view. */
export function fitScale(
  world: { readonly width: number; readonly height: number },
  view: { readonly width: number; readonly height: number },
): number {
  return Math.min(view.width / world.width, view.height / world.height);
}

/**
 * The closer view's scale: at least 2½ times the whole view and half size (8 pixels a
 * tile), never bigger than life.
 */
export function closeScale(fit: number): number {
  return Math.min(1, Math.max(fit * 2.5, 0.5));
}

/**
 * Where the closer view starts so a point is in the middle, kept inside the picture
 * (offsets of the picture's top-left corner, in view pixels, 0 or negative).
 */
export function panToward(
  point: Point,
  scale: number,
  world: { readonly width: number; readonly height: number },
  view: { readonly width: number; readonly height: number },
): Point {
  return clampPan(
    { x: view.width / 2 - point.x * scale, y: view.height / 2 - point.y * scale },
    scale,
    world,
    view,
  );
}

/**
 * Keeps a pan inside the picture. A picture smaller than the view (in one direction) is
 * centered in it instead.
 */
export function clampPan(
  pan: Point,
  scale: number,
  world: { readonly width: number; readonly height: number },
  view: { readonly width: number; readonly height: number },
): Point {
  const clamp = (value: number, picture: number, room: number): number =>
    picture <= room
      ? Math.round((room - picture) / 2)
      : Math.round(Math.min(0, Math.max(room - picture, value)));
  return {
    x: clamp(pan.x, world.width * scale, view.width),
    y: clamp(pan.y, world.height * scale, view.height),
  };
}

/** A box on the picture (view pixels). */
export interface Box {
  readonly left: number;
  readonly right: number;
  readonly top: number;
  readonly bottom: number;
}

/**
 * Keeps labels from overlapping: each (centered on its point, `width` wide and `height`
 * tall) is kept only if it doesn't touch one kept before it, with a little space between.
 * A label that would cover one of the boxes to keep clear (her, him and the hearts on the
 * map) steps just below it, or else just above, if that spot is free and inside `within`;
 * otherwise it's left out. The labels kept come back where they go.
 */
export function spreadLabels<
  T extends { readonly x: number; readonly y: number; readonly width: number },
>(labels: readonly T[], height: number, clear: readonly Box[] = [], gap = 3, within?: Box): T[] {
  const touches = (box: Box, others: readonly Box[]): boolean =>
    others.some(
      (other) =>
        box.left < other.right &&
        box.right > other.left &&
        box.top < other.bottom &&
        box.bottom > other.top,
    );
  const kept: Box[] = [];
  const placed: T[] = [];
  for (const label of labels) {
    const boxAt = (y: number): Box => ({
      left: label.x - label.width / 2 - gap,
      right: label.x + label.width / 2 + gap,
      top: y - height / 2,
      bottom: y + height / 2,
    });
    const own = boxAt(label.y);
    // Over another name: left out, as before.
    if (touches(own, kept)) continue;
    const y = [label.y, label.y + height, label.y - height].find((candidate) => {
      const box = boxAt(candidate);
      if (candidate !== label.y && within && (box.top < within.top || box.bottom > within.bottom))
        return false;
      return !touches(box, kept) && !touches(box, clear);
    });
    if (y === undefined) continue;
    kept.push(boxAt(y));
    placed.push(y === label.y ? label : { ...label, y });
  }
  return placed;
}

/** Room a marker needs on each side of its point (view pixels), to be seen whole. */
export interface Inset {
  readonly left: number;
  readonly right: number;
  readonly top: number;
  readonly bottom: number;
}

/**
 * Where to draw a marker on a picture `size` big (view pixels): at its point, moved in
 * just enough to be seen whole. One bigger than the picture stays centered on it.
 */
export function keepInside(
  point: Point,
  inset: Inset,
  size: { readonly width: number; readonly height: number },
): Point {
  const fit = (value: number, low: number, high: number): number =>
    low > high ? (low + high) / 2 : Math.min(high, Math.max(low, value));
  return {
    x: Math.round(fit(point.x, inset.left, size.width - inset.right)),
    y: Math.round(fit(point.y, inset.top, size.height - inset.bottom)),
  };
}
