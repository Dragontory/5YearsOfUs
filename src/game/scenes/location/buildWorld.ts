import type * as Phaser from 'phaser';
import { GAME_CONFIG } from '../../config/gameConfig';
import type { MapDefinition, MapProp } from '../../maps/mapTypes';
import { PROP_SPECS } from '../../maps/props';
import { tilesetTextureKey } from '../../maps/tilesets';
import { Depth } from '../../systems/depth';
import { OcclusionFader } from '../../systems/OcclusionFader';
import { rectAboveBase, type Point, type Rect } from '../../utils/geometry';

/** A prop as placed in the world. */
export interface PlacedProp {
  readonly prop: MapProp;
  readonly image: Phaser.GameObjects.Image;
  /** Its collision box (also a good interaction footprint), in world pixels. */
  readonly base: Rect;
}

export interface World {
  readonly width: number;
  readonly height: number;
  /** Everything characters bump into. */
  readonly obstacles: Phaser.Physics.Arcade.StaticGroup;
  /** Fades tall props while the player is behind them. */
  readonly occlusion: OcclusionFader;
  readonly props: readonly PlacedProp[];
}

/** Where a character standing on tile (x, y) puts their feet, in world pixels. */
export function feetOnTile(x: number, y: number): Point {
  const tile = GAME_CONFIG.tileSize;
  return { x: (x + 0.5) * tile, y: (y + 1) * tile - 3 };
}

/** Tile rectangle → world-pixel rectangle. */
export function tileRect(area: {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}): Rect {
  const tile = GAME_CONFIG.tileSize;
  return {
    x: area.x * tile,
    y: area.y * tile,
    width: area.width * tile,
    height: area.height * tile,
  };
}

/** Builds a map's ground, props and collision. */
export function buildWorld(scene: Phaser.Scene, map: MapDefinition): World {
  const tile = GAME_CONFIG.tileSize;

  const tilemap = scene.make.tilemap({
    data: map.tiles.map((row) => [...row]),
    tileWidth: tile,
    tileHeight: tile,
  });
  const key = tilesetTextureKey(map.tileset);
  const tileset = tilemap.addTilesetImage(key, key, tile, tile, 0, 0);
  if (!tileset) {
    throw new Error(`Tileset "${map.tileset}" is not available.`);
  }
  tilemap.createLayer(0, tileset, 0, 0)?.setDepth(Depth.Ground);

  // Props stand on the bottom edge of their tile. Their art is purely visual; collision
  // comes from an invisible box at the base, so characters can walk behind the canopy.
  const obstacles = scene.physics.add.staticGroup();
  const occlusion = new OcclusionFader();
  const props: PlacedProp[] = [];
  for (const prop of map.props) {
    const spec = PROP_SPECS[prop.kind];
    const x = (prop.x + 0.5) * tile;
    const y = (prop.y + 1) * tile;
    const image = scene.add.image(x, y, spec.texture).setOrigin(0.5, 1).setDepth(y);
    if (spec.tall) {
      occlusion.add(image);
    }
    if (spec.shadow) {
      scene.add.image(x, y - 2, spec.shadow).setDepth(Depth.Shadows);
    }
    obstacles.add(scene.add.zone(x, y - spec.body.height / 2, spec.body.width, spec.body.height));
    props.push({ prop, image, base: rectAboveBase({ x, y }, spec.body.width, spec.body.height) });
  }

  scene.physics.world.setBounds(0, 0, tilemap.widthInPixels, tilemap.heightInPixels);
  return {
    width: tilemap.widthInPixels,
    height: tilemap.heightInPixels,
    obstacles,
    occlusion,
    props,
  };
}
