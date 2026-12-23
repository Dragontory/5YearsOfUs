import type { IssueList } from '../content/issues';
import {
  at,
  isObject,
  readBoolean,
  readChoice,
  readInteger,
  readList,
  readObject,
  readText,
  show,
  type JsonObject,
  type ReadContext,
} from '../content/read';
import { FACINGS, type Facing } from '../utils/facing';
import { DECAL_KINDS } from './decals';
import {
  EXIT_TARGETS,
  type MapArea,
  type MapCharacter,
  type MapDecal,
  type MapDefinition,
  type MapExit,
  type MapHorizon,
  type MapPet,
  type MapPlacement,
  type MapProp,
  type MapStar,
  PET_KINDS,
} from './mapTypes';
import {
  MAP_LIGHTS,
  WALKWAY_PAVINGS,
  MAX_BIRDS,
  MAX_DUCKS,
  MAX_FIREFLIES,
  MAX_MOTES,
  MAX_SKATERS,
  MAX_SQUIRRELS,
  MAX_STUDENTS,
  MAX_VISITORS,
  type MapAnimalGroup,
  type MapWalkway,
  type MapPoint,
  type MapRegion,
} from './mapTypes';
import { ANIMAL_KINDS, ANIMAL_SPECS, MAX_GROUP } from './animals';
import { MAX_WALKWAY_WIDTH } from './walkways';
import { lowestSunsetRow, sunsetFits } from './horizon';
import { SIT_HER_SPOT } from './spots';
import { FONT_CHARACTERS, textWidth } from '../art/pixelFont';
import { PROP_KINDS, PROP_SPECS, propDepth, propWidth, type PropKind } from './props';
import {
  TILESET_IDS,
  iceTileIndices,
  solidTileIndices,
  terrainTileIndices,
  tileIndex,
  TILESETS,
  type TilesetId,
} from './tilesets';

/**
 * Reads a map file. Returns undefined only if the map can't be drawn at all (no usable
 * ground); smaller mistakes are reported and the affected entry is left out.
 */
