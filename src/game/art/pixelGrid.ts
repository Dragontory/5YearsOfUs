/**
 * Hand-authored pixel art as text: each character in a row is one pixel, and the
 * palette maps characters to CSS colors. `.` is always transparent.
 *
 *   parsePixelGrid(['.k.', 'kkk'], { k: '#2b1d2a' })
 */
export type Palette = Readonly<Record<string, string>>;

export interface Pixel {
  readonly x: number;
  readonly y: number;
  readonly color: string;
}

export interface PixelGrid {
  readonly width: number;
  readonly height: number;
  readonly pixels: readonly Pixel[];
}

export const TRANSPARENT = '.';

export function parsePixelGrid(rows: readonly string[], palette: Palette): PixelGrid {
  const [firstRow] = rows;
  if (firstRow === undefined || firstRow.length === 0) {
    throw new Error('A pixel grid needs at least one non-empty row.');
  }

  const width = firstRow.length;
  const pixels: Pixel[] = [];

  rows.forEach((row, y) => {
    if (row.length !== width) {
      throw new Error(`Pixel grid row ${y} is ${row.length} px wide; expected ${width}.`);
    }
    for (let x = 0; x < row.length; x++) {
      const symbol = row.charAt(x);
      if (symbol === TRANSPARENT) {
        continue;
      }
      const color = palette[symbol];
      if (color === undefined) {
        throw new Error(`Pixel grid row ${y}, column ${x}: no palette color for "${symbol}".`);
      }
      pixels.push({ x, y, color });
    }
  });

  return { width, height: rows.length, pixels };
}

export function drawPixelGrid(
  ctx: CanvasRenderingContext2D,
  grid: PixelGrid,
  offsetX = 0,
  offsetY = 0,
): void {
  for (const { x, y, color } of grid.pixels) {
    ctx.fillStyle = color;
    ctx.fillRect(offsetX + x, offsetY + y, 1, 1);
  }
}
