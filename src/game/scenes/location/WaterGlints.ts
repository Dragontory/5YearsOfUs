import * as Phaser from 'phaser';
import { TextureKeys } from '../../art/textureKeys';
import { GAME_CONFIG } from '../../config/gameConfig';
import type { MapDefinition } from '../../maps/mapTypes';
import { TILESETS } from '../../maps/tilesets';
import { Depth } from '../../systems/depth';

/** Tiles of still water that catch the light (the sea has its own waves and glints). */
const WATER_TILES = new Set(['water', 'pool']);
/** The most glints at once, a new one this often (ms), and how long each lasts. */
const MAX_GLINTS = 7;
const EVERY_MS = 230;
const LIFE_MS = 1100;

/**
 * Glints of light on ponds and pools: little bright dashes that come and go on open water
 * in view. Fainter at night; none with reduced motion.
 */
export class WaterGlints {
  private readonly scene: Phaser.Scene;
  /** Water tiles with water all round (so glints never land on the bank). */
  private readonly spots: { x: number; y: number }[] = [];
  private readonly reduced: () => boolean;
  private readonly nightness: () => number;
  private live = 0;
  private wait = 0;

  constructor(
    scene: Phaser.Scene,
    map: MapDefinition,
    reduced: () => boolean,
    nightness: () => number,
  ) {
    this.scene = scene;
    this.reduced = reduced;
    this.nightness = nightness;
    const names: readonly string[] = TILESETS[map.tileset].tiles;
    const isWater = (x: number, y: number): boolean => {
      const index = map.tiles[y]?.[x];
      return index !== undefined && WATER_TILES.has(names[index] ?? '');
    };
    for (let y = 0; y < map.height; y++) {
      for (let x = 0; x < map.width; x++) {
        if (isWater(x, y) && isWater(x - 1, y) && isWater(x + 1, y) && isWater(x, y - 1)) {
          if (isWater(x, y + 1)) this.spots.push({ x, y });
        }
      }
    }
  }

  update(deltaMs: number): void {
    if (this.spots.length === 0 || this.reduced()) return;
    this.wait -= deltaMs;
    if (this.wait > 0 || this.live >= MAX_GLINTS) return;
    this.wait = EVERY_MS * (0.6 + Math.random() * 0.8);
    const view = this.scene.cameras.main.worldView;
    const tile = GAME_CONFIG.tileSize;
    for (let attempt = 0; attempt < 12; attempt++) {
      const spot = this.spots[Math.floor(Math.random() * this.spots.length)]!;
      const x = spot.x * tile + 2 + Math.floor(Math.random() * (tile - 6));
      const y = spot.y * tile + 2 + Math.floor(Math.random() * (tile - 4));
      if (!view.contains(x, y)) continue;
      this.glint(x, y);
      return;
    }
  }

  private glint(x: number, y: number): void {
    const peak = 0.85 - 0.5 * this.nightness();
    const image = this.scene.add
      .image(x, y, TextureKeys.WaterGlint)
      .setOrigin(0, 0)
      .setAlpha(0)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setDepth(Depth.Shadows + 2);
    this.live++;
    this.scene.tweens.add({
      targets: image,
      alpha: peak,
      duration: LIFE_MS / 2,
      yoyo: true,
      ease: 'Sine.easeInOut',
      onComplete: () => {
        image.destroy();
        this.live--;
      },
    });
  }
}
