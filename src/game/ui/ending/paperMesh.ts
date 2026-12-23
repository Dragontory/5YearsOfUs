/**
 * The geometry of a sheet of paper crumpled into a ball, and of it opening out flat
 * again: the handwritten letter's unfolding (see HandwrittenLetter.ts). Pure math, so it
 * can be tested; PaperRenderer draws it.
 *
 * The sheet is a grid of points, measured so that its height is 1 and its width its
 * aspect ratio, centred on (0, 0), with y going down and z toward the viewer. Each point
 * has three places: on a lumpy ball (crumpled), on a smaller sheet full of creases
 * (half open), and flat. As the sheet opens, each point travels from the first to the
 * last, the middle of the sheet a little before its corners, so it seems to unfold from
 * the inside out.
 */

export interface PaperMesh {
  readonly columns: number;
  readonly rows: number;
  /** Width ÷ height of the sheet. */
  readonly aspect: number;
  /** Points per row: columns + 1. */
  readonly stride: number;
  /** Each point's place on the texture (u, v from 0 to 1), two numbers per point. */
  readonly uv: Float32Array;
  /** Flat, crumpled and creased places, three numbers per point. */
  readonly flat: Float32Array;
  readonly ball: Float32Array;
  readonly creased: Float32Array;
  /** When each point starts to open (0 to MAX_DELAY of the way through). */
  readonly delay: Float32Array;
  /** Three point indices per triangle, counter-clockwise as seen from the front when flat. */
  readonly triangles: Uint16Array;
}

/** How late the last points start to open (as a share of the whole opening). */
export const MAX_DELAY = 0.32;
/** The ball's radius, compared with the sheet's height. */
export const BALL_RADIUS = 0.21;
/** Where the light comes from: the upper left, toward the viewer. */
const LIGHT = normalize([-0.45, -0.55, 0.7]);

/** Builds the grid for a sheet of the given aspect ratio (a fixed seed: the same crumple every time). */
export function createPaperMesh(aspect: number, columns = 18, rows = 24, seed = 7): PaperMesh {
  const stride = columns + 1;
  const count = stride * (rows + 1);
  const uv = new Float32Array(count * 2);
  const flat = new Float32Array(count * 3);
  const ball = new Float32Array(count * 3);
  const creased = new Float32Array(count * 3);
  const delay = new Float32Array(count);
  const noise = valueNoise(seed);
  const folds = foldLines(seed + 1, 7);

  for (let row = 0; row <= rows; row++) {
    for (let column = 0; column <= columns; column++) {
      const i = row * stride + column;
      const u = column / columns;
      const v = row / rows;
      uv[i * 2] = u;
      uv[i * 2 + 1] = v;

      const fx = (u - 0.5) * aspect;
      const fy = v - 0.5;
      flat.set([fx, fy, 0], i * 3);

      // On the ball: wrapped round it like a map round a globe (a little twisted, so
      // it doesn't look neat), with lumps and dents where the paper folded over.
      const longitude = (u - 0.5) * Math.PI * 1.85 + 0.55 * Math.sin(v * Math.PI * 3.1);
      const latitude = (v - 0.5) * Math.PI * 0.9 + 0.25 * Math.sin(u * Math.PI * 4.3);
      const lump =
        1 + 0.3 * (noise(u * 6, v * 6) - 0.5) * 2 + 0.14 * (noise(u * 15 + 9, v * 15) - 0.5) * 2;
      const radius = BALL_RADIUS * lump;
      ball.set(
        [
          Math.sin(longitude) * Math.cos(latitude) * radius,
          Math.sin(latitude) * radius,
          Math.cos(longitude) * Math.cos(latitude) * radius,
        ],
        i * 3,
      );

      // Half open: a smaller sheet, crossed by sharp creases (ridges and valleys along
      // a few random fold lines), its edges curling.
      let height = 0;
      for (const fold of folds) {
        const distance = fx * fold.nx + fy * fold.ny - fold.offset;
        height += fold.depth * Math.exp(-Math.abs(distance) * 9) * Math.sign(fold.depth);
      }
      const edge = Math.max(Math.abs(u - 0.5), Math.abs(v - 0.5)) * 2;
      height += 0.06 * edge * edge;
      const jitter = 0.025;
      creased.set(
        [
          fx * 0.66 + (noise(u * 9 + 3, v * 9) - 0.5) * jitter,
          fy * 0.66 + (noise(u * 9, v * 9 + 5) - 0.5) * jitter,
          height,
        ],
        i * 3,
      );

      // The middle opens first, the corners last, a little unevenly.
      const fromMiddle = Math.hypot(u - 0.5, v - 0.5) / Math.SQRT1_2;
      delay[i] = Math.min(MAX_DELAY, MAX_DELAY * (0.75 * fromMiddle + 0.25 * noise(u * 5, v * 5)));
    }
  }

  const triangles = new Uint16Array(columns * rows * 6);
  let t = 0;
  for (let row = 0; row < rows; row++) {
    for (let column = 0; column < columns; column++) {
      const a = row * stride + column;
      const b = a + stride;
      triangles.set([a, b, a + 1, a + 1, b, b + 1], t);
      t += 6;
    }
  }
  return { columns, rows, aspect, stride, uv, flat, ball, creased, delay, triangles };
}

