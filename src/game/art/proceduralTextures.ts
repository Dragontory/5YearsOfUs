import type * as Phaser from 'phaser';
import { GAME_CONFIG } from '../config/gameConfig';
import { TILESET_IDS, TILESETS, tilesetTextureKey, type TilesetId } from '../maps/tilesets';
import type { IndicatorIcon } from '../interactions/types';
import { GLYPHS, paintExitArrow, paintIndicator, paintSparkle } from './indicatorArt';
import type { PixelBuffer } from './pixelBuffer';
import {
  paintBush,
  paintFence,
  paintMemoryBoard,
  paintRock,
  paintShadow,
  paintSign,
  paintTree,
} from './sandboxObjects';
import { paintSandboxTileset } from './sandboxTileset';
import { TextureKeys } from './textureKeys';

export function indicatorTextureKey(icon: IndicatorIcon): string {
  return `indicator-${icon}`;
}

/** Paints each tileset's tiles side by side, in the order listed in maps/tilesets.ts. */
const TILESET_PAINTERS: Readonly<
  Record<TilesetId, (ctx: CanvasRenderingContext2D, tileSize: number) => void>
> = {
  sandbox: paintSandboxTileset,
};

const INDICATOR_ICONS = Object.keys(GLYPHS) as IndicatorIcon[];

/** Paints every procedurally drawn texture into Phaser's texture manager (idempotent). */
export function createProceduralTextures(textures: Phaser.Textures.TextureManager): void {
  const tile = GAME_CONFIG.tileSize;

  for (const id of TILESET_IDS) {
    const width = tile * TILESETS[id].tiles.length;
    createCanvasTexture(textures, tilesetTextureKey(id), width, tile, (ctx) =>
      TILESET_PAINTERS[id](ctx, tile),
    );
  }

  const buffers: ReadonlyArray<[string, () => PixelBuffer]> = [
    [TextureKeys.Tree, () => paintTree()],
    [TextureKeys.Bush, () => paintBush()],
    [TextureKeys.Rock, () => paintRock()],
    [TextureKeys.Fence, () => paintFence()],
    [TextureKeys.Sign, () => paintSign()],
    [TextureKeys.MemoryBoard, () => paintMemoryBoard()],
    [TextureKeys.Sparkle, () => paintSparkle()],
    [TextureKeys.ExitArrow, () => paintExitArrow()],
    ...INDICATOR_ICONS.map((icon): [string, () => PixelBuffer] => [
      indicatorTextureKey(icon),
      () => paintIndicator(icon),
    ]),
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