export function parseMap(
  json: unknown,
  issues: IssueList,
  expectedId: string,
  characterIds: readonly string[],
): MapDefinition | undefined {
  const root = { issues, path: '' };
  // undefined: the file could not be read, which has already been reported.
  if (json === undefined) return undefined;
  const object = readObject(json, root, [
    'id',
    'tileset',
    'legend',
    'ground',
    'decals',
    'props',
    'areas',
    'player',
    'characters',
    'exits',
    'spots',
    'skaters',
    'routes',
    'light',
    'completedLight',
    'horizon',
    'leaves',
    'birds',
    'gulls',
    'ducks',
    'fireflies',
    'starrySky',
    'motes',
    'reveal',
    'regions',
    'stars',
    'pets',
    'secretPath',
    'animals',
    'walkways',
    'students',
    'visitors',
    'balloons',
    'squirrels',
  ]);
  if (!object) return undefined;

  const id = readText(object, 'id', root);
  if (id !== undefined && id !== expectedId) {
    issues.error('id', `This file is the map "${expectedId}", but its id says "${id}".`);
  }
  const tileset = readChoice(object, 'tileset', TILESET_IDS, root, { required: true });
  if (!tileset) return undefined;

  const legend = parseLegend(object.legend, at(root, 'legend'), tileset);
  const tiles = parseGround(object, root, legend);
  if (!tiles) return undefined;
  const height = tiles.length;
  const width = tiles[0]?.length ?? 0;
  const inBounds = (x: number, y: number): boolean => x >= 0 && y >= 0 && x < width && y < height;

  const decals = (
    readList(object, 'decals', root, { required: false, allowEmpty: true }) ?? []
  ).flatMap((item) => {
    const decal = parseDecal(item.value, item.context, inBounds);
    return decal ? [decal] : [];
  });
  const props = (
    readList(object, 'props', root, { required: false, allowEmpty: true }) ?? []
  ).flatMap((item) => {
    const prop = parseProp(item.value, item.context, inBounds);
    return prop ? [prop] : [];
  });
  const areas = (
    readList(object, 'areas', root, { required: false, allowEmpty: true }) ?? []
  ).flatMap((item) => {
    const area = parseArea(item.value, item.context, width, height);
    return area ? [area] : [];
  });
  const player = parsePlacement(object.player, at(root, 'player'), inBounds, ['interaction']) ?? {
    x: Math.floor(width / 2),
    y: Math.floor(height / 2),
    facing: 'down' as const,
  };
  const characters = (
    readList(object, 'characters', root, { required: false, allowEmpty: true }) ?? []
  ).flatMap((item) => {
    const character = parseCharacter(item.value, item.context, inBounds, characterIds);
    return character ? [character] : [];
  });

  const exits: MapExit[] = [];
  for (const item of readList(object, 'exits', root, { required: false, allowEmpty: true }) ?? []) {
    const exit = parseExit(item.value, item.context, width, height, inBounds);
    if (!exit) continue;
    if (exits.some((other) => other.to === exit.to)) {
      issues.error(
        item.context.path,
        `There is already an exit to "${exit.to}"; this one is skipped.`,
      );
      continue;
    }
    exits.push(exit);
  }

  const spots = parseSpots(object.spots, at(root, 'spots'), inBounds);
  const skaters =
    readInteger(object, 'skaters', root, { required: false, min: 0, max: MAX_SKATERS }) ?? 0;
  if (skaters > 0 && iceTileIndices(tileset).size === 0) {
    issues.warning('skaters', `Skaters need ice, and the "${tileset}" tileset has none.`);
  }
  const routes = parseRoutes(object.routes, at(root, 'routes'), inBounds);
  const light = readChoice(object, 'light', MAP_LIGHTS, root);
  const completedLight = readChoice(object, 'completedLight', MAP_LIGHTS, root);
  const horizon =
    object.horizon === undefined
      ? undefined
      : parseHorizon(object.horizon, at(root, 'horizon'), tiles, tileset);
  // Sitting together watching the sun go down, the sun should show above them.
  const seat = spots[SIT_HER_SPOT];
  if (horizon && seat && !sunsetFits(horizon, seat.y)) {
    issues.warning(
      `spots.${SIT_HER_SPOT}`,
      `Sitting at row ${seat.y}, they are too far below the horizon to see the sun above the words. Put "${SIT_HER_SPOT}" on row ${lowestSunsetRow(horizon)} or higher.`,
    );
  }
  const leaves = readBoolean(object, 'leaves', root) ?? false;
  const birds =
    readInteger(object, 'birds', root, { required: false, min: 0, max: MAX_BIRDS }) ?? 0;
  const gulls =
    readInteger(object, 'gulls', root, { required: false, min: 0, max: MAX_BIRDS }) ?? 0;
  if (gulls > 0 && !(TILESETS[tileset].tiles as readonly string[]).includes('sand')) {
    issues.warning('gulls', `Gulls stand on sand, and the "${tileset}" tileset has none.`);
  }
  const ducks =
    readInteger(object, 'ducks', root, { required: false, min: 0, max: MAX_DUCKS }) ?? 0;
  if (ducks > 0 && !terrainTileIndices(tileset).has('water')) {
    issues.warning('ducks', `Ducks need water, and the "${tileset}" tileset has none.`);
  }
  const fireflies =
    readInteger(object, 'fireflies', root, { required: false, min: 0, max: MAX_FIREFLIES }) ?? 0;
  const starrySky = readInteger(object, 'starrySky', root, {
    required: false,
    min: 1,
    max: Math.max(1, height - 2),
  });
  if (starrySky !== undefined && !skyIsSolid(tiles, tileset, starrySky, object.secretPath)) {
    issues.warning(
      'starrySky',
      `The sky covers rows 0 to ${starrySky - 1}; every tile there should be solid (such as "sky"), or she could walk in the sky.`,
    );
  }
  const motes =
    readInteger(object, 'motes', root, { required: false, min: 0, max: MAX_MOTES }) ?? 0;
  const reveal = readBoolean(object, 'reveal', root);
  const regions =
    readList(object, 'regions', root, { required: false })?.flatMap(({ value, context }) => {
      const region = parseRegion(value, context, width, height);
      return region ? [region] : [];
    }) ?? [];
  const walkable = (x: number, y: number): boolean =>
    inBounds(x, y) && !solidTileIndices(tileset).has(tiles[y]?.[x] ?? -1);
  const starIds = new Set<string>();
  const stars =
    readList(object, 'stars', root, { required: false })?.flatMap(({ value, context }) => {
      const star = parseStar(value, context, walkable);
      if (!star) return [];
      if (starIds.has(star.id)) {
        context.issues.error(context.path, `The star "${star.id}" is on this map twice.`);
        return [];
      }
      starIds.add(star.id);
      return [star];
    }) ?? [];
  const pets =
    readList(object, 'pets', root, { required: false })?.flatMap(({ value, context }) => {
      const pet = parsePet(value, context, walkable);
      return pet ? [pet] : [];
    }) ?? [];
  const secretPath = parseSecretPath(object.secretPath, at(root, 'secretPath'), walkable);
  if (secretPath && !exits.some((exit) => exit.to === 'secret')) {
    issues.warning(
      'secretPath',
      'The secret path leads nowhere: add an exit with "to": "secret" at the top of its stair.',
    );
  }
  const animals =
    readList(object, 'animals', root, { required: false })?.flatMap(({ value, context }) => {
      const group = parseAnimalGroup(value, context, width, height);
      return group ? [group] : [];
    }) ?? [];
  const walkways =
    readList(object, 'walkways', root, { required: false })?.flatMap(({ value, context }) => {
      const walkway = parseWalkway(value, context, width, height);
      return walkway ? [walkway] : [];
    }) ?? [];
  const students =
    readInteger(object, 'students', root, { required: false, min: 0, max: MAX_STUDENTS }) ?? 0;
  if (students > 0 && walkways.length === 0) {
    issues.warning('students', 'Students walk along walkways, and this map has none.');
  }
  const visitors =
    readInteger(object, 'visitors', root, { required: false, min: 0, max: MAX_VISITORS }) ?? 0;
  if (visitors > 0 && walkways.length === 0) {
    issues.warning('visitors', 'Visitors walk along walkways, and this map has none.');
  }
  const balloons = readBoolean(object, 'balloons', root);
  const squirrels =
    readInteger(object, 'squirrels', root, { required: false, min: 0, max: MAX_SQUIRRELS }) ?? 0;

  return {
    id: expectedId,
    tileset,
    width,
    height,
    tiles,
    decals,
    props,
    areas,
    player,
    characters,
    exits,
    spots,
    skaters,
    routes,
    ...(light ? { light } : {}),
    ...(completedLight ? { completedLight } : {}),
    ...(horizon ? { horizon } : {}),
    leaves,
    birds,
    gulls,
    ducks,
    fireflies,
    ...(starrySky !== undefined ? { starrySky } : {}),
    motes,
    ...(reveal === true ? { reveal } : {}),
    regions,
    stars,
    pets,
    ...(secretPath ? { secretPath } : {}),
    animals,
    walkways,
    students,
    visitors,
    ...(balloons === false ? { balloons } : {}),
    squirrels,
  };
}

