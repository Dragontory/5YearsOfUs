/** Flips a text grid horizontally (used for "left" frames and opposite swing poses). */
export function mirrorRows(rows: readonly string[]): string[] {
  return rows.map((row) => [...row].reverse().join(''));
}

/** Duplicates one row, making a part 1 px taller (used to derive taller bodies). */
export function repeatRow(rows: readonly string[], index: number): string[] {
  const row = rows[index];
  if (row === undefined) {
    throw new Error(`Cannot repeat row ${index} of a ${rows.length}-row grid.`);
  }
  return [...rows.slice(0, index + 1), row, ...rows.slice(index + 1)];
}

/** Empty rows, for layers that only start partway down. */
export function blankRows(count: number, width = 16): string[] {
  return Array.from({ length: count }, () => '.'.repeat(width));
}
