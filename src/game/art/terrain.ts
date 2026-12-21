import { GAME_CONFIG } from '../config/gameConfig';
import type { MapDefinition } from '../maps/mapTypes';
import { terrainTileIndices, tileIndex } from '../maps/tilesets';
import { walkwayField } from '../maps/walkways';
import { parseHex } from '../utils/color';
import { dither } from './dither';

/**
 * Terrain drawn as one smooth picture over the tiles instead of tile by tile: paths
 * with soft, wandering edges, a pond with its shore, and the edge of the woods. Each is
 * worked out from which tiles belong to it: the tile shape is blurred and cut at the
 * half-way mark, which keeps straight edges on the tile borders, rounds outer corners
 * and fills inner ones. A little seeded noise makes the edges look natural.
 */

/** Which tiles belong to a terrain. Outside the map, the nearest edge tile counts. */
export interface TerrainGrid {
  readonly width: number;
  readonly height: number;
  has(x: number, y: number): boolean;
}

/** An RGBA picture (4 bytes per pixel), ready for ImageData. */
export interface RgbaImage {
  readonly width: number;
  readonly height: number;
  readonly data: Uint8ClampedArray;
}

/**
 * For every pixel, the share (0–1) of the square around it (`radius` pixels each way)
 * that belongs to the terrain: above 0.5 on the terrain's side of a straight border,
 * below it on the other.
 */
export function coverage(grid: TerrainGrid, tile: number, radius: number): Float32Array {
  const width = grid.width * tile;
  const height = grid.height * tile;
  // A summed-area table over the map padded by `radius`, so each square is O(1).
  const padded = { width: width + 2 * radius, height: height + 2 * radius };
  const stride = padded.width + 1;
  const sums = new Float64Array(stride * (padded.height + 1));
  const tileAt = (p: number, size: number, count: number): number =>
    Math.max(0, Math.min(count - 1, Math.floor((p - radius) / size)));
  for (let y = 0; y < padded.height; y++) {
    let row = 0;
    const ty = tileAt(y, tile, grid.height);
    for (let x = 0; x < padded.width; x++) {
      row += grid.has(tileAt(x, tile, grid.width), ty) ? 1 : 0;
      sums[(y + 1) * stride + x + 1] = sums[y * stride + x + 1]! + row;
    }
  }
  // An odd-sized square centered on the pixel: x − radius … x + radius.
  const side = 2 * radius + 1;
  const area = side * side;
  const field = new Float32Array(width * height);
  for (let y = 0; y < height; y++) {
    const top = y;
    const bottom = top + side;
    for (let x = 0; x < width; x++) {
      const left = x;
      const right = left + side;
      const sum =
        sums[bottom * stride + right]! -
        sums[top * stride + right]! -
        sums[bottom * stride + left]! +
        sums[top * stride + left]!;
      field[y * width + x] = sum / area;
    }
  }
  return field;
}

/** Smooth value noise in [−1, 1], `cell` pixels per bump, the same for the same seed. */
export function valueNoise(seed: number, cell: number): (x: number, y: number) => number {
  const corner = (cx: number, cy: number): number => {
    let h = Math.imul(cx, 374761393) ^ Math.imul(cy, 668265263) ^ Math.imul(seed, 2246822519);
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return (((h ^ (h >>> 16)) >>> 0) / 4294967295) * 2 - 1;
  };
  const ease = (t: number): number => t * t * (3 - 2 * t);
  return (x, y) => {
    const gx = x / cell;
    const gy = y / cell;
    const x0 = Math.floor(gx);
    const y0 = Math.floor(gy);
    const tx = ease(gx - x0);
    const ty = ease(gy - y0);
    const top = corner(x0, y0) + (corner(x0 + 1, y0) - corner(x0, y0)) * tx;
    const bottom = corner(x0, y0 + 1) + (corner(x0 + 1, y0 + 1) - corner(x0, y0 + 1)) * tx;
    return top + (bottom - top) * ty;
  };
}