/**
 * True when every tile of the top `rows` rows is solid (nobody walks in the sky), apart
 * from the secret path's stair (two tiles wide, from the top down to its gate).
 */
function skyIsSolid(
  tiles: readonly (readonly number[])[],
  tileset: TilesetId,
  rows: number,
  secretPath: unknown,
): boolean {
  const solid = solidTileIndices(tileset);
  const path = secretPath as { x?: unknown } | undefined;
  const stairX = typeof path?.x === 'number' ? path.x : -10;
  return tiles
    .slice(0, rows)
    .every((row) => row.every((index, x) => solid.has(index) || x === stairX || x === stairX + 1));
}

/** A hidden star: `{ "id": "star-1", "x": 10, "y": 4 }`, on a tile she can walk on. */
function parseStar(
  value: unknown,
  context: ReadContext,
  walkable: (x: number, y: number) => boolean,
): MapStar | undefined {
  const object = readObject(value, context, ['id', 'x', 'y']);
  if (!object) return undefined;
  const id = readText(object, 'id', context);
  const x = readInteger(object, 'x', context);
  const y = readInteger(object, 'y', context);
  if (id === undefined || x === undefined || y === undefined) return undefined;
  if (!walkable(x, y)) {
    context.issues.error(
      context.path,
      `The star "${id}" is at (${x}, ${y}), which isn't a tile she can walk on, so it could never be found.`,
    );
    return undefined;
  }
  return { id, x, y };
}

