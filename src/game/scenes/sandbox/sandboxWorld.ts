import type * as Phaser from 'phaser';
import { TextureKeys } from '../../art/proceduralTextures';
import { GAME_CONFIG } from '../../config/gameConfig';
import type { SandboxMap, SandboxObject, SandboxObjectKind } from '../../maps/sandboxMap';
import { Depth } from '../../systems/depth';
import { OcclusionFader } from '../../systems/OcclusionFader';
import { rectAboveBase, type Rect } from '../../utils/geometry';

interface ObjectSpec {
  readonly texture: string;
  /** Collision box at the object's base, in pixels. */
  readonly body: { readonly width: number; readonly height: number };
  readonly shadow?: string;
  /** Tall enough to hide a character standing behind it (fades when that happens). */
  readonly tall?: boolean;
}

const OBJECT_SPECS: Readonly<Record<SandboxObjectKind, ObjectSpec>> = {
  tree: {
    texture: TextureKeys.Tree,
    body: { width: 10, height: 6 },
    shadow: TextureKeys.ShadowLarge,
    tall: true,
  },
  bush: {
    texture: TextureKeys.Bush,
    body: { width: 14, height: 7 },
    shadow: TextureKeys.ShadowSmall,
  },
  rock: {
    texture: TextureKeys.Rock,
    body: { width: 14, height: 6 },
    shadow: TextureKeys.ShadowSmall,
  },
  fence: { texture: TextureKeys.Fence, body: { width: 16, height: 5 } },
  sign: {
    texture: TextureKeys.Sign,
    body: { width: 8, height: 4 },
    shadow: TextureKeys.ShadowSmall,
  },
  board: {
    texture: TextureKeys.MemoryBoard,
    body: { width: 12, height: 4 },
    shadow: TextureKeys.ShadowSmall,
  },
};

/** A prop as placed in the world. */
export interface PlacedProp {
  readonly object: SandboxObject;
  readonly image: Phaser.GameObjects.Image;
  /** Its collision box (also a good interaction footprint), in world pixels. */
  readonly base: Rect;
}

export interface SandboxWorld {
  readonly width: number;
  readonly height: number;
  /** Everything characters bump into. */
  readonly obstacles: Phaser.Physics.Arcade.StaticGroup;
  /** Fades tall props while the player is behind them. */
  readonly occlusion: OcclusionFader;
  readonly props: readonly PlacedProp[];
}

/** Builds the sandbox's ground, props and collision from generated map data. */
export function buildSandboxWorld(scene: Phaser.Scene, map: SandboxMap): SandboxWorld {
  const tile = GAME_CONFIG.tileSize;

  const tilemap = scene.make.tilemap({ data: map.tiles, tileWidth: tile, tileHeight: tile });
  const tileset = tilemap.addTilesetImage(
    TextureKeys.SandboxTiles,
    TextureKeys.SandboxTiles,
    tile,
    tile,
    0,
    0,
  );
  if (!tileset) {
    throw new Error('Sandbox tileset failed to load.');
  }
  tilemap.createLayer(0, tileset, 0, 0)?.setDepth(Depth.Ground);

  // Props stand on the bottom edge of their tile. Their art is purely visual; collision
  // comes from an invisible box at the base, so characters can walk behind the canopy.
  const obstacles = scene.physics.add.staticGroup();
  const occlusion = new OcclusionFader();
  const props: PlacedProp[] = [];
  for (const object of map.objects) {
    const spec = OBJECT_SPECS[object.kind];
    const x = (object.tileX + 0.5) * tile;
    const y = (object.tileY + 1) * tile;
    const image = scene.add.image(x, y, spec.texture).setOrigin(0.5, 1).setDepth(y);
    if (spec.tall) {
      occlusion.add(image);
    }
    if (spec.shadow) {
      scene.add.image(x, y - 2, spec.shadow).setDepth(Depth.Shadows);
    }
    obstacles.add(scene.add.zone(x, y - spec.body.height / 2, spec.body.width, spec.body.height));
    props.push({ object, image, base: rectAboveBase({ x, y }, spec.body.width, spec.body.height) });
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
