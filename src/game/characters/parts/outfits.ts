import type { BottomStyle, TopStyle, View } from '../types';

/**
 * Clothing details drawn onto the body grids, so every pose and facing gets them:
 * a hoodie's hood, drawstrings and pocket, an open jacket's lapels and inner top,
 * joggers' cuffs and jeans' faded knees. Grids face right in the side view (the
 * left view is mirrored afterwards). Symbols: see palette.ts.
 */

type Grid = string[][];

const toGrid = (rows: readonly string[]): Grid => rows.map((row) => [...row]);
const toRows = (grid: Grid): string[] => grid.map((row) => row.join(''));

function set(grid: Grid, y: number, x: number, symbol: string): void {
  const row = grid[y];
  if (row && x >= 0 && x < row.length) row[x] = symbol;
}

function get(grid: Grid, y: number, x: number): string {
  return grid[y]?.[x] ?? '.';
}

/** Fabric of the top (not outline, skin, arms or hands). */
const isTorso = (symbol: string): boolean => symbol === 't' || symbol === 'T';

/** The outline columns of the neck (row 0 of every torso grid). */
function neck(grid: Grid): { left: number; right: number } {
  const row = grid[0] ?? [];
  return { left: row.indexOf('o'), right: row.lastIndexOf('o') };
}

export function dressTorso(rows: readonly string[], style: TopStyle, view: View): string[] {
  if (style === 'hoodie') return toRows(hoodie(toGrid(rows), view));
  if (style === 'jacket') return toRows(jacket(toGrid(rows), view));
  return [...rows];
}

function hoodie(grid: Grid, view: View): Grid {
  const { left, right } = neck(grid);
  const last = grid.length - 1;
  if (view === 'side') {
    // The hood bunches behind the neck; a drawstring hangs at the front.
    set(grid, 0, left - 1, 'o');
    set(grid, 0, left, 't');
    set(grid, 1, left - 1, 'o');
    set(grid, 1, left, 'T');
    for (const y of [2, 3]) {
      const front = frontmostTorso(grid, y);
      if (front >= 0) set(grid, y, front, 'w');
    }
    return grid;
  }
  if (view === 'back') {
    // The hood lies on the upper back, covering the neck.
    set(grid, 0, left - 1, 'o');
    set(grid, 0, right + 1, 'o');
    for (let x = left; x <= right; x++) set(grid, 0, x, 't');
    for (const y of [1, 2]) {
      for (let x = left; x <= right; x++) set(grid, y, x, x === left || x === right ? 'T' : 't');
    }
    for (let x = left + 1; x < right; x++) set(grid, 3, x, 'T');
    return grid;
  }
  // Front: the hood rises beside the neck, a band across the collar, two drawstrings
  // and the top edge of the front pocket.
  set(grid, 0, left - 1, 'o');
  set(grid, 0, left, 't');
  set(grid, 0, right, 't');
  set(grid, 0, right + 1, 'o');
  for (let x = left; x <= right; x++) set(grid, 1, x, 'T');
  // The fabric smooths over the chest: no muscle shading under a hoodie.
  for (let y = 2; y < last - 2; y++) {
    for (let x = left; x <= right; x++) if (get(grid, y, x) === 'T') set(grid, y, x, 't');
  }
  const wide = right - left >= 5;
  for (const y of [2, 3, 4]) {
    set(grid, y, wide ? left + 1 : left, 'w');
    set(grid, y, wide ? right - 1 : right, 'w');
  }
  const pocket = last - 2;
  const inset = wide ? 1 : 0;
  for (let x = left + inset; x <= right - inset; x++) {
    if (isTorso(get(grid, pocket, x))) set(grid, pocket, x, 'T');
  }
  return grid;
}

function jacket(grid: Grid, view: View): Grid {
  const last = grid.length - 1;
  if (view === 'back') return grid;
  if (view === 'side') {
    // The open front shows a sliver of the top underneath.
    for (let y = 2; y < last - 1; y++) {
      const front = frontmostTorso(grid, y);
      if (front >= 0) set(grid, y, front, y === last - 2 ? 'I' : 'i');
    }
    return grid;
  }
  // Front: the inner top shows down the middle, framed by lapels at the collar.
  const middle = Math.floor(grid[0]!.length / 2);
  for (let y = 1; y < last; y++) {
    const symbol = y >= last - 2 ? 'I' : 'i';
    for (const x of [middle - 1, middle]) if (isTorso(get(grid, y, x))) set(grid, y, x, symbol);
  }
  for (const y of [1, 2]) {
    set(grid, y, middle - 2, 'T');
    set(grid, y, middle + 1, 'T');
  }
  return grid;
}

/** The torso pixel furthest to the front (right) in a side-view row, or −1. */
function frontmostTorso(grid: Grid, y: number): number {
  const row = grid[y] ?? [];
  for (let x = row.length - 1; x >= 0; x--) {
    if (isTorso(row[x] ?? '.')) return x;
  }
  return -1;
}

export function dressLegs(rows: readonly string[], style: BottomStyle): string[] {
  if (style !== 'joggers' && style !== 'jeans') return [...rows];
  const grid = toGrid(rows);
  const width = grid[0]?.length ?? 0;
  const isLeg = (symbol: string): boolean => symbol === 'l' || symbol === 'L';
  const isShoe = (symbol: string): boolean => symbol === 'x' || symbol === 'X';
  for (let x = 0; x < width; x++) {
    if (style === 'joggers') {
      // Cuffs: the band of fabric just above each shoe.
      for (let y = 0; y < grid.length - 1; y++) {
        if (isLeg(get(grid, y, x)) && isShoe(get(grid, y + 1, x))) set(grid, y, x, 'u');
      }
    } else {
      // Faded knees: the top of each lower leg, on its lit side.
      for (let y = 0; y < grid.length; y++) {
        const symbol = get(grid, y, x);
        if (isLeg(symbol)) {
          if (symbol === 'l') set(grid, y, x, 'n');
          break;
        }
      }
    }
  }
  return toRows(grid);
}
