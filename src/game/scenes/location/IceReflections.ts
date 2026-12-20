import type * as Phaser from 'phaser';
import { GAME_CONFIG } from '../../config/gameConfig';
import type { Character } from '../../entities/Character';
import { iceTileRects } from '../../maps/ice';
import type { MapDefinition } from '../../maps/mapTypes';
import { Depth } from '../../systems/depth';

/** How strongly the ice mirrors whoever stands on it. */
const REFLECTION = { alpha: 0.2, tint: 0xa8cce8 } as const;

interface Reflection {
  readonly character: Character;
  readonly image: Phaser.GameObjects.Image;
}

/**
 * Faint mirror images of everyone on the ice, upside down beneath their feet and
 * clipped to the ice, so the rink looks freshly polished. Maps without ice have none.
 */
export class IceReflections {
  private readonly scene: Phaser.Scene;
  private readonly shape: Phaser.GameObjects.Graphics | null = null;
  private readonly mask: Phaser.Display.Masks.GeometryMask | null = null;
  private readonly reflections: Reflection[] = [];

  constructor(scene: Phaser.Scene, map: MapDefinition) {
    this.scene = scene;
    const rects = iceTileRects(map);
    if (rects.length === 0) return;
    const tile = GAME_CONFIG.tileSize;
    this.shape = scene.make.graphics({}, false);
    this.shape.fillStyle(0xffffff, 1);
    for (const rect of rects) {
      this.shape.fillRect(rect.x * tile, rect.y * tile, rect.width * tile, rect.height * tile);
    }
    this.mask = this.shape.createGeometryMask();
  }

  /** Mirrors a character while it is on the ice. */
  track(character: Character): void {
    if (!this.mask) return;
    const { sprite } = character;
    const image = this.scene.add
      .image(sprite.x, sprite.y, sprite.texture.key, sprite.frame.name)
      .setOrigin(0.5, 0)
      .setFlipY(true)
      .setAlpha(REFLECTION.alpha)
      .setTint(REFLECTION.tint)
      // On the ice: above its markings, below the shadows of those standing on it.
      .setDepth(Depth.Shadows - 0.5)
      .setMask(this.mask)
      .setVisible(false);
    this.reflections.push({ character, image });
  }

  /** Call after the characters have moved and animated (scene POST_UPDATE). */
  update(): void {
    for (const { character, image } of this.reflections) {
      const { sprite } = character;
      const visible = character.isOnIce && sprite.visible;
      image.setVisible(visible);
      if (!visible) continue;
      image.setFrame(sprite.frame.name);
      image.setPosition(sprite.x, sprite.y);
    }
  }

  destroy(): void {
    for (const { image } of this.reflections) image.destroy();
    this.reflections.length = 0;
    this.mask?.destroy();
    this.shape?.destroy();
  }
}
