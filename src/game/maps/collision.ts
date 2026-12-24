import { GAME_CONFIG } from '../config/gameConfig';
import { rectAboveBase, type Rect } from '../utils/geometry';
import type { MapDefinition, MapProp } from './mapTypes';
import { PROP_SPECS, isSolidProp, propTiles, propWidth } from './props';
import { groundTileIndices, solidTileIndices } from './tilesets';
import { FIREWORKS_SPOT } from './spots';

/** A rectangle of whole tiles. */
export interface TileRect {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

/**
 * A prop's collision box in world pixels: centered at the bottom edge of its footprint,
 * often smaller than the tiles it stands on (characters walk close around it).
 */
export function propBody(prop: Pick<MapProp, 'kind' | 'x' | 'y'>): Rect {
  const tile = GAME_CONFIG.tileSize;
  const { body } = PROP_SPECS[prop.kind];
  const base = { x: (prop.x + propWidth(prop.kind) / 2) * tile, y: (prop.y + 1) * tile };
  return rectAboveBase(base, body.width, body.height);
}

export function isSolidTile(map: MapDefinition, x: number, y: number): boolean {
  const index = map.tiles[y]?.[x];
  return index !== undefined && solidTileIndices(map.tileset).has(index);
}

/**
 * True for a solid tile nothing can stand on (a wall, the woods, water); false for
 * floors and for the ground of an exhibit, where props stand though nobody walks.
 */
export function isWallTile(map: MapDefinition, x: number, y: number): boolean {
  const index = map.tiles[y]?.[x];
  return (
    isSolidTile(map, x, y) && index !== undefined && !groundTileIndices(map.tileset).has(index)
  );
}

/**
 * The map's solid tiles as few rectangles as is easy: runs along each row, merged with
 * identical runs in the rows below. Walls become a handful of bodies, not hundreds.
 */
export function solidTileRects(map: MapDefinition): TileRect[] {
  return tileRects(map, solidTileIndices(map.tileset));
}

/** The tiles of the given kinds (tile indices) as few rectangles, as for solidTileRects. */
export function tileRects(map: MapDefinition, kinds: ReadonlySet<number>): TileRect[] {
  const solid = kinds;
  if (solid.size === 0) return [];
  const done: TileRect[] = [];
  /** Rects still growing downward, keyed by "x,width". */
  let open = new Map<string, TileRect>();
  map.tiles.forEach((row, y) => {
    const next = new Map<string, TileRect>();
    let x = 0;
    while (x < row.length) {
      if (!solid.has(row[x] ?? -1)) {
        x++;
        continue;
      }
      const start = x;
      while (x < row.length && solid.has(row[x] ?? -1)) x++;
      const key = `${start},${x - start}`;
      const above = open.get(key);
      if (above) {
        next.set(key, { ...above, height: above.height + 1 });
        open.delete(key);
      } else {
        next.set(key, { x: start, y, width: x - start, height: 1 });
      }
    }
    done.push(...open.values());
    open = next;
  });
  done.push(...open.values());
  return done;
}

/** Tiles nobody can stand on: solid tiles, solid props' footprints and characters. */
export function blockedTiles(map: MapDefinition): boolean[][] {
  const blocked = map.tiles.map((row, y) => row.map((_, x) => isSolidTile(map, x, y)));
  const block = (x: number, y: number): void => {
    const row = blocked[y];
    if (row && x >= 0 && x < row.length) row[x] = true;
  };
  for (const prop of map.props) {
    if (!isSolidProp(prop.kind)) continue;
    for (const tile of propTiles(prop)) block(tile.x, tile.y);
  }
  for (const character of map.characters) block(character.x, character.y);
  return blocked;
}

/** Every tile that can be walked to from `from` (4-way steps around blocked tiles). */
export function reachableTiles(
  map: MapDefinition,
  from: { readonly x: number; readonly y: number },
  blocked = blockedTiles(map),
): boolean[][] {
  const reached = map.tiles.map((row) => row.map(() => false));
  const isOpen = (x: number, y: number): boolean => blocked[y]?.[x] === false;
  if (!isOpen(from.x, from.y)) return reached;
  const queue: Array<readonly [number, number]> = [[from.x, from.y]];
  reached[from.y]![from.x] = true;
  while (queue.length > 0) {
    const [x, y] = queue.shift()!;
    for (const [nx, ny] of [
      [x + 1, y],
      [x - 1, y],
      [x, y + 1],
      [x, y - 1],
    ] as const) {
      const row = reached[ny];
      if (isOpen(nx, ny) && row?.[nx] === false) {
        row[nx] = true;
        queue.push([nx, ny]);
      }
    }
  }
  return reached;
}

export interface ReachabilityProblem {
  /** Where in the map file, e.g. "props[3]". */
  readonly path: string;
  readonly message: string;
}

/**
 * Checks that the player can get to everything the map offers from where they start:
 * each interaction, exit, arrival point and named spot.
 */
export function findUnreachable(map: MapDefinition): ReachabilityProblem[] {
  const blocked = blockedTiles(map);
  const problems: ReachabilityProblem[] = [];
  if (blocked[map.player.y]?.[map.player.x] !== false) {
    return [{ path: 'player', message: 'The player starts on a wall or an object.' }];
  }
  const reached = reachableTiles(map, map.player, blocked);
  const at = (x: number, y: number): boolean => reached[y]?.[x] === true;
  const nextTo = (x: number, y: number): boolean =>
    at(x + 1, y) || at(x - 1, y) || at(x, y + 1) || at(x, y - 1);

  map.props.forEach((prop, index) => {
    if (prop.interaction === undefined) return;
    const tiles = Array.from({ length: propWidth(prop.kind) }, (_, dx) => prop.x + dx);
    const reachable = isSolidProp(prop.kind)
      ? tiles.some((x) => nextTo(x, prop.y))
      : tiles.some((x) =>
          // A wall hanging is on the wall's face: read from the floor in front of it.
          isSolidTile(map, x, prop.y) ? at(x, prop.y + 1) : at(x, prop.y) || nextTo(x, prop.y),
        );
    if (!reachable) {
      problems.push({
        path: `props[${index}]`,
        message: `Nobody can walk up to the ${prop.kind} with "${prop.interaction}" from the start.`,
      });
    }
  });
  map.areas.forEach((area, index) => {
    let reachable = false;
    for (let y = area.y; y < area.y + area.height; y++) {
      for (let x = area.x; x < area.x + area.width; x++) reachable ||= at(x, y) || nextTo(x, y);
    }
    if (!reachable) {
      problems.push({
        path: `areas[${index}]`,
        message: `The area "${area.interaction}" can't be reached from the start.`,
      });
    }
  });
  map.characters.forEach((character, index) => {
    if (character.interaction !== undefined && !nextTo(character.x, character.y)) {
      problems.push({
        path: `characters[${index}]`,
        message: `Nobody can walk up to ${character.character} from the start.`,
      });
    }
  });
  map.exits.forEach((exit, index) => {
    let reachable = false;
    for (let y = exit.y; y < exit.y + exit.height; y++) {
      for (let x = exit.x; x < exit.x + exit.width; x++) reachable ||= at(x, y);
    }
    if (!reachable) {
      problems.push({
        path: `exits[${index}]`,
        message: `The exit to "${exit.to}" can't be reached from the start.`,
      });
    } else if (!at(exit.arrive.x, exit.arrive.y)) {
      problems.push({
        path: `exits[${index}].arrive`,
        message: "Arriving here would put the player somewhere they can't walk from.",
      });
    }
  });
  map.stars.forEach((star, index) => {
    if (!at(star.x, star.y)) {
      problems.push({
        path: `stars[${index}]`,
        message: `The star "${star.id}" can't be reached from the start, so it could never be found.`,
      });
    }
  });
  map.pets.forEach((pet, index) => {
    if (!at(pet.x, pet.y) && !nextTo(pet.x, pet.y)) {
      problems.push({
        path: `pets[${index}]`,
        message: `Nobody can walk up to the ${pet.kind} from the start.`,
      });
    }
  });
  for (const [name, spot] of Object.entries(map.spots)) {
    // The fireworks' spot is a point in the sky (over a castle, say), not somewhere to
    // stand; so are the stars of the secret place's constellation.
    if (name === FIREWORKS_SPOT || name.startsWith('constellation-')) continue;
    if (!at(spot.x, spot.y)) {
      problems.push({
        path: `spots.${name}`,
        message: `The spot "${name}" is on a wall or an object, or can't be reached.`,
      });
    }
  }
  return problems;
}
