import type * as Phaser from 'phaser';
import { GAME_CONFIG } from '../config/gameConfig';
import { DECAL_KINDS, decalTextureKey, type DecalKind } from '../maps/decals';
import { propTextureKey, type PropKind } from '../maps/props';
import { TILESET_IDS, TILESETS, tilesetTextureKey, type TilesetId } from '../maps/tilesets';
import { paintCourtLines, paintLightPool, paintLightShaft, paintLooseBalls } from './clubDecals';
import {
  paintBallBasket,
  paintBallMachine,
  paintBanner,
  paintBench,
  paintBenchWithRacket,
  paintChairs,
  paintClock,
  paintCourtSign,
  paintDoorway,
  paintNet,
  paintNoticeBoard,
  paintPhotoFrame,
  paintPlant,
  paintRacketBag,
  paintReceptionDesk,
  paintScoreboard,
  paintTrophyCase,
  paintVendingMachine,
  paintWaterCooler,
  paintWindow,
} from './clubProps';
import { paintClubTileset } from './clubTileset';
import { paintIceGlare, paintRinkMarkings } from './rinkDecals';
import {
  paintBenchWithSkates,
  paintBleachers,
  paintCocoaStand,
  paintLockers,
  paintPhotoSpot,
  paintRentalCounter,
  paintResurfacer,
  paintRinkSign,
  paintSkateAid,
  paintSkateShelves,
  paintSnowflakeBanner,
  paintSnowman,
  paintStringLights,
  paintWinterTree,
  paintWreath,
} from './rinkProps';
import { paintRinkTileset } from './rinkTileset';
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
import { paintBallShadow, paintMote, paintRacket, paintTennisBall } from './tennisArt';
import { paintFloatingHeart } from './titleArt';
import { TextureKeys } from './textureKeys';

export function indicatorTextureKey(icon: IndicatorIcon): string {
  return `indicator-${icon}`;
}

/** Paints each tileset's tiles side by side, in the order listed in maps/tilesets.ts. */
const TILESET_PAINTERS: Readonly<
  Record<TilesetId, (ctx: CanvasRenderingContext2D, tileSize: number) => void>
> = {
  sandbox: paintSandboxTileset,
  club: (ctx, tileSize) => putArt(ctx, paintClubTileset(tileSize)),
  rink: (ctx, tileSize) => putArt(ctx, paintRinkTileset(tileSize)),
};

/** Painted props of the chapter locations, by kind (sandbox props are listed below). */
export const PROP_PAINTERS: Partial<Record<PropKind, () => PixelBuffer>> = {
  net: paintNet,
  bench: paintBench,
  'bench-racket': paintBenchWithRacket,
  'ball-basket': paintBallBasket,
  'ball-machine': paintBallMachine,
  'racket-bag': paintRacketBag,
  'reception-desk': paintReceptionDesk,
  'trophy-case': paintTrophyCase,
  'vending-machine': paintVendingMachine,
  'water-cooler': paintWaterCooler,
  plant: () => paintPlant(),
  chairs: paintChairs,
  doorway: paintDoorway,
  window: paintWindow,
  banner: paintBanner,
  scoreboard: paintScoreboard,
  clock: paintClock,
  'photo-frame': paintPhotoFrame,
  'court-sign': paintCourtSign,
  'notice-board': paintNoticeBoard,
  'rental-counter': paintRentalCounter,
  'skate-shelves': paintSkateShelves,
  'bench-skates': paintBenchWithSkates,
  lockers: paintLockers,
  'winter-tree': paintWinterTree,
  'photo-spot': paintPhotoSpot,
  'cocoa-stand': paintCocoaStand,
  'skate-aid': paintSkateAid,
  resurfacer: paintResurfacer,
  bleachers: paintBleachers,
  snowman: paintSnowman,
  'rink-sign': paintRinkSign,
  'string-lights': paintStringLights,
  'snowflake-banner': paintSnowflakeBanner,
  wreath: paintWreath,
};

export const DECAL_PAINTERS: Readonly<Record<DecalKind, () => PixelBuffer>> = {
  'court-lines': paintCourtLines,
  'loose-balls': paintLooseBalls,
  'light-pool': paintLightPool,
  'light-shaft': paintLightShaft,
  'rink-markings': paintRinkMarkings,
  'ice-glare': paintIceGlare,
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
    [TextureKeys.RacketHer, () => paintRacket('#d9577a', '#b04463')],
    [TextureKeys.RacketHim, () => paintRacket('#3f6f9a', '#2d5275')],
    [TextureKeys.TennisBall, () => paintTennisBall()],
    [TextureKeys.BallShadow, () => paintBallShadow()],
    [TextureKeys.Mote, () => paintMote()],
    [TextureKeys.Heart, () => paintFloatingHeart()],
    ...Object.entries(PROP_PAINTERS).map(([kind, paint]): [string, () => PixelBuffer] => [
      propTextureKey(kind as PropKind),
      paint,
    ]),
    ...DECAL_KINDS.map((kind): [string, () => PixelBuffer] => [
      decalTextureKey(kind),
      DECAL_PAINTERS[kind],
    ]),
  ];
  for (const [key, paint] of buffers) {
    if (textures.exists(key)) continue;
    const buffer = paint();
    createCanvasTexture(textures, key, buffer.width, buffer.height, (ctx) => buffer.draw(ctx));
  }
}

/** Copies hex-colored art onto a canvas in one go (fast for large art such as tilesets). */
function putArt(ctx: CanvasRenderingContext2D, art: PixelBuffer): void {
  ctx.putImageData(new ImageData(art.toRgba(), art.width, art.height), 0, 0);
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
