import { GAME_CONFIG } from '../config/gameConfig';
import type { MapDefinition, WalkwayPaving } from '../maps/mapTypes';
import { terrainTileIndices, tileIndex, type TilesetId } from '../maps/tilesets';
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
  // Which tiles belong, asked once per tile rather than once per pixel, and the tile
  // column under each pixel column (this loop runs over every pixel of the map).
  const cells = new Uint8Array(grid.width * grid.height);
  for (let ty = 0; ty < grid.height; ty++) {
    for (let tx = 0; tx < grid.width; tx++) cells[ty * grid.width + tx] = grid.has(tx, ty) ? 1 : 0;
  }
  const columns = new Int32Array(padded.width);
  for (let x = 0; x < padded.width; x++) columns[x] = tileAt(x, tile, grid.width);
  for (let y = 0; y < padded.height; y++) {
    let row = 0;
    const base = tileAt(y, tile, grid.height) * grid.width;
    const above = y * stride + 1;
    const here = (y + 1) * stride + 1;
    for (let x = 0; x < padded.width; x++) {
      row += cells[base + columns[x]!]!;
      sums[here + x] = sums[above + x]! + row;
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

export type CanopyColors = (typeof TERRAIN_COLORS)['canopy'];

/**
 * Woods of other trees than the park's: in California, eucalyptus, with gray-green
 * leaves and pale, peeling trunks.
 */
const CANOPIES: Partial<Record<TilesetId, CanopyColors>> = {
  // The anniversary garden: deep, cool greens that hold their color at night.
  garden: {
    outline: rgb('#132a24'),
    under: rgb('#17302a'),
    trunk: rgb('#3e2f2c'),
    trunkLight: rgb('#5c4640'),
    dark: rgb('#1f4a3c'),
    mid: rgb('#2d6450'),
    light: rgb('#3f7f62'),
    sun: rgb('#5a9c78'),
  },
  california: {
    outline: rgb('#1f2e2a'),
    under: rgb('#2a3a33'),
    trunk: rgb('#b7a991'),
    trunkLight: rgb('#e4dccb'),
    dark: rgb('#4a685a'),
    mid: rgb('#668873'),
    light: rgb('#86a68e'),
    sun: rgb('#afc8a6'),
  },
};

/** Rocks at the water, painted like the woods' crowns: rounded sandstone boulders. */
export const ROCK_COLORS: CanopyColors = {
  outline: rgb('#3a2c24'),
  under: rgb('#4c3c31'),
  trunk: rgb('#6b5646'),
  trunkLight: rgb('#8a735e'),
  dark: rgb('#7f6751'),
  mid: rgb('#9a7f66'),
  light: rgb('#b6987b'),
  sun: rgb('#d0b496'),
};

/** The sea: wet sand at its edge, surf, turquoise shallows and deep blue beyond. */
export const OCEAN_COLORS = {
  wet: rgb('#b99a6c'),
  foam: rgb('#f6f3e8'),
  froth: rgb('#d7efeb'),
  surf: rgb('#a6e3da'),
  shallow: rgb('#6ccfcf'),
  mid: rgb('#48b0cc'),
  deep: rgb('#3893c4'),
  deeper: rgb('#2d7bb4'),
  swell: rgb('#9adbe0'),
  glint: rgb('#e9f7f4'),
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

/** Pale concrete paving, shared by concrete walkways and tiles so they match. */
export const CONCRETE_PAVING = {
  base: '#e2d9c7',
  light: '#ede6d9',
  joint: '#c4baa6',
  fleck: '#d2c8b4',
  curb: '#cdc4b2',
  edge: '#8c8371',
} as const;

/**
 * The color of concrete paving at a pixel (world coordinates): slabs a tile square, a
 * darker joint along their right and bottom edges and a light one along the top and
 * left, a few flecks. It repeats every tile, so tiles and walkways line up.
 */
export function concreteAt(x: number, y: number): string {
  const px = ((x % 16) + 16) % 16;
  const py = ((y % 16) + 16) % 16;
  if (px === 15 || py === 15) return CONCRETE_PAVING.joint;
  if (px === 0 || py === 0) return CONCRETE_PAVING.light;
  return hash(31, px, py) < 0.07 ? CONCRETE_PAVING.fleck : CONCRETE_PAVING.base;
}

const PAVINGS: Readonly<
  Record<
    WalkwayPaving,
    { readonly at: (x: number, y: number, seed: number) => string; curb: string; edge: string }
  >
> = {
  brick: { at: brickAt, curb: BRICK_PAVING.curb, edge: BRICK_PAVING.edge },
  concrete: { at: concreteAt, curb: CONCRETE_PAVING.curb, edge: CONCRETE_PAVING.edge },
};

/**
 * Walkways: brick (or concrete) paving with a pale curb and a soft dark line along each
 * edge, straight at any angle and rounded where walkways meet or end.
 */
export function paintWalkways(image: RgbaImage, map: MapDefinition, seed: number): void {
  for (const paving of ['brick', 'concrete'] as const) {
    const walkways = map.walkways.filter((walkway) => walkway.paving === paving);
    if (walkways.length > 0) paintPaving(image, map, walkways, paving, seed);
  }
}

function paintPaving(
  image: RgbaImage,
  map: MapDefinition,
  walkways: MapDefinition['walkways'],
  paving: WalkwayPaving,
  seed: number,
): void {
  const field = walkwayField(walkways, image.width, image.height, 2);
  // Over a plaza of the same paving a walkway just joins it: the plaza shows, no curb.
  const plaza = tileIndex(map.tileset, paving);
  const tile = GAME_CONFIG.tileSize;
  const style = PAVINGS[paving];
  const edge = rgb(style.edge);
  const curb = rgb(style.curb);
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
      const hex = style.at(x, y, seed);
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

/**
 * The ocean: the sand darkens where the waves wet it, then a line of surf, turquoise
 * shallows and blue that deepens out to sea, with lines of swell running along the
 * shore and glints of light. The waves washing up are animated separately (see
 * paintSurf and scenes/location/Surf.ts).
 */
export function paintOcean(image: RgbaImage, grid: TerrainGrid, tile: number, seed: number): void {
  const near = coverage(grid, tile, 10);
  const far = coverage(grid, tile, 40);
  const wobble = valueNoise(seed + 21, 13);
  const swells = valueNoise(seed + 22, 23);
  const colors = OCEAN_COLORS;
  for (let y = 0; y < image.height; y++) {
    for (let x = 0; x < image.width; x++) {
      const index = y * image.width + x;
      const raw = near[index]!;
      if (raw <= 0.3) continue;
      const f = raw < 0.75 ? raw + wobble(x, y) * 0.07 : raw;
      if (f <= 0.34) continue;
      if (f <= 0.5) {
        // Wet sand, darker toward the water.
        blend(image, index, colors.wet, Math.round(40 + ((f - 0.34) / 0.16) * 120));
        continue;
      }
      if (f <= 0.545) {
        put(
          image,
          index,
          hash(seed + 23, Math.floor(x / 3), y) < 0.22 ? colors.froth : colors.foam,
        );
        continue;
      }
      if (f <= 0.6) {
        put(image, index, dither(x, y, (f - 0.545) / 0.055) ? colors.shallow : colors.surf);
        continue;
      }
      const depth = Math.max(0, Math.min(1, (far[index]! - 0.55) / 0.45));
      let color =
        depth < 0.25
          ? dither(x, y, depth / 0.25)
            ? colors.mid
            : colors.shallow
          : depth < 0.6
            ? dither(x, y, (depth - 0.25) / 0.35)
              ? colors.deep
              : colors.mid
            : dither(x, y, (depth - 0.6) / 0.4)
              ? colors.deeper
              : colors.deep;
      // Swell: short dashes along the shore (the far field's contours), out past the
      // surf but not in the open sea, where the field no longer changes.
      if (depth > 0.12 && depth < 0.85 && f > 0.66) {
        const contour = (far[index]! * 9 + swells(x, y) * 0.25) % 1;
        if (contour < 0.05 && swells(x + 57, y + 31) > 0.1) color = colors.swell;
      }
      if (hash(seed + 24, Math.floor(x / 4), y) < 0.018 && f > 0.66) color = colors.glint;
      put(image, index, color);
    }
  }
}

/** A pier's weathered deck and rails, and its pilings and shadow in the water. */
export const PIER_COLORS = {
  plank: [rgb('#a98a68'), rgb('#b4957a'), rgb('#9c7e5f'), rgb('#ae8f70')],
  gap: rgb('#6a5240'),
  rail: rgb('#d6bf9c'),
  railShade: rgb('#8a6c50'),
  post: rgb('#5e4636'),
  face: rgb('#6e5442'),
  faceDark: rgb('#4c3a2e'),
  shadow: rgb('#10264a'),
  ripple: rgb('#d7efeb'),
} as const;

/**
 * A pier: a deck of planks laid across, as one picture over its tiles. Where the deck
 * meets open water (the ocean's tiles) it has a rail, posts at intervals, and pilings
 * standing in the water at its sides; along its front edge, the deck's face and the
 * pilings beneath show, and its shadow falls on the water. Where it meets the sand it
 * just ends, a shadow at its side.
 */
export function paintPier(
  image: RgbaImage,
  grid: TerrainGrid,
  ocean: TerrainGrid | null,
  tile: number,
  seed: number,
): void {
  const colors = PIER_COLORS;
  const width = image.width;
  const at = (x: number, y: number): number => y * width + x;
  const inside = (x: number, y: number): boolean =>
    x >= 0 && y >= 0 && x < width && y < image.height;
  const water = (tx: number, ty: number): boolean =>
    !grid.has(tx, ty) && (ocean?.has(tx, ty) ?? false);
  const dot = (x: number, y: number, color: Rgb, alpha = 255): void => {
    if (inside(x, y)) (alpha === 255 ? put : blend)(image, at(x, y), color, alpha);
  };
  for (let ty = 0; ty < grid.height; ty++) {
    for (let tx = 0; tx < grid.width; tx++) {
      if (!grid.has(tx, ty)) continue;
      const left = tx * tile;
      const top = ty * tile;
      // Planks across, each a little different, the joins staggered.
      for (let y = top; y < top + tile; y++) {
        const row = Math.floor(y / 4);
        for (let x = left; x < left + tile; x++) {
          if (y % 4 === 3) {
            put(image, at(x, y), colors.gap);
            continue;
          }
          const run = Math.floor((x + hash(seed + 41, row, 0) * 40) / 40);
          const tone = Math.floor(hash(seed + 42, run, row) * colors.plank.length);
          put(image, at(x, y), colors.plank[tone]!);
          if ((x + Math.floor(hash(seed + 41, row, 0) * 40)) % 40 === 0)
            put(image, at(x, y), colors.gap);
        }
      }
      // Rails where the deck meets the water.
      const railLeft = water(tx - 1, ty);
      const railRight = water(tx + 1, ty);
      const railTop = water(tx, ty - 1);
      const front = water(tx, ty + 1);
      for (let i = 0; i < tile; i++) {
        if (railLeft) {
          dot(left, top + i, colors.rail);
          dot(left + 1, top + i, colors.rail);
          dot(left + 2, top + i, colors.railShade);
        }
        if (railRight) {
          dot(left + tile - 1, top + i, colors.railShade);
          dot(left + tile - 2, top + i, colors.rail);
          dot(left + tile - 3, top + i, colors.railShade, 140);
        }
        if (railTop) {
          dot(left + i, top, colors.rail);
          dot(left + i, top + 1, colors.rail);
          dot(left + i, top + 2, colors.railShade);
        }
        if (front) {
          // The rail along the front, then the deck's face below it.
          dot(left + i, top + tile - 2, colors.rail);
          dot(left + i, top + tile - 1, colors.railShade);
          for (let d = 0; d < 3; d++)
            dot(left + i, top + tile + d, d === 2 ? colors.faceDark : colors.face);
          // Its shadow on the water.
          for (let d = 3; d < 9; d++) dot(left + i, top + tile + d, colors.shadow, 90 - d * 8);
        }
      }
      // Posts in the rail every half tile.
      for (const i of [3, 11]) {
        if (railLeft) for (let d = 0; d < 3; d++) dot(left + d, top + i, colors.post);
        if (railRight) for (let d = 0; d < 3; d++) dot(left + tile - 1 - d, top + i, colors.post);
        if (railTop) for (let d = 0; d < 3; d++) dot(left + i, top + d, colors.post);
      }
      // Pilings: under the front edge, and in the water beside the deck.
      if (front) {
        for (const i of [2, 12]) {
          for (let d = 3; d < 9; d++) {
            dot(left + i, top + tile + d, colors.post);
            dot(left + i + 1, top + tile + d, colors.faceDark);
          }
          dot(left + i - 1, top + tile + 9, colors.ripple);
          dot(left + i + 2, top + tile + 9, colors.ripple);
        }
      }
      for (const [side, x] of [
        [railLeft, left - 2],
        [railRight, left + tile],
      ] as const) {
        if (!side) continue;
        for (let d = 0; d < 4; d++) {
          dot(x, top + 6 + d, colors.post);
          dot(x + 1, top + 6 + d, colors.faceDark);
        }
        dot(x - 1, top + 10, colors.ripple);
        dot(x + 2, top + 10, colors.ripple);
      }
      // On land, the deck just ends: a dark edge, its shadow on the sand to the right.
      if (!grid.has(tx + 1, ty) && !railRight) {
        for (let i = 0; i < tile; i++) {
          dot(left + tile - 1, top + i, colors.face);
          dot(left + tile, top + i, colors.faceDark, 70);
          dot(left + tile + 1, top + i, colors.faceDark, 40);
        }
      }
      if (!grid.has(tx - 1, ty) && !railLeft) {
        for (let i = 0; i < tile; i++) dot(left, top + i, colors.railShade);
      }
    }
  }
}

/** How many sets of waves wash up out of step with each other along the shore. */
export const SURF_LAYERS = 3;

/** The waves washing up the beach: pictures to fade in and out over the terrain. */
export interface SurfPictures {
  /** Where they go on the map (pixels), all the same size. */
  readonly x: number;
  readonly y: number;
  /** One per set of waves; each covers its own stretches of shore. */
  readonly layers: readonly RgbaImage[];
}

/**
 * The waves washing up the sand, as pictures: a thin sheet of water reaching up the wet
 * sand beyond the surf line, a line of foam at its edge. The shore is split into
 * stretches that take turns, so the waves don't all arrive at once. Null without sea.
 */
export function paintSurf(map: MapDefinition): SurfPictures | null {
  const ocean = terrainTileIndices(map.tileset).get('ocean');
  if (!ocean) return null;
  const tile = GAME_CONFIG.tileSize;
  const width = map.width * tile;
  const height = map.height * tile;
  const grid: TerrainGrid = {
    width: map.width,
    height: map.height,
    has: (x, y) => ocean.has(map.tiles[y]?.[x] ?? -1),
  };
  // A pier's deck covers the waves under it.
  const pier = terrainTileIndices(map.tileset).get('pier');
  const onPier = (x: number, y: number): boolean =>
    pier?.has(map.tiles[Math.floor(y / tile)]?.[Math.floor(x / tile)] ?? -1) ?? false;
  // The same edge as paintOcean's, so the waves start at its surf line.
  const near = coverage(grid, tile, 10);
  const wobble = valueNoise(terrainSeed(map.id) + 21, 13);
  const reach = (index: number): number => {
    const raw = near[index]!;
    return raw > 0.3 && raw < 0.75
      ? raw + wobble(index % width, Math.floor(index / width)) * 0.07
      : raw;
  };
  const LOW = 0.38;
  let left = width;
  let right = -1;
  let top = height;
  let bottom = -1;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const f = reach(y * width + x);
      if (f <= LOW || f > 0.5) continue;
      left = Math.min(left, x);
      right = Math.max(right, x);
      top = Math.min(top, y);
      bottom = Math.max(bottom, y);
    }
  }
  if (right < 0) return null;
  const w = right - left + 1;
  const h = bottom - top + 1;
  const layers = Array.from({ length: SURF_LAYERS }, () => emptyImage(w, h));
  const stretch = valueNoise(terrainSeed(map.id) + 25, 30);
  for (let y = top; y <= bottom; y++) {
    for (let x = left; x <= right; x++) {
      const f = reach(y * width + x);
      if (f <= LOW || f > 0.5 || onPier(x, y)) continue;
      const along = Math.floor((x * 0.4 + y + stretch(x, y) * 20) / 44);
      const layer = layers[((along % SURF_LAYERS) + SURF_LAYERS) % SURF_LAYERS]!;
      const index = (y - top) * w + (x - left);
      if (f <= LOW + 0.022) put(layer, index, OCEAN_COLORS.foam, 235);
      else put(layer, index, OCEAN_COLORS.surf, Math.round(110 + ((f - LOW) / (0.5 - LOW)) * 90));
    }
  }
  return { x: left, y: top, layers };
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
export function paintCanopy(
  image: RgbaImage,
  grid: TerrainGrid,
  tile: number,
  seed: number,
  colors: CanopyColors = TERRAIN_COLORS.canopy,
): void {
  const field = coverage(grid, tile, 6);
  const lumps = valueNoise(seed + 6, 8);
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
  const UNDER = 7;
  // How far the woods go on straight down from each pixel (1 at their lower edge), up to
  // LIMIT; the map's bottom edge counts as more woods. One pass from the bottom up.
  const LIMIT = UNDER + 3;
  const below = new Uint8Array(image.width * image.height);
  for (let y = image.height - 1; y >= 0; y--) {
    for (let x = 0; x < image.width; x++) {
      const index = y * image.width + x;
      if (y === image.height - 1) below[index] = LIMIT;
      else if (mask[index + image.width] !== 1) below[index] = 1;
      else below[index] = Math.min(LIMIT, below[index + image.width]! + 1);
    }
  }
  const crownAt = treetops(image.width, image.height, seed);
  for (let y = 0; y < image.height; y++) {
    for (let x = 0; x < image.width; x++) {
      const index = y * image.width + x;
      if (mask[index] !== 1) continue;
      const toEdge = below[index]!;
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
      put(image, index, crownColor(x, y, seed, crownAt, colors));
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
  colors: CanopyColors,
): Rgb {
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
  const ocean = terrains.get('ocean');
  const rocks = terrains.get('rocks');
  const woods = terrains.get('woods');
  const roads = terrains.get('road');
  const pier = terrains.get('pier');
  if (roads) paintCurbs(image, gridOf(roads), gridOf(terrains.get('driveway') ?? new Set()), tile);
  paintWalkways(image, map, seed);
  if (paths) paintPaths(image, gridOf(paths), tile, seed);
  if (water) paintWater(image, gridOf(water), tile, seed);
  if (ocean) paintOcean(image, gridOf(ocean), tile, seed);
  if (rocks) paintCanopy(image, gridOf(rocks), tile, seed + 50, ROCK_COLORS);
  if (pier) paintPier(image, gridOf(pier), ocean ? gridOf(ocean) : null, tile, seed);
  if (woods) {
    paintWoodsShade(image, gridOf(woods), tile, seed);
    paintCanopy(image, gridOf(woods), tile, seed, CANOPIES[map.tileset]);
  }
  return image;
}