/** Eases in and out (0 → 1). */
export function smooth(t: number): number {
  const x = Math.min(1, Math.max(0, t));
  return x * x * (3 - 2 * x);
}

/**
 * Where every point is when the sheet is `open` of the way open (0: a ball, 1: flat),
 * written into `out` (three numbers per point), turned by `spin` (radians about the
 * vertical, then about the horizontal; see unfoldSpin).
 */
export function posePaper(
  mesh: PaperMesh,
  open: number,
  spin: { readonly y: number; readonly x: number },
  out: Float32Array,
): Float32Array {
  const count = mesh.delay.length;
  const cy = Math.cos(spin.y);
  const sy = Math.sin(spin.y);
  const cx = Math.cos(spin.x);
  const sx = Math.sin(spin.x);
  for (let i = 0; i < count; i++) {
    const p = Math.min(1, Math.max(0, (open - (mesh.delay[i] ?? 0)) / (1 - MAX_DELAY)));
    const j = i * 3;
    let x: number;
    let y: number;
    let z: number;
    if (p < 0.5) {
      const k = smooth(p * 2);
      x = lerp(mesh.ball[j] ?? 0, mesh.creased[j] ?? 0, k);
      y = lerp(mesh.ball[j + 1] ?? 0, mesh.creased[j + 1] ?? 0, k);
      z = lerp(mesh.ball[j + 2] ?? 0, mesh.creased[j + 2] ?? 0, k);
    } else {
      const k = smooth((p - 0.5) * 2);
      x = lerp(mesh.creased[j] ?? 0, mesh.flat[j] ?? 0, k);
      y = lerp(mesh.creased[j + 1] ?? 0, mesh.flat[j + 1] ?? 0, k);
      z = lerp(mesh.creased[j + 2] ?? 0, mesh.flat[j + 2] ?? 0, k);
    }
    // Turn it: about the vertical axis, then the horizontal one.
    const x1 = x * cy + z * sy;
    const z1 = -x * sy + z * cy;
    const y2 = y * cx - z1 * sx;
    const z2 = y * sx + z1 * cx;
    out[j] = x1;
    out[j + 1] = y2;
    out[j + 2] = z2;
  }
  return out;
}

/**
 * How bright each triangle is (one number per triangle) for the points in `positions`:
 * lit from the upper left, so creases and facets show; `contrast` 0 makes it evenly
 * lit (flat paper), about 0.7 deeply creased. Either side of the paper is lit alike.
 */