/** A little animal: `{ "kind": "kitten", "x": 10, "y": 4, "interaction": "kitten" }`. */
function parsePet(
  value: unknown,
  context: ReadContext,
  walkable: (x: number, y: number) => boolean,
): MapPet | undefined {
  const object = readObject(value, context, ['kind', 'x', 'y', 'interaction']);
  if (!object) return undefined;
  const kind = readChoice(object, 'kind', PET_KINDS, context, { required: true });
  const x = readInteger(object, 'x', context);
  const y = readInteger(object, 'y', context);
  const interaction = readText(object, 'interaction', context, { required: false });
  if (!kind || x === undefined || y === undefined) return undefined;
  if (!walkable(x, y)) {
    context.issues.error(
      context.path,
      `The ${kind} at (${x}, ${y}) isn't on a tile she can walk on.`,
    );
    return undefined;
  }
  return { kind, x, y, ...(interaction !== undefined ? { interaction } : {}) };
}

/** The secret path: its gate's left tile; the gate and its stair up must be walkable. */
function parseSecretPath(
  value: unknown,
  context: ReadContext,
  walkable: (x: number, y: number) => boolean,
): MapPoint | undefined {
  if (value === undefined) return undefined;
  const object = readObject(value, context, ['x', 'y']);
  if (!object) return undefined;
  const x = readInteger(object, 'x', context, { min: 0 });
  const y = readInteger(object, 'y', context, { min: 1 });
  if (x === undefined || y === undefined) return undefined;
  for (let row = 0; row <= y; row++) {
    if (!walkable(x, row) || !walkable(x + 1, row)) {
      context.issues.error(
        context.path,
        `The secret path's gate (row ${y}) and its stair up to the top of the map must be tiles she can walk on (such as "star-stair"); row ${row} isn't.`,
      );
      return undefined;
    }
  }
  return { x, y };
}

/**
 * The sky over the top rows: they should all be solid (the sea), and the pier must stop
 * short of it.
 */
function parseHorizon(
  value: unknown,
  context: ReadContext,
  tiles: readonly (readonly number[])[],
  tileset: TilesetId,
): MapHorizon | undefined {
  const object = readObject(value, context, ['rows', 'sun', 'island', 'afterSunset']);
  if (!object) return undefined;
  const height = tiles.length;
  const width = tiles[0]?.length ?? 0;
  const rows = readInteger(object, 'rows', context, { min: 1, max: Math.max(1, height - 2) });
  const sun = readInteger(object, 'sun', context, { min: 0, max: width - 1 });
  const island = readInteger(object, 'island', context, {
    required: false,
    min: 0,
    max: width - 1,
  });
  const afterSunset = readChoice(object, 'afterSunset', MAP_LIGHTS, context);
  if (rows === undefined || sun === undefined) return undefined;
  const solid = solidTileIndices(tileset);
  for (let y = 0; y < rows; y++) {
    const x = tiles[y]?.findIndex((index) => !solid.has(index)) ?? -1;
    if (x >= 0) {
      context.issues.warning(
        context.path,
        `The sky covers rows 0 to ${rows - 1}, but the tile at x ${x}, y ${y} can be walked on: she could walk into the sky. Make those rows sea, or the sky smaller.`,
      );
      break;
    }
  }
  return {
    rows,
    sun,
    ...(island !== undefined ? { island } : {}),
    ...(afterSunset ? { afterSunset } : {}),
  };
}

