import { getServices } from '../../services';
import * as Phaser from 'phaser';
import { TextureKeys } from '../../art/textureKeys';
import { GAME_CONFIG } from '../../config/gameConfig';
import { propBody, solidTileRects } from '../../maps/collision';
import { paintMapTerrain } from '../../art/terrain';
import { DECAL_SPECS, decalTextureKey } from '../../maps/decals';
import type { GlowSpot } from '../../maps/glow';
import type { MapDefinition, MapProp } from '../../maps/mapTypes';
import { PROP_SPECS, propWidth } from '../../maps/props';
import { propTexture } from '../../art/proceduralTextures';
import { tilesetTextureKey } from '../../maps/tilesets';
import { Depth } from '../../systems/depth';
import { OcclusionFader } from '../../systems/OcclusionFader';
import type { Rect } from '../../utils/geometry';

/** A prop as placed in the world. */
export interface PlacedProp {
  readonly prop: MapProp;
  readonly image: Phaser.GameObjects.Image;
  /** Its collision box (also a good interaction footprint), in world pixels. */
  readonly base: Rect;
}

/** A lantern's glow in the world: where, how big, what color (see maps/glow.ts). */
export interface GlowLight {
  readonly x: number;
  readonly y: number;
  readonly rx: number;
  readonly ry: number;
  readonly color: number;
  readonly strength: number;
  /** A light along the way on (see PropSpec.way): which one, in map order; dark until lit. */
  readonly way?: number;
}

export interface World {
  readonly width: number;
  readonly height: number;
  /** Everything characters bump into: solid tiles and solid props. */
  readonly obstacles: Phaser.Physics.Arcade.StaticGroup;
  /** Fades tall props while the player is behind them. */
  readonly occlusion: OcclusionFader;
  readonly props: readonly PlacedProp[];
  /** Breathing lamp light and drifting dust; still when motion is reduced. */
  readonly ambience: Ambience;
  /** Lanterns that glow at night. */
  readonly glows: readonly GlowLight[];
  /** Pictures laid flat on the ground (court lines, rugs), for the area map's picture. */
  readonly groundDecals: readonly Phaser.GameObjects.Image[];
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

/** Builds a map's ground, decals, props and collision. */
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
  // Paths, water and woods: one picture with natural edges over their tiles.
  addTerrain(scene, map);

  // Walls: one invisible body per run of solid tiles.
  const obstacles = scene.physics.add.staticGroup();
  for (const rect of solidTileRects(map)) {
    const area = tileRect(rect);
    obstacles.add(
      scene.add.zone(area.x + area.width / 2, area.y + area.height / 2, area.width, area.height),
    );
  }

  const ambience = new Ambience(scene);
  const glows: GlowLight[] = [];
  const glowAt = (
    spots: readonly GlowSpot[] | undefined,
    x: number,
    y: number,
    flip = false,
    way?: number,
  ): void => {
    for (const spot of spots ?? []) {
      glows.push({
        x: x + (flip ? -spot.x : spot.x),
        y: y + spot.y,
        rx: spot.rx,
        ry: spot.ry,
        color: spot.color,
        strength: spot.strength ?? 0.8,
        ...(way !== undefined ? { way } : {}),
      });
    }
  };
  const groundDecals: Phaser.GameObjects.Image[] = [];
  map.decals.forEach((decal, index) => {
    const spec = DECAL_SPECS[decal.kind];
    glowAt(
      spec.glow,
      decal.x * tile + (spec.offset?.x ?? 0),
      decal.y * tile + (spec.offset?.y ?? 0),
    );
    const image = scene.add
      .image(
        decal.x * tile + (spec.offset?.x ?? 0),
        decal.y * tile + (spec.offset?.y ?? 0),
        decalTextureKey(decal.kind),
      )
      .setOrigin(0, 0)
      // Above the floor and its shadows, or above everything standing in the room.
      .setDepth(spec.layer === 'ground' ? Depth.Shadows - 1 : Depth.Overhead - 10);
    if (spec.additive) image.setBlendMode(Phaser.BlendModes.ADD);
    else if (spec.layer === 'ground') groundDecals.push(image);
    if (spec.ambience) ambience.add(image, spec.ambience, index);
  });

