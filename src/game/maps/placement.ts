import { GAME_CONFIG } from '../config/gameConfig';
import type { SavedPosition } from '../save/saveData';
import type { Facing } from '../utils/facing';
import { rectsOverlap, type Point, type Rect } from '../utils/geometry';
import { isSolidTile, propBody } from './collision';
import { isSolidProp } from './props';
import type { ExitTarget, MapDefinition, MapExit } from './mapTypes';

/** How the player comes into a place. */
export interface Arrival {
  /** Through this exit of the new place ("previous" when coming from the chapter before). */
  readonly via?: ExitTarget;
  /** An exact spot, when continuing a saved game. */
  readonly position?: SavedPosition;
}

/** Where a character standing on tile (x, y) puts their feet, in world pixels. */
export function feetOnTile(x: number, y: number): Point {
  const tile = GAME_CONFIG.tileSize;
  return { x: (x + 0.5) * tile, y: (y + 1) * tile - 3 };
}

/** The feet's collision box of someone standing at a position (world pixels). */
export function feetBox(position: Point): Rect {
  const { width, height } = GAME_CONFIG.feetBody;
  return { x: position.x - width / 2, y: position.y - height, width, height };
}

/**
 * A saved spot is used only if it is still a sensible place to stand: inside the map,
 * the feet clear of walls and of every prop's collision box (as the physics would allow:
 * close beside a flower bed is fine), not on a character's tile, and not in an exit (maps
 * can change between visits).
 */
export function isUsablePosition(map: MapDefinition, position: SavedPosition): boolean {
  const tile = GAME_CONFIG.tileSize;
  const x = Math.floor(position.x / tile);
  const y = Math.floor(position.y / tile);
  if (x < 0 || y < 0 || x >= map.width || y >= map.height) return false;
  const feet = feetBox(position);
  const left = Math.floor(feet.x / tile);
  const right = Math.floor((feet.x + feet.width - 0.01) / tile);
  const top = Math.floor(feet.y / tile);
  for (let ty = top; ty <= y; ty++) {
    for (let tx = left; tx <= right; tx++) {
      if (isSolidTile(map, tx, ty)) return false;
    }
  }
  const onProp = map.props.some(
    (prop) => isSolidProp(prop.kind) && rectsOverlap(feet, propBody(prop)),
  );
  if (onProp) return false;
  if (map.characters.some((character) => character.x === x && character.y === y)) return false;
  const inExit = map.exits.some(
    (exit) => x >= exit.x && x < exit.x + exit.width && y >= exit.y && y < exit.y + exit.height,
  );
  return !inExit;
}

/** Where the player starts: the saved spot, the arrival exit, or the map's start. */
export function startPosition(map: MapDefinition, arrival: Arrival): SavedPosition {
  if (arrival.position && isUsablePosition(map, arrival.position)) return arrival.position;
  const exit = arrival.via
    ? map.exits.find((candidate) => candidate.to === arrival.via)
    : undefined;
  const placement = exit?.arrive ?? map.player;
  return { ...feetOnTile(placement.x, placement.y), facing: placement.facing };
}

/** The way out an exit points: toward the map edge it touches. */
export function exitDirection(map: MapDefinition, exit: MapExit): Facing {
  if (exit.x === 0) return 'left';
  if (exit.x + exit.width >= map.width) return 'right';
  if (exit.y === 0) return 'up';
  return 'down';
}

/** Ids of every interaction the map puts somewhere the player can reach. */
export function placedInteractions(map: MapDefinition): Set<string> {
  const ids = [
    ...map.props.map((prop) => prop.interaction),
    ...map.areas.map((area) => area.interaction),
    map.player.interaction,
    ...map.characters.map((character) => character.interaction),
    ...map.pets.map((pet) => pet.interaction),
  ];
  return new Set(ids.filter((id): id is string => id !== undefined));
}