function parseWalkway(
  value: unknown,
  context: ReadContext,
  mapWidth: number,
  mapHeight: number,
): MapWalkway | undefined {
  const object = readObject(value, context, ['points', 'width', 'paving']);
  if (!object) return undefined;
  const width =
    readInteger(object, 'width', context, { required: false, min: 1, max: MAX_WALKWAY_WIDTH }) ?? 2;
  const paving = readChoice(object, 'paving', WALKWAY_PAVINGS, context) ?? 'brick';
  const points = (readList(object, 'points', context) ?? []).flatMap(
    ({ value: point, context: here }): MapPoint[] => {
      const position = readObject(point, here, ['x', 'y'], '{ "x": …, "y": … }');
      if (!position) return [];
      const x = readHalf(position, 'x', here);
      const y = readHalf(position, 'y', here);
      if (x === undefined || y === undefined) return [];
      // A walkway may run right up to the map's edge (x = its width).
      if (x < 0 || y < 0 || x > mapWidth || y > mapHeight) {
        here.issues.error(here.path, `Position (${x}, ${y}) is outside the map.`);
        return [];
      }
      return [{ x, y }];
    },
  );
  if (points.length < 2) {
    context.issues.error(context.path, 'A walkway needs at least two points to run between.');
    return undefined;
  }
  return { points, width, paving };
}

function parseAnimalGroup(
  value: unknown,
  context: ReadContext,
  width: number,
  height: number,
): MapAnimalGroup | undefined {
  const object = readObject(value, context, ['kind', 'count', 'x', 'y', 'width', 'height']);
  if (!object) return undefined;
  const kind = readChoice(object, 'kind', ANIMAL_KINDS, context, { required: true });
  const count = readInteger(object, 'count', context, { required: false, min: 1, max: MAX_GROUP });
  const x = readInteger(object, 'x', context, { min: 0, max: width - 1 });
  const y = readInteger(object, 'y', context, { min: 0, max: height - 1 });
  const groupWidth = readInteger(object, 'width', context, { min: 1 });
  const groupHeight = readInteger(object, 'height', context, { min: 1 });
  if (
    !kind ||
    x === undefined ||
    y === undefined ||
    groupWidth === undefined ||
    groupHeight === undefined
  ) {
    return undefined;
  }
  if (x + groupWidth > width || y + groupHeight > height) {
    context.issues.error(
      context.path,
      `The ${ANIMAL_SPECS[kind].plural.toLowerCase()}' exhibit reaches outside the map.`,
    );
    return undefined;
  }
  return { kind, count: count ?? 1, x, y, width: groupWidth, height: groupHeight };
}

function parseRegion(
  value: unknown,
  context: ReadContext,
  width: number,
  height: number,
): MapRegion | undefined {
  const object = readObject(value, context, ['name', 'x', 'y', 'width', 'height', 'light']);
  if (!object) return undefined;
  const name = readText(object, 'name', context);
  const light = readChoice(object, 'light', MAP_LIGHTS, context);
  const x = readInteger(object, 'x', context, { min: 0, max: width - 1 });
  const y = readInteger(object, 'y', context, { min: 0, max: height - 1 });
  const regionWidth = readInteger(object, 'width', context, { min: 1 });
  const regionHeight = readInteger(object, 'height', context, { min: 1 });
  if (
    name === undefined ||
    name.trim() === '' ||
    x === undefined ||
    y === undefined ||
    regionWidth === undefined ||
    regionHeight === undefined
  ) {
    return undefined;
  }
  if (x + regionWidth > width || y + regionHeight > height) {
    context.issues.error(context.path, `The region "${name}" reaches outside the map.`);
    return undefined;
  }
  return {
    name: name.trim(),
    x,
    y,
    width: regionWidth,
    height: regionHeight,
    ...(light ? { light } : {}),
  };
}

/**
 * Routes: { "name": [{ "x": 3, "y": 4 }, …] }, each through at least two tiles. Halves
 * (3.5) put a point on the line between two tiles: the middle of a path 2 tiles wide.
 */
function parseRoutes(
  value: unknown,
  context: ReadContext,
  inBounds: (x: number, y: number) => boolean,
): Record<string, MapPoint[]> {
  const routes: Record<string, MapPoint[]> = {};
  if (value === undefined) return routes;
  if (!isObject(value)) {
    context.issues.error(
      context.path,
      'Expected named routes like { "pond-walk": [{ "x": 8, "y": 19 }, { "x": 14, "y": 19 }] }.',
    );
    return routes;
  }
  for (const [name, points] of Object.entries(value)) {
    const here = at(context, name);
    if (!Array.isArray(points)) {
      here.issues.error(here.path, 'Expected a list of tiles like [{ "x": 8, "y": 19 }, …].');
      continue;
    }
    const tiles = points.flatMap((point: unknown, index): MapPoint[] => {
      const context = at(here, index);
      const object = readObject(point, context, ['x', 'y'], '{ "x": …, "y": … }');
      if (!object) return [];
      const x = readHalf(object, 'x', context);
      const y = readHalf(object, 'y', context);
      if (x === undefined || y === undefined) return [];
      if (!inBounds(Math.floor(x), Math.floor(y))) {
        context.issues.error(context.path, `Position (${x}, ${y}) is outside the map.`);
        return [];
      }
      return [{ x, y }];
    });
    if (tiles.length < 2) {
      here.issues.error(here.path, 'A route needs at least two tiles to walk between.');
      continue;
    }
    routes[name] = tiles;
  }
  return routes;
}