/** A repeatable 0–1 value per pixel, for scattering pebbles and glints. */
function hash(seed: number, x: number, y: number): number {
  let h = Math.imul(x, 73856093) ^ Math.imul(y, 19349663) ^ Math.imul(seed, 83492791);
  h = Math.imul(h ^ (h >>> 15), 2246822519);
  h = Math.imul(h ^ (h >>> 13), 3266489917);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

type Rgb = readonly [number, number, number];
const rgb = (hex: string): Rgb => {
  const { r, g, b } = parseHex(hex);
  return [r, g, b];
};

/** Warm afternoon colors for the park's ground. */
export const TERRAIN_COLORS = {
  path: {
    rim: rgb('#a07b4d'),
    base: rgb('#cda772'),
    warm: rgb('#d7b47f'),
    shade: rgb('#c09764'),
    pebble: rgb('#ead4a6'),
    grit: rgb('#9e7b4f'),
  },
  water: {
    bank: rgb('#a98f62'),
    mud: rgb('#8f774f'),
    rim: rgb('#a6dbe6'),
    shallow: rgb('#5fa9c6'),
    mid: rgb('#4b93b9'),
    deep: rgb('#3b7aa5'),
    glint: rgb('#bfe6ef'),
  },
  canopy: {
    outline: rgb('#1d3523'),
    under: rgb('#1f3824'),
    trunk: rgb('#4a3526'),
    trunkLight: rgb('#6a4c34'),
    dark: rgb('#2c5232'),
    mid: rgb('#3b6a3b'),
    light: rgb('#538846'),
    sun: rgb('#73a656'),
  },
} as const;

/** Red brick paving, shared by walkways and the campus's brick tiles so they match. */
export const BRICK_PAVING = {
  bricks: ['#b65a44', '#a9503d', '#c0664d', '#9f4a39'],
  mortar: '#d9c2ab',
  curb: '#ddd5c8',
  edge: '#7b5a4a',
} as const;

/**
 * The color of brick paving at a pixel (world coordinates): bricks 7 × 3 in a running
 * bond, 1 px of mortar between them. The pattern repeats every 8 × 4 pixels, so tiles of
 * 16 line up with it.
 */
export function brickAt(x: number, y: number, seed = 0): string {
  const row = Math.floor(y / 4);
  const shifted = x + (row % 2) * 4;
  if (y % 4 === 3 || shifted % 8 === 7) return BRICK_PAVING.mortar;
  const brick = Math.floor(shifted / 8);
  const roll = hash(seed, brick, row);
  const { bricks } = BRICK_PAVING;
  return bricks[Math.floor(roll * bricks.length)] ?? bricks[0];
}

/**
 * Walkways: brick paving with a pale stone curb and a soft dark line along each edge,
 * straight at any angle and rounded where walkways meet or end.
 */
export function paintWalkways(image: RgbaImage, map: MapDefinition, seed: number): void {
  if (map.walkways.length === 0) return;
  const field = walkwayField(map.walkways, image.width, image.height, 2);
  // Over a brick plaza a walkway just joins it: the plaza's own bricks show, no curb.
  const plaza = tileIndex(map.tileset, 'brick');
  const tile = GAME_CONFIG.tileSize;
  const edge = rgb(BRICK_PAVING.edge);
  const curb = rgb(BRICK_PAVING.curb);
  const colors = new Map<string, Rgb>();
  for (let y = 0; y < image.height; y++) {
    for (let x = 0; x < image.width; x++) {
      const index = y * image.width + x;
      const inside = field[index]!;
      if (inside <= -0.6) continue;
      if (plaza >= 0 && map.tiles[Math.floor(y / tile)]?.[Math.floor(x / tile)] === plaza) continue;
      if (inside <= 0.4) {
        blend(image, index, edge, Math.round(255 * (0.4 + 0.4 * Math.min(1, inside + 0.6))));
        continue;
      }
      if (inside <= 1.6) {
        put(image, index, curb);
        continue;
      }
      const hex = brickAt(x, y, seed);
      let color = colors.get(hex);
      if (!color) {
        color = rgb(hex);
        colors.set(hex, color);
      }
      put(image, index, color);
    }
  }
}

function put(image: RgbaImage, index: number, color: Rgb, alpha = 255): void {
  const offset = index * 4;
  image.data[offset] = color[0];
  image.data[offset + 1] = color[1];
  image.data[offset + 2] = color[2];
  image.data[offset + 3] = alpha;
}

export function emptyImage(width: number, height: number): RgbaImage {
  return { width, height, data: new Uint8ClampedArray(width * height * 4) };
}

/**
 * Paths of packed earth: a darker rim, warm patches and a scatter of pebbles. Edges
 * wander a pixel or two either way.
 */
export function paintPaths(image: RgbaImage, grid: TerrainGrid, tile: number, seed: number): void {
  const field = coverage(grid, tile, 5);
  const wobble = valueNoise(seed, 7);
  const patches = valueNoise(seed + 1, 11);
  const colors = TERRAIN_COLORS.path;
  for (let y = 0; y < image.height; y++) {
    for (let x = 0; x < image.width; x++) {
      const index = y * image.width + x;
      const raw = field[index]!;
      // Noise only matters near the edge (it moves it by up to 0.1).
      if (raw <= 0.4) continue;
      const f = raw < 0.67 ? raw + wobble(x, y) * 0.1 : raw;
      if (f <= 0.5) continue;
      if (f < 0.57) {
        put(image, index, colors.rim);
        continue;
      }
      const roll = hash(seed, x, y);
      const patch = patches(x, y);
      const color =
        roll < 0.025
          ? colors.pebble
          : roll < 0.05
            ? colors.grit
            : patch > 0.35
              ? colors.warm
              : patch < -0.4 && dither(x, y, 0.5)
                ? colors.shade
                : colors.base;
      put(image, index, color);
    }
  }
}

/**
 * Water with its bank: damp earth at the edge, a light line where the water starts,
 * then shallow to deep blue toward the middle, with a few glints of sky.
 */
export function paintWater(image: RgbaImage, grid: TerrainGrid, tile: number, seed: number): void {
  const field = coverage(grid, tile, 9);
  const wobble = valueNoise(seed + 2, 9);
  const colors = TERRAIN_COLORS.water;
  for (let y = 0; y < image.height; y++) {
    for (let x = 0; x < image.width; x++) {
      const index = y * image.width + x;
      const raw = field[index]!;
      if (raw <= 0.44) continue;
      const f = raw < 0.7 ? raw + wobble(x, y) * 0.06 : raw;
      if (f <= 0.5) continue;
      if (f < 0.6) {
        put(image, index, hash(seed + 3, x, y) < 0.18 ? colors.mud : colors.bank);
      } else if (f < 0.64) {
        put(image, index, colors.rim);
      } else {
        const depth = (f - 0.64) / 0.36;
        const color =
          depth < 0.3
            ? dither(x, y, depth / 0.3)
              ? colors.mid
              : colors.shallow
            : depth < 0.75
              ? dither(x, y, (depth - 0.3) / 0.45)
                ? colors.deep
                : colors.mid
              : colors.deep;
        // Glints: short horizontal streaks of reflected sky.
        const glint = hash(seed + 4, Math.floor(x / 5), y) < 0.025 && depth > 0.15;
        put(image, index, glint ? colors.glint : color);
      }
    }
  }
}

/**
 * Mixes a color into a pixel by `alpha` (0–255): over an empty pixel it is simply
 * translucent, over a painted one it tints it.
 */
function blend(image: RgbaImage, index: number, color: Rgb, alpha: number): void {
  const offset = index * 4;
  const below = image.data[offset + 3]!;
  if (below === 0) {
    put(image, index, color, alpha);
    return;
  }
  const t = alpha / 255;
  for (let channel = 0; channel < 3; channel++) {
    const value = image.data[offset + channel]!;
    image.data[offset + channel] = value + (color[channel]! - value) * t;
  }
}

const SHADE: Rgb = [22, 44, 28];

/**
 * Shade on the ground along the woods, falling mostly toward the bottom of the screen
 * (the afternoon sun is high and behind). Translucent, over whatever is there.
 */
export function paintWoodsShade(
  image: RgbaImage,
  grid: TerrainGrid,
  tile: number,
  seed: number,
): void {
  const field = coverage(grid, tile, 6);
  const wobble = valueNoise(seed + 5, 9);
  const shift = 8;
  for (let y = 0; y < image.height; y++) {
    for (let x = 0; x < image.width; x++) {
      const index = y * image.width + x;
      const rawOwn = field[index]!;
      const rawAbove = field[Math.max(0, y - shift) * image.width + x]!;
      // Far from the woods (or deep inside them), there is nothing to do.
      if (rawAbove <= 0.32 && rawOwn <= 0.1) continue;
      if (rawOwn >= 0.68) continue;
      const n = wobble(x, y) * 0.18;
      const own = rawOwn + n;
      if (own > 0.5) continue;
      const above = rawAbove + n;
      if (above > 0.5) blend(image, index, SHADE, 96);
      else if (own > 0.28) blend(image, index, SHADE, 52);
    }
  }
}

/**
 * The woods seen from the side and above: a lumpy mass of tree crowns with a dark
 * outline, lit from the upper left. Where the woods end toward the bottom of the
 * screen, the crowns lift to show trunks in the shadow beneath them.
 */
export function paintCanopy(image: RgbaImage, grid: TerrainGrid, tile: number, seed: number): void {
  const field = coverage(grid, tile, 6);
  const lumps = valueNoise(seed + 6, 8);
  const colors = TERRAIN_COLORS.canopy;
  // Which pixels are woods, worked out once (the checks below look around a lot).
  const mask = new Uint8Array(image.width * image.height);
  for (let y = 0; y < image.height; y++) {
    for (let x = 0; x < image.width; x++) {
      const index = y * image.width + x;
      const raw = field[index]!;
      mask[index] = raw > 0.7 ? 1 : raw <= 0.3 ? 0 : raw + lumps(x, y) * 0.2 > 0.5 ? 1 : 0;
    }
  }
  const inside = (x: number, y: number): boolean => {
    const cx = Math.max(0, Math.min(image.width - 1, x));
    const cy = Math.max(0, Math.min(image.height - 1, y));
    return mask[cy * image.width + cx] === 1;
  };
  /** How far the woods go on straight down from (x, y), up to `limit` pixels. */
  const below = (x: number, y: number, limit: number): number => {
    for (let d = 1; d <= limit; d++) {
      if (y + d >= image.height) return limit;
      if (!inside(x, y + d)) return d;
    }
    return limit;
  };
  const UNDER = 7;
  const crownAt = treetops(image.width, image.height, seed);
  for (let y = 0; y < image.height; y++) {
    for (let x = 0; x < image.width; x++) {
      if (!inside(x, y)) continue;
      const index = y * image.width + x;
      const toEdge = below(x, y, UNDER + 3);
      // Beneath the crowns at the woods' lower edge: trunks in the shade.
      if (toEdge <= UNDER) {
        const column = (x + Math.floor(hash(seed + 8, Math.floor(x / 9), 0) * 4)) % 9;
        if (column < 3 && toEdge > 1) {
          put(image, index, column === 0 ? colors.trunkLight : colors.trunk);
        } else {
          put(image, index, toEdge <= 1 ? colors.outline : colors.under);
        }
        continue;
      }
      // The outline: canopy pixels with open ground beside them or above.
      if (!inside(x - 1, y) || !inside(x + 1, y) || !inside(x, y - 1)) {
        put(image, index, colors.outline);
        continue;
      }
      // The crowns' lower hem is in their own shadow.
      if (toEdge <= UNDER + 2) {
        put(image, index, colors.dark);
        continue;
      }
      put(image, index, crownColor(x, y, seed, crownAt));
    }
  }
}

/** Treetops in the woods: one roughly every CROWN pixels, a little jumbled. */
const CROWN = 11;

interface Crown {
  readonly cx: number;
  readonly cy: number;
  readonly r: number;
}

/** Every treetop of a picture this size, by cell (one row of cells extra all round). */
function treetops(
  width: number,
  height: number,
  seed: number,
): (column: number, row: number) => Crown {
  const columns = Math.ceil(width / CROWN) + 2;
  const rows = Math.ceil(height / CROWN) + 2;
  const crowns: Crown[] = [];
  for (let j = -1; j < rows - 1; j++) {
    for (let i = -1; i < columns - 1; i++) {
      crowns.push({
        cx: (i + 0.2 + hash(seed + 11, i, j) * 0.6) * CROWN,
        cy: (j + 0.2 + hash(seed + 12, i, j) * 0.6) * CROWN,
        r: 7 + hash(seed + 13, i, j) * 3.5,
      });
    }
  }
  return (column, row) => crowns[(row + 1) * columns + column + 1]!;
}

/**
 * The color of the woods at (x, y): the front-most treetop there (the lowest on screen),
 * lit from the upper left with a dark rim on its shaded side, or deep shadow in the gaps
 * between them.
 */
function crownColor(
  x: number,
  y: number,
  seed: number,
  crownAt: (column: number, row: number) => Crown,
): Rgb {
  const colors = TERRAIN_COLORS.canopy;
  const column = Math.floor(x / CROWN);
  const row = Math.floor(y / CROWN);
  let best: Crown | undefined;
  for (let j = row - 1; j <= row + 1; j++) {
    for (let i = column - 1; i <= column + 1; i++) {
      const crown = crownAt(i, j);
      const dx = x + 0.5 - crown.cx;
      const dy = (y + 0.5 - crown.cy) * 1.1;
      if (dx * dx + dy * dy <= crown.r * crown.r && (!best || crown.cy > best.cy)) best = crown;
    }
  }
  if (!best) return colors.dark;
  const nx = (x + 0.5 - best.cx) / best.r;
  const ny = ((y + 0.5 - best.cy) * 1.1) / best.r;
  const lit = -(nx * 0.65 + ny * 0.75);
  if (Math.hypot(nx, ny) > 0.84 && lit < 0.05) return colors.outline;
  // Leaf texture: the odd darker or lighter fleck.
  const fleck = hash(seed + 14, x, y);
  if (fleck < 0.05) return lit > 0.2 ? colors.mid : colors.dark;
  if (fleck > 0.96 && lit > -0.2) return colors.sun;
  if (lit > 0.62) return colors.sun;
  if (lit > 0.45) return dither(x, y, (lit - 0.45) / 0.17) ? colors.sun : colors.light;
  if (lit > 0.08) return colors.light;
  if (lit > -0.08) return dither(x, y, (lit + 0.08) / 0.16) ? colors.light : colors.mid;
  if (lit > -0.42) return colors.mid;
  return colors.dark;
}

/** A seed from a map id, so each map's ground looks its own but the same on every load. */
export function terrainSeed(id: string): number {
  let seed = 2166136261;
  for (const char of id) seed = Math.imul(seed ^ char.charCodeAt(0), 16777619);
  return seed >>> 0;
}

/**
 * The whole picture laid over a map's tiles: its paths, then water, then the woods with
 * their shade. Null if the map's tileset has no such terrain.
 */
const CURB = {
  top: rgb('#dedad4'),
  face: rgb('#a9a3a2'),
  faceDark: rgb('#8b8586'),
  gutter: rgb('#2c2a31'),
} as const;

/**
 * Curbs where a road meets the ground beside it: a pale curb top, its face where it is
 * seen from the front (the road's far side), and a dark gutter line on the asphalt.
 * Tiles in `open` (driveways) meet the road without a curb. Only the edges are painted;
 * the road itself is the tiles.
 */
export function paintCurbs(
  image: RgbaImage,
  road: TerrainGrid,
  open: TerrainGrid,
  tile: number,
): void {
  const width = road.width * tile;
  const setAt = (x: number, y: number, color: Rgb): void => {
    if (x >= 0 && y >= 0 && x < width && y < road.height * tile) put(image, y * width + x, color);
  };
  const curbed = (x: number, y: number): boolean =>
    x >= 0 && y >= 0 && x < road.width && y < road.height && !road.has(x, y) && !open.has(x, y);
  for (let ty = 0; ty < road.height; ty++) {
    for (let tx = 0; tx < road.width; tx++) {
      if (!road.has(tx, ty)) continue;
      const left = tx * tile;
      const top = ty * tile;
      for (let i = 0; i < tile; i++) {
        // Ground above the road: the curb's face shows, and it shades the gutter.
        if (curbed(tx, ty - 1)) {
          setAt(left + i, top - 3, CURB.top);
          setAt(left + i, top - 2, CURB.face);
          setAt(left + i, top - 1, CURB.faceDark);
          setAt(left + i, top, CURB.gutter);
        }
        // Ground below: only the curb's top edge, with the gutter beside it.
        if (curbed(tx, ty + 1)) {
          setAt(left + i, top + tile, CURB.top);
          setAt(left + i, top + tile + 1, CURB.face);
          setAt(left + i, top + tile - 1, CURB.gutter);
        }
        // Either side.
        if (curbed(tx - 1, ty)) {
          setAt(left - 2, top + i, CURB.face);
          setAt(left - 1, top + i, CURB.top);
          setAt(left, top + i, CURB.gutter);
        }
        if (curbed(tx + 1, ty)) {
          setAt(left + tile, top + i, CURB.top);
          setAt(left + tile + 1, top + i, CURB.face);
          setAt(left + tile - 1, top + i, CURB.gutter);
        }
      }
    }
  }
}

export function paintMapTerrain(map: MapDefinition): RgbaImage | null {
  const terrains = terrainTileIndices(map.tileset);
  if (terrains.size === 0 && map.walkways.length === 0) return null;
  const tile = GAME_CONFIG.tileSize;
  const image = emptyImage(map.width * tile, map.height * tile);
  const seed = terrainSeed(map.id);
  const gridOf = (kinds: ReadonlySet<number>): TerrainGrid => ({
    width: map.width,
    height: map.height,
    has: (x, y) => kinds.has(map.tiles[y]?.[x] ?? -1),
  });
  const paths = terrains.get('path');
  const water = terrains.get('water');
  const woods = terrains.get('woods');
  const roads = terrains.get('road');
  if (roads) paintCurbs(image, gridOf(roads), gridOf(terrains.get('driveway') ?? new Set()), tile);
  paintWalkways(image, map, seed);
  if (paths) paintPaths(image, gridOf(paths), tile, seed);
  if (water) paintWater(image, gridOf(water), tile, seed);
  if (woods) {
    paintWoodsShade(image, gridOf(woods), tile, seed);
    paintCanopy(image, gridOf(woods), tile, seed);
  }
  return image;
}