export function shadeTriangles(
  mesh: PaperMesh,
  positions: Float32Array,
  contrast: number,
  out: Float32Array,
): Float32Array {
  const tris = mesh.triangles;
  for (let t = 0; t < tris.length / 3; t++) {
    const a = (tris[t * 3] ?? 0) * 3;
    const b = (tris[t * 3 + 1] ?? 0) * 3;
    const c = (tris[t * 3 + 2] ?? 0) * 3;
    const ux = (positions[b] ?? 0) - (positions[a] ?? 0);
    const uy = (positions[b + 1] ?? 0) - (positions[a + 1] ?? 0);
    const uz = (positions[b + 2] ?? 0) - (positions[a + 2] ?? 0);
    const vx = (positions[c] ?? 0) - (positions[a] ?? 0);
    const vy = (positions[c + 1] ?? 0) - (positions[a + 1] ?? 0);
    const vz = (positions[c + 2] ?? 0) - (positions[a + 2] ?? 0);
    // y goes down, so this cross product points toward the viewer for a flat, front-facing sheet.
    let nx = -(uy * vz - uz * vy);
    let ny = -(uz * vx - ux * vz);
    let nz = -(ux * vy - uy * vx);
    const length = Math.hypot(nx, ny, nz) || 1;
    nx /= length;
    ny /= length;
    nz /= length;
    if (nz < 0) {
      nx = -nx;
      ny = -ny;
      nz = -nz;
    }
    const facing = (nx * LIGHT[0] + ny * LIGHT[1] + nz * LIGHT[2]) / LIGHT[2];
    out[t] = Math.min(1.1, Math.max(0.3, 1 - contrast * (1 - facing)));
  }
  return out;
}

/**
 * How the ball turns: it tumbles while it rises and floats (`seconds` since then), and
 * once it starts to open (`open` > 0, having tumbled for `tumbled` seconds) it turns the
 * shortest way round to face the front, so the writing never ends up backwards.
 */
export function unfoldSpin(
  seconds: number,
  open: number,
  tumbled: number,
): { readonly y: number; readonly x: number } {
  const tumble = (s: number): { y: number; x: number } => ({
    y: s * 2.4,
    x: 0.45 * Math.sin(s * 1.7),
  });
  if (open <= 0) return tumble(seconds);
  const from = tumble(tumbled);
  const facing = Math.round(from.y / (Math.PI * 2)) * Math.PI * 2;
  const k = smooth(open * 1.3);
  return { y: lerp(from.y, facing, k), x: from.x * (1 - k) };
}

/** How deeply creased it looks at `open` (for shadeTriangles). */
export function creaseContrast(open: number): number {
  return 0.75 * Math.pow(1 - smooth(open), 0.8);
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function normalize(vector: readonly [number, number, number]): readonly [number, number, number] {
  const length = Math.hypot(...vector);
  return [vector[0] / length, vector[1] / length, vector[2] / length];
}

/** Smooth random values between 0 and 1 over the plane (the same for the same seed). */
function valueNoise(seed: number): (x: number, y: number) => number {
  const hash = (x: number, y: number): number => {
    let h = (x * 374761393 + y * 668265263 + seed * 1442695041) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967295;
  };
  return (x, y) => {
    const x0 = Math.floor(x);
    const y0 = Math.floor(y);
    const tx = smooth(x - x0);
    const ty = smooth(y - y0);
    const top = lerp(hash(x0, y0), hash(x0 + 1, y0), tx);
    const bottom = lerp(hash(x0, y0 + 1), hash(x0 + 1, y0 + 1), tx);
    return lerp(top, bottom, ty);
  };
}

interface Fold {
  readonly nx: number;
  readonly ny: number;
  readonly offset: number;
  readonly depth: number;
}

/** A few random straight folds across the sheet, alternately ridges and valleys. */
function foldLines(seed: number, count: number): Fold[] {
  let state = seed * 9301 + 49297;
  const random = (): number => {
    state = (state * 9301 + 49297) % 233280;
    return state / 233280;
  };
  return Array.from({ length: count }, (_, i) => {
    const angle = random() * Math.PI;
    return {
      nx: Math.cos(angle),
      ny: Math.sin(angle),
      offset: (random() - 0.5) * 0.7,
      depth: (0.025 + random() * 0.035) * (i % 2 === 0 ? 1 : -1),
    };
  });
}