function parseSpots(
  value: unknown,
  context: ReadContext,
  inBounds: (x: number, y: number) => boolean,
): Record<string, MapPlacement> {
  const spots: Record<string, MapPlacement> = {};
  if (value === undefined) return spots;
  if (!isObject(value)) {
    context.issues.error(
      context.path,
      'Expected named spots like { "rally-her": { "x": 8, "y": 19 } }.',
    );
    return spots;
  }
  for (const [name, spot] of Object.entries(value)) {
    const placement = parsePlacement(spot, at(context, name), inBounds, []);
    if (placement) spots[name] = placement;
  }
  return spots;
}

function parseDecal(
  value: unknown,
  context: ReadContext,
  inBounds: (x: number, y: number) => boolean,
): MapDecal | undefined {
  const object = readObject(value, context, ['kind', 'x', 'y']);
  if (!object) return undefined;
  const kind = readChoice(object, 'kind', DECAL_KINDS, context, { required: true });
  const position = readPosition(object, context, inBounds);
  return kind && position ? { kind, ...position } : undefined;
}

function parseExit(
  value: unknown,
  context: ReadContext,
  width: number,
  height: number,
  inBounds: (x: number, y: number) => boolean,
): MapExit | undefined {
  const object = readObject(value, context, ['to', 'x', 'y', 'width', 'height', 'arrive']);
  if (!object) return undefined;
  const to = readChoice(object, 'to', EXIT_TARGETS, context, { required: true });
  const { x, y, width: w, height: h } = object;
  const area = parseArea(
    { interaction: 'exit', x, y, width: w, height: h },
    context,
    width,
    height,
  );
  const arrive = parsePlacement(object.arrive, at(context, 'arrive'), inBounds, []);
  if (!to || !area || !arrive) return undefined;
  const inside =
    arrive.x >= area.x &&
    arrive.x < area.x + area.width &&
    arrive.y >= area.y &&
    arrive.y < area.y + area.height;
  if (inside) {
    context.issues.error(
      at(context, 'arrive').path,
      'The arrival point must be outside the exit, or arriving would leave again at once.',
    );
    return undefined;
  }
  return { to, x: area.x, y: area.y, width: area.width, height: area.height, arrive };
}

function parseLegend(
  value: unknown,
  context: ReadContext,
  tileset: TilesetId,
): Map<string, number> {
  const legend = new Map<string, number>();
  if (!isObject(value)) {
    context.issues.error(context.path, 'Expected a legend like { ".": "grass", "#": "path" }.');
    return legend;
  }
  for (const [symbol, name] of Object.entries(value)) {
    const here = at(context, symbol);
    if ([...symbol].length !== 1) {
      here.issues.error(here.path, `Legend keys must be a single character, not "${symbol}".`);
      continue;
    }
    const index = typeof name === 'string' ? tileIndex(tileset, name) : -1;
    if (index === -1) {
      here.issues.error(
        here.path,
        `"${show(name)}" is not a tile in the "${tileset}" tileset (${TILESETS[tileset].tiles.join(', ')}).`,
      );
      continue;
    }
    legend.set(symbol, index);
  }
  return legend;
}

