import type * as Phaser from 'phaser';
import { GAME_CONFIG } from '../config/gameConfig';
import { SANDBOX_TILE_COUNT } from '../maps/sandboxMap';
import type { PixelBuffer } from './pixelBuffer';
import { paintBush, paintFence, paintRock, paintShadow, paintTree } from './sandboxObjects';
import { paintSandboxTileset } from './sandboxTileset';

export const TextureKeys = {
  SandboxTiles: 'sandbox-tiles',
  Tree: 'sandbox-tree',
  Bush: 'sandbox-bush',
  Rock: 'sandbox-rock',
  Fence: 'sandbox-fence',
  ShadowCharacter: 'shadow-character',
  ShadowSmall: 'shadow-small',
  ShadowLarge: 'shadow-large',
} as const;

/** Paints every procedurally drawn texture into Phaser's texture manager (idempotent). */
export function createProceduralTextures(textures: Phaser.Textures.TextureManager): void {
  const tile = GAME_CONFIG.tileSize;

  createCanvasTexture(textures, TextureKeys.SandboxTiles, tile * SANDBOX_TILE_COUNT, tile, (ctx) =>
    paintSandboxTileset(ctx, tile),
  );

  const buffers: ReadonlyArray<[string, () => PixelBuffer]> = [
    [TextureKeys.Tree, () => paintTree()],
    [TextureKeys.Bush, () => paintBush()],
    [TextureKeys.Rock, () => paintRock()],
    [TextureKeys.Fence, () => paintFence()],
    [TextureKeys.ShadowCharacter, () => paintShadow(12, 4)],
    [TextureKeys.ShadowSmall, () => paintShadow(14, 4)],
    [TextureKeys.ShadowLarge, () => paintShadow(24, 6)],
  ];
  for (const [key, paint] of buffers) {
    const buffer = paint();
    createCanvasTexture(textures, key, buffer.width, buffer.height, (ctx) => buffer.draw(ctx));
  }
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
    throw new Error(`Could not create texture "${key}".`);
  }
  paint(texture.getContext());
  texture.refresh();
}
