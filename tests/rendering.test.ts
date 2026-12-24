import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type * as Phaser from 'phaser';
import { PixelBuffer } from '../src/game/art/pixelBuffer';
import { createProceduralTextures } from '../src/game/art/proceduralTextures';
import { paintCharacterSheet } from '../src/game/characters/characterSheet';
import { loadCoreContent } from '../src/game/content/loadContent';
import { publicSource } from './support/publicContent';

/**
 * Drawing the game's pixel art: every painted texture is copied onto its canvas in one
 * go, never pixel by pixel (thousands of drawing calls per picture, which a phone's
 * graphics chip works through before showing the place: seconds on arrival).
 */

/** A pretend 2D context that counts what is drawn on it. */
class CountingContext {
  pixelCalls = 0;
  copies = 0;
  fillStyle = '';
  fillRect(_x: number, _y: number, width: number, height: number): void {
    if (width === 1 && height === 1) this.pixelCalls++;
  }
  putImageData(): void {
    this.copies++;
  }
  drawImage(): void {
    this.copies++;
  }
  createRadialGradient(): { addColorStop(): void } {
    return { addColorStop: () => undefined };
  }
  createLinearGradient(): { addColorStop(): void } {
    return { addColorStop: () => undefined };
  }
}

let contexts: CountingContext[] = [];
const keys = new Map<CountingContext, string>();
const totalCopies = (): number => contexts.reduce((sum, context) => sum + context.copies, 0);

beforeEach(() => {
  contexts = [];
  const newContext = (): CountingContext => {
    const context = new CountingContext();
    contexts.push(context);
    return context;
  };
  vi.stubGlobal('document', {
    createElement: () => ({ width: 0, height: 0, getContext: newContext }),
  });
  vi.stubGlobal(
    'ImageData',
    class {
      readonly data: Uint8ClampedArray;
      readonly width: number;
      readonly height: number;
      constructor(data: Uint8ClampedArray, width: number, height: number) {
        this.data = data;
        this.width = width;
        this.height = height;
      }
    },
  );
});

afterEach(() => {
  vi.unstubAllGlobals();
});

/** Just enough of Phaser's texture manager for the painters. */
function fakeTextures(): Phaser.Textures.TextureManager {
  const made = new Map<string, unknown>();
  return {
    exists: (key: string) => made.has(key),
    get: (key: string) => made.get(key),
    createCanvas: (key: string) => {
      const context = new CountingContext();
      contexts.push(context);
      keys.set(context, key);
      const texture = { getContext: () => context, refresh: () => undefined, add: () => undefined };
      made.set(key, texture);
      return texture;
    },
  } as unknown as Phaser.Textures.TextureManager;
}

describe('drawing pixel art', () => {
  it('copies hex-colored art in one go, keeping what is under its see-through parts', () => {
    const art = new PixelBuffer(3, 2);
    art.fillRect(0, 0, 3, 2, '#ff000080');
    const context = new CountingContext();
    art.draw(context as unknown as CanvasRenderingContext2D, 4, 5);
    expect(context.pixelCalls).toBe(0);
    // drawImage blends the copy over the canvas, as drawing pixel by pixel did.
    expect(context.copies).toBe(1);
    expect(art.hexRgba()).not.toBeNull();
  });

  it('falls back to pixel by pixel for colors written another way', () => {
    const art = new PixelBuffer(2, 1);
    art.set(0, 0, '#fff');
    art.set(1, 0, 'rgb(1, 2, 3)');
    expect(art.hexRgba()).toBeNull();
    const context = new CountingContext();
    art.draw(context as unknown as CanvasRenderingContext2D);
    expect(context.pixelCalls).toBe(2);
    expect(context.copies).toBe(0);
  });

  it('paints every texture of the game without drawing a single pixel on its own', () => {
    createProceduralTextures(fakeTextures());
    expect(totalCopies()).toBeGreaterThan(300);
    // The development sandbox's tileset is the one picture still drawn by hand.
    const slow = contexts
      .filter((context) => context.pixelCalls > 0 && keys.get(context) !== 'tileset-sandbox')
      .map((context) => `${keys.get(context)}: ${context.pixelCalls}`);
    expect(slow).toEqual([]);
  });

  it('paints the characters’ sprite sheets in one copy per frame', async () => {
    const { characters } = await loadCoreContent(publicSource.read, []);
    for (const character of Object.values(characters)) {
      const context = new CountingContext();
      paintCharacterSheet(context as unknown as CanvasRenderingContext2D, character.appearance);
      expect(context.pixelCalls, character.id).toBe(0);
    }
  });
});
