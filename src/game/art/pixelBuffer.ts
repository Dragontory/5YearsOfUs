import type { PixelGrid } from './pixelGrid';

/**
 * A small in-memory raster for procedurally painted pixel art (trees, rocks, UI icons).
 * Pure data, so shapes can be unit-tested and then drawn onto any canvas.
 */
export class PixelBuffer {
  readonly width: number;
  readonly height: number;
  private readonly pixels: (string | null)[];

  constructor(width: number, height: number) {
    this.width = width;
    this.height = height;
    this.pixels = new Array<string | null>(width * height).fill(null);
  }

  get(x: number, y: number): string | null {
    return this.inBounds(x, y) ? (this.pixels[y * this.width + x] ?? null) : null;
  }

  set(x: number, y: number, color: string | null): void {
    if (this.inBounds(x, y)) {
      this.pixels[y * this.width + x] = color;
    }
  }

  isOpaque(x: number, y: number): boolean {
    return this.get(x, y) !== null;
  }

  fillRect(x: number, y: number, width: number, height: number, color: string): void {
    for (let py = y; py < y + height; py++) {
      for (let px = x; px < x + width; px++) {
        this.set(px, py, color);
      }
    }
  }

  /**
   * Fills an ellipse centered on (cx, cy). `colorAt` can vary the color per pixel
   * (for shading); return null to skip a pixel.
   */
  fillEllipse(
    cx: number,
    cy: number,
    rx: number,
    ry: number,
    colorAt: string | ((x: number, y: number) => string | null),
  ): void {
    for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) {
      for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
        const nx = (x + 0.5 - cx) / rx;
        const ny = (y + 0.5 - cy) / ry;
        if (nx * nx + ny * ny <= 1) {
          const color = typeof colorAt === 'string' ? colorAt : colorAt(x, y);
          if (color !== null) {
            this.set(x, y, color);
          }
        }
      }
    }
  }

  stamp(grid: PixelGrid, offsetX: number, offsetY: number): void {
    for (const { x, y, color } of grid.pixels) {
      this.set(offsetX + x, offsetY + y, color);
    }
  }

  /** Adds a 1px outline around every opaque shape (4-neighbour, the classic look). */
  outline(color: string): void {
    const edge: Array<[number, number]> = [];
    for (let y = 0; y < this.height; y++) {
      for (let x = 0; x < this.width; x++) {
        if (
          !this.isOpaque(x, y) &&
          (this.isOpaque(x - 1, y) ||
            this.isOpaque(x + 1, y) ||
            this.isOpaque(x, y - 1) ||
            this.isOpaque(x, y + 1))
        ) {
          edge.push([x, y]);
        }
      }
    }
    for (const [x, y] of edge) {
      this.set(x, y, color);
    }
  }

  /**
   * Draws the art onto a canvas, over what is there. Hex-colored art (nearly all of it)
   * goes in one copy: a canvas drawn pixel by pixel takes thousands of drawing calls, and
   * a phone's graphics chip has to work through every one before the picture can be
   * shown. Art with other colors (CSS functions) is drawn pixel by pixel.
   */
  draw(ctx: CanvasRenderingContext2D, offsetX = 0, offsetY = 0): void {
    const bytes = typeof document === 'undefined' ? null : this.hexRgba();
    const scratch = bytes ? document.createElement('canvas') : null;
    const scratchContext = scratch?.getContext('2d');
    if (bytes && scratch && scratchContext && this.width > 0 && this.height > 0) {
      scratch.width = this.width;
      scratch.height = this.height;
      scratchContext.putImageData(new ImageData(bytes, this.width, this.height), 0, 0);
      ctx.drawImage(scratch, offsetX, offsetY);
      return;
    }
    for (let y = 0; y < this.height; y++) {
      for (let x = 0; x < this.width; x++) {
        const color = this.get(x, y);
        if (color !== null) {
          ctx.fillStyle = color;
          ctx.fillRect(offsetX + x, offsetY + y, 1, 1);
        }
      }
    }
  }

  /**
   * The pixels as RGBA bytes, for copying onto a fresh canvas in one go (much faster than
   * draw() for large art). Colors are "#rgb", "#rrggbb" or "#rrggbbaa"; anything else
   * becomes transparent, so use draw() for art with CSS color functions.
   */
  toRgba(): Uint8ClampedArray<ArrayBuffer> {
    return this.rgba().bytes;
  }

  /** The pixels as RGBA bytes, or null if any color isn't a hex color. */
  hexRgba(): Uint8ClampedArray<ArrayBuffer> | null {
    const { bytes, allHex } = this.rgba();
    return allHex ? bytes : null;
  }

  private rgba(): { bytes: Uint8ClampedArray<ArrayBuffer>; allHex: boolean } {
    const bytes = new Uint8ClampedArray(new ArrayBuffer(this.width * this.height * 4));
    const cache = new Map<string, readonly number[] | null>();
    let allHex = true;
    this.pixels.forEach((color, index) => {
      if (color === null) return;
      let rgba = cache.get(color);
      if (rgba === undefined) {
        rgba = parseHexColor(color);
        cache.set(color, rgba);
      }
      if (rgba) bytes.set(rgba, index * 4);
      else allHex = false;
    });
    return { bytes, allHex };
  }

  private inBounds(x: number, y: number): boolean {
    return x >= 0 && y >= 0 && x < this.width && y < this.height;
  }
}

/** "#rgb", "#rrggbb" or "#rrggbbaa" as [r, g, b, a]; null for anything else. */
export function parseHexColor(color: string): readonly number[] | null {
  const hex = /^#([0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i.exec(color)?.[1];
  if (!hex) return null;
  const full = hex.length === 3 ? [...hex].map((digit) => digit + digit).join('') : hex;
  const bytes = full.match(/../g)?.map((pair) => parseInt(pair, 16)) ?? [];
  return bytes.length === 3 ? [...bytes, 255] : bytes;
}
