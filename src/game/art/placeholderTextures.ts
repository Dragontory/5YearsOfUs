import type * as Phaser from 'phaser';
import { GAME_CONFIG } from '../config/gameConfig';
import { SANDBOX_TILE_COUNT } from '../maps/sandboxMap';
import { drawPixelGrid } from './pixelGrid';
import { paintSandboxTileset } from './sandboxTileset';
import { TEMPORARY_PLAYER } from './temporaryPlayer';

export const TextureKeys = {
  SandboxTiles: 'placeholder-sandbox-tiles',
  TemporaryPlayer: 'placeholder-player',
} as const;

/** Paints every placeholder texture into Phaser's texture manager (idempotent). */
export function createPlaceholderTextures(textures: Phaser.Textures.TextureManager): void {
  const tile = GAME_CONFIG.tileSize;

  createCanvasTexture(textures, TextureKeys.SandboxTiles, tile * SANDBOX_TILE_COUNT, tile, (ctx) =>
    paintSandboxTileset(ctx, tile),
  );

  createCanvasTexture(
    textures,
    TextureKeys.TemporaryPlayer,
    TEMPORARY_PLAYER.width,
    TEMPORARY_PLAYER.height,
    (ctx) => drawPixelGrid(ctx, TEMPORARY_PLAYER),
  );
}

function createCanvasTexture(
  textures: Phaser.Textures.TextureManager,
  key: string,
  width: number,
  height: number,
  paint: (ctx: CanvasRenderingContext2D) => void,
): void {
  if (textures.exists(key)) {
    return;
  }
  const texture = textures.createCanvas(key, width, height);
  if (!texture) {
    throw new Error(`Could not create placeholder texture "${key}".`);
  }
  paint(texture.getContext());
  texture.refresh();
}