function parseGround(
  object: JsonObject,
  root: ReadContext,
  legend: Map<string, number>,
): number[][] | undefined {
  const rows = readList(object, 'ground', root);
  if (!rows || rows.length === 0) return undefined;
  const width = typeof rows[0]?.value === 'string' ? [...rows[0].value].length : 0;
  if (width === 0) {
    root.issues.error('ground', 'The first ground row must be a non-empty string.');
    return undefined;
  }
  const unknown = new Set<string>();
  const tiles = rows.map(({ value, context }) => {
    const symbols = typeof value === 'string' ? [...value] : [];
    if (typeof value !== 'string' || symbols.length !== width) {
      context.issues.error(context.path, `Every ground row must be ${width} characters long.`);
    }
    return Array.from({ length: width }, (_, x) => {
      const symbol = symbols[x] ?? '';
      const index = legend.get(symbol);
      if (index === undefined) {
        if (symbol !== '') unknown.add(symbol);
        return 0;
      }
      return index;
    });
  });
  if (unknown.size > 0) {
    root.issues.error(
      'ground',
      `Symbols not in the legend (drawn as the first tile): ${[...unknown].map((s) => `"${s}"`).join(', ')}.`,
    );
  }
  return tiles;
}

function readPosition(
  object: JsonObject,
  context: ReadContext,
  inBounds: (x: number, y: number) => boolean,
): { x: number; y: number } | undefined {
  const x = readInteger(object, 'x', context);
  const y = readInteger(object, 'y', context);
  if (x === undefined || y === undefined) return undefined;
  if (!inBounds(x, y)) {
    context.issues.error(context.path, `Position (${x}, ${y}) is outside the map.`);
    return undefined;
  }
  return { x, y };
}

function readFacings(object: JsonObject, context: ReadContext): Facing[] | undefined {
  const items = readList(object, 'from', context, { required: false });
  if (!items) return undefined;
  const facings = items.flatMap(({ value, context: here }) => {
    if (typeof value === 'string' && (FACINGS as readonly string[]).includes(value)) {
      return [value as Facing];
    }
    here.issues.error(here.path, `"${show(value)}" is not one of: ${FACINGS.join(', ')}.`);
    return [];
  });
  return facings.length > 0 ? facings : undefined;
}

function parseProp(
  value: unknown,
  context: ReadContext,
  inBounds: (x: number, y: number) => boolean,
): MapProp | undefined {
  const object = readObject(value, context, [
    'kind',
    'x',
    'y',
    'interaction',
    'from',
    'text',
    'flip',
  ]);
  if (!object) return undefined;
  const kind = readChoice(object, 'kind', PROP_KINDS, context, { required: true });
  const position = readPosition(object, context, inBounds);
  if (!kind || !position) return undefined;
  const width = propWidth(kind);
  if (!inBounds(position.x + width - 1, position.y)) {
    context.issues.error(
      context.path,
      `A ${kind} is ${width} tiles wide, so at x = ${position.x} it reaches outside the map.`,
    );
    return undefined;
  }
  const depth = propDepth(kind);
  if (!inBounds(position.x, position.y - depth + 1)) {
    context.issues.error(
      context.path,
      `A ${kind} is ${depth} tiles deep (counting up from y), so at y = ${position.y} it reaches outside the map.`,
    );
    return undefined;
  }
  const interaction = readText(object, 'interaction', context, { required: false });
  const from = readFacings(object, context);
  const text = readLettering(object, kind, context);
  let flip = readBoolean(object, 'flip', context);
  if (flip && PROP_SPECS[kind].lettering) {
    const here = at(context, 'flip');
    here.issues.warning(
      here.path,
      `A ${kind} has lettering, which can't be mirrored, so "flip" is ignored.`,
    );
    flip = undefined;
  }
  return {
    kind,
    ...position,
    ...(interaction !== undefined ? { interaction } : {}),
    ...(from ? { from } : {}),
    ...(text ? { text } : {}),
    ...(flip ? { flip } : {}),
  };
}