  // Props stand on the bottom edge of their footprint. Their art is purely visual;
  // collision comes from an invisible box at the base, so characters can walk behind
  // the tall part. Wall hangings are lifted onto the wall's face and never collide.
  const occlusion = new OcclusionFader();
  const props: PlacedProp[] = [];
  let ways = 0;
  for (const prop of map.props) {
    const spec = PROP_SPECS[prop.kind];
    const x = (prop.x + propWidth(prop.kind) / 2) * tile;
    const y = (prop.y + 1) * tile;
    const image = scene.add
      .image(x, y - (spec.lift ?? 0), propTexture(scene.textures, prop))
      .setOrigin(0.5, 1)
      .setFlipX(prop.flip === true)
      .setDepth(y);
    if (spec.tall) {
      occlusion.add(image);
    }
    glowAt(spec.glow, x, y - (spec.lift ?? 0), prop.flip === true, spec.way ? ways++ : undefined);
    if (spec.shadow) {
      scene.add.image(x, y - 2, spec.shadow).setDepth(Depth.Shadows);
    }
    const body = propBody(prop);
    if (spec.solid !== false) {
      obstacles.add(
        scene.add.zone(body.x + body.width / 2, body.y + body.height / 2, body.width, body.height),
      );
    }
    props.push({ prop, image, base: body });
  }

  scene.physics.world.setBounds(0, 0, tilemap.widthInPixels, tilemap.heightInPixels);
  return {
    width: tilemap.widthInPixels,
    height: tilemap.heightInPixels,
    obstacles,
    occlusion,
    props,
    ambience,
    glows,
    groundDecals,
  };
}

/**
 * Small signs of life in a place: lamp light that slowly breathes and dust drifting in
 * daylight. Everything holds still while the player prefers reduced motion.
 */
export class Ambience {
  private readonly scene: Phaser.Scene;
  private readonly tweens: Phaser.Tweens.Tween[] = [];
  private readonly emitters: Phaser.GameObjects.Particles.ParticleEmitter[] = [];
  private reduced = false;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
  }

  add(image: Phaser.GameObjects.Image, kind: 'glow' | 'daylight', index: number): void {
    // Neighbouring lights drift out of step, so the room never pulses as one.
    const phase = (index * 0.37) % 1;
    const duration = kind === 'glow' ? 3400 + (index % 3) * 500 : 5200 + (index % 2) * 900;
    this.tweens.push(
      this.scene.tweens.add({
        targets: image,
        alpha: { from: 1, to: kind === 'glow' ? 0.78 : 0.6 },
        duration,
        ease: 'Sine.easeInOut',
        yoyo: true,
        repeat: -1,
        delay: phase * duration,
      }),
    );
    if (kind === 'daylight') {
      const { x, y, width, height } = image.getBounds();
      this.emitters.push(
        this.scene.add
          .particles(0, 0, TextureKeys.Mote, {
            // Within the shaft's upper part: it slants right as it falls.
            x: { min: x + width * 0.15, max: x + width * 0.6 },
            y: { min: y + 4, max: y + height * 0.7 },
            lifespan: { min: 3200, max: 5200 },
            speedX: { min: 0.5, max: 3 },
            speedY: { min: 0.5, max: 3.5 },
            alpha: { values: [0, 0.9, 0.5, 0] },
            frequency: 520,
            quantity: 1,
            blendMode: Phaser.BlendModes.ADD,
          })
          .setDepth(Depth.Overhead - 9),
      );
    }
    if (this.reduced) this.setReducedMotion(true);
  }

  setReducedMotion(reduced: boolean): void {
    this.reduced = reduced;
    for (const tween of this.tweens) {
      if (reduced) {
        tween.pause();
        for (const target of tween.targets as Phaser.GameObjects.Image[]) target.setAlpha(0.9);
      } else {
        tween.resume();
      }
    }
    for (const emitter of this.emitters) {
      emitter.emitting = !reduced;
      if (reduced) emitter.killAll();
    }
  }
}

/**
 * Paints the map's paths, water and woods (kept while she is here and in the next place,
 * for stepping back) and lays the picture over the tiles.
 */
function addTerrain(scene: Phaser.Scene, map: MapDefinition): void {
  const key = `terrain-${map.id}`;
  getServices(scene).placeTextures.claim(key);
  if (!scene.textures.exists(key)) {
    const image = paintMapTerrain(map);
    if (!image) return;
    const texture = scene.textures.createCanvas(key, image.width, image.height);
    if (!texture) return;
    texture
      .getContext()
      .putImageData(
        new ImageData(new Uint8ClampedArray(image.data), image.width, image.height),
        0,
        0,
      );
    texture.refresh();
  }
  scene.add
    .image(0, 0, key)
    .setOrigin(0, 0)
    .setDepth(Depth.Ground + 1);
}
