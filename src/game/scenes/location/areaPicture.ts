import type * as Phaser from 'phaser';
import { frameName } from '../../characters/characterSheet';
import { characterTextureKey } from '../../characters/characterTextures';
import { GAME_CONFIG } from '../../config/gameConfig';
import type { MapDefinition } from '../../maps/mapTypes';
import { tilesetTextureKey } from '../../maps/tilesets';
import type { World } from './buildWorld';

/**
 * The area map's picture: the place drawn again at full size from the same textures the
 * world uses (its tiles, painted terrain, ground markings and props), without the
 * people, light or weather. Made when the map opens; the map shrinks it to fit.
 */
export function paintAreaPicture(
  scene: Phaser.Scene,
  map: MapDefinition,
  world: World,
): HTMLCanvasElement | null {
  const tile = GAME_CONFIG.tileSize;
  const canvas = document.createElement('canvas');
  canvas.width = map.width * tile;
  canvas.height = map.height * tile;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.imageSmoothingEnabled = false;

  const tilesetKey = tilesetTextureKey(map.tileset);
  if (scene.textures.exists(tilesetKey)) {
    const source = scene.textures.get(tilesetKey).getSourceImage() as CanvasImageSource & {
      readonly width: number;
    };
    const columns = Math.max(1, Math.floor(source.width / tile));
    map.tiles.forEach((row, y) => {
      row.forEach((index, x) => {
        if (index < 0) return;
        const sx = (index % columns) * tile;
        const sy = Math.floor(index / columns) * tile;
        ctx.drawImage(source, sx, sy, tile, tile, x * tile, y * tile, tile, tile);
      });
    });
  }

  const terrainKey = `terrain-${map.id}`;
  if (scene.textures.exists(terrainKey)) {
    ctx.drawImage(scene.textures.get(terrainKey).getSourceImage() as CanvasImageSource, 0, 0);
  }

  for (const decal of world.groundDecals) drawImage(ctx, decal);
  const props = world.props.map((placed) => placed.image).sort((a, b) => a.depth - b.depth);
  for (const image of props) drawImage(ctx, image);
  return canvas;
}

/** Draws a world image where it stands (scale 1), mirrored if it is. */
function drawImage(ctx: CanvasRenderingContext2D, image: Phaser.GameObjects.Image): void {
  if (!image.visible) return;
  const frame = image.frame;
  const source = frame.source.image as CanvasImageSource;
  const { cutX, cutY, cutWidth, cutHeight } = frame;
  const left = Math.round(image.x - image.displayOriginX);
  const top = Math.round(image.y - image.displayOriginY);
  if (image.flipX) {
    ctx.save();
    ctx.translate(left + cutWidth, top);
    ctx.scale(-1, 1);
    ctx.drawImage(source, cutX, cutY, cutWidth, cutHeight, 0, 0, cutWidth, cutHeight);
    ctx.restore();
  } else {
    ctx.drawImage(source, cutX, cutY, cutWidth, cutHeight, left, top, cutWidth, cutHeight);
  }
}

/** How many rows of a character's standing frame make the head on the map. */
const HEAD_ROWS = 12;
const heads = new Map<string, string | null>();

/**
 * A character's head (from their standing, facing-down frame), as a picture for the
 * area map's markers. Made once a session.
 */
export function characterHeadUrl(
  textures: Phaser.Textures.TextureManager,
  characterId: string,
): string | null {
  const known = heads.get(characterId);
  if (known !== undefined) return known;
  const key = characterTextureKey(characterId);
  const frameKey = frameName('down', 0);
  if (!textures.exists(key) || !textures.get(key).has(frameKey)) return null;
  const frame = textures.getFrame(key, frameKey);
  const canvas = document.createElement('canvas');
  canvas.width = frame.cutWidth;
  canvas.height = frame.cutHeight;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return null;
  ctx.drawImage(
    frame.source.image as CanvasImageSource,
    frame.cutX,
    frame.cutY,
    frame.cutWidth,
    frame.cutHeight,
    0,
    0,
    frame.cutWidth,
    frame.cutHeight,
  );
  // The head starts at the first row with anything drawn in it (the top of the hair).
  const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
  let top = 0;
  find: for (; top < canvas.height; top++) {
    for (let x = 0; x < canvas.width; x++) {
      if ((pixels[(top * canvas.width + x) * 4 + 3] ?? 0) > 0) break find;
    }
  }
  const head = document.createElement('canvas');
  head.width = canvas.width;
  head.height = HEAD_ROWS;
  head.getContext('2d')?.drawImage(canvas, 0, -top);
  const url = top < canvas.height ? head.toDataURL() : null;
  heads.set(characterId, url);
  return url;
}