/** A lettered prop's "text": one line in quotes, or a list of lines. */
function readLettering(
  object: JsonObject,
  kind: PropKind,
  context: ReadContext,
): string[] | undefined {
  const value = object['text'];
  if (value === undefined) return undefined;
  const here = at(context, 'text');
  const lettering = PROP_SPECS[kind].lettering;
  if (!lettering) {
    here.issues.warning(here.path, `A ${kind} has no lettering, so "text" is ignored.`);
    return undefined;
  }
  const raw = typeof value === 'string' ? [value] : value;
  if (!Array.isArray(raw) || raw.length === 0 || raw.some((line) => typeof line !== 'string')) {
    here.issues.error(
      here.path,
      'Expected text in quotes, or a list of lines like ["WELCOME TO", "SOLON"].',
    );
    return undefined;
  }
  const lines = (raw as string[]).map((line) => line.trim().toUpperCase());
  if (lines.length > lettering.lines) {
    here.issues.error(
      here.path,
      `A ${kind} has room for ${lettering.lines} line${lettering.lines === 1 ? '' : 's'}, not ${lines.length}.`,
    );
    return undefined;
  }
  for (const [index, line] of lines.entries()) {
    const width = textWidth(line);
    if (width > lettering.width) {
      here.issues.error(
        lines.length === 1 ? here.path : at(here, index).path,
        `"${line}" is too long for a ${kind} (${width} pixels wide; it has room for ${lettering.width}). Shorten it or split it over two lines.`,
      );
      return undefined;
    }
  }
  const unknown = [...new Set(lines.join('').replace(/ /g, ''))].filter(
    (character) => !FONT_CHARACTERS.includes(character),
  );
  if (unknown.length > 0) {
    here.issues.warning(
      here.path,
      `The sign lettering has no ${unknown.map((c) => `"${c}"`).join(', ')}; ${unknown.length === 1 ? 'it shows' : 'they show'} as a gap. Use letters, digits and simple punctuation.`,
    );
  }
  return lines;
}

function parseArea(
  value: unknown,
  context: ReadContext,
  width: number,
  height: number,
): MapArea | undefined {
  const object = readObject(value, context, ['interaction', 'x', 'y', 'width', 'height']);
  if (!object) return undefined;
  const interaction = readText(object, 'interaction', context);
  const x = readInteger(object, 'x', context, { min: 0, max: width - 1 });
  const y = readInteger(object, 'y', context, { min: 0, max: height - 1 });
  const areaWidth = readInteger(object, 'width', context, { min: 1 });
  const areaHeight = readInteger(object, 'height', context, { min: 1 });
  if (
    interaction === undefined ||
    x === undefined ||
    y === undefined ||
    areaWidth === undefined ||
    areaHeight === undefined
  ) {
    return undefined;
  }
  if (x + areaWidth > width || y + areaHeight > height) {
    context.issues.error(context.path, 'The area reaches outside the map.');
    return undefined;
  }
  return { interaction, x, y, width: areaWidth, height: areaHeight };
}

function parsePlacement(
  value: unknown,
  context: ReadContext,
  inBounds: (x: number, y: number) => boolean,
  extraKeys: readonly string[],
): MapPlacement | undefined {
  const object = readObject(value, context, ['x', 'y', 'facing', ...extraKeys]);
  if (!object) return undefined;
  const position = readPosition(object, context, inBounds);
  if (!position) return undefined;
  const facing = readChoice(object, 'facing', FACINGS, context) ?? 'down';
  const interaction = readText(object, 'interaction', context, { required: false });
  return { ...position, facing, ...(interaction !== undefined ? { interaction } : {}) };
}

function parseCharacter(
  value: unknown,
  context: ReadContext,
  inBounds: (x: number, y: number) => boolean,
  characterIds: readonly string[],
): MapCharacter | undefined {
  const placement = parsePlacement(value, context, inBounds, ['character', 'interaction']);
  if (!placement || !isObject(value)) return undefined;
  const character = readText(value, 'character', context);
  if (character === undefined) return undefined;
  if (!characterIds.includes(character)) {
    context.issues.error(at(context, 'character').path, `There is no character "${character}".`);
    return undefined;
  }
  return { ...placement, character };
}

/** A whole or half number of tiles, such as 3 or 3.5. */
function readHalf(object: JsonObject, key: string, context: ReadContext): number | undefined {
  const value = object[key];
  const here = at(context, key);
  if (value === undefined) {
    here.issues.error(here.path, `Missing "${key}".`);
    return undefined;
  }
  if (typeof value !== 'number' || !Number.isInteger(value * 2)) {
    here.issues.error(
      here.path,
      `Expected a whole or half number of tiles (like 8 or 8.5), found ${show(value)}.`,
    );
    return undefined;
  }
  return value;
}
