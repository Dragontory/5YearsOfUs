import type * as Phaser from 'phaser';
import { TextureKeys } from '../art/placeholderTextures';
import {
  TEMPORARY_PLAYER,
  TEMPORARY_PLAYER_BODY,
  TEMPORARY_PLAYER_FEET_Y,
} from '../art/temporaryPlayer';
import type { Vector2Like } from '../utils/movement';

/**
 * TEMPORARY playable sprite for Iteration 1: a single static frame with a physics body
 * at its feet. Replaced by the real character entity in Iteration 2.
 */
export class TemporaryPlayer {
  readonly sprite: Phaser.Types.Physics.Arcade.SpriteWithDynamicBody;

  constructor(scene: Phaser.Scene, x: number, y: number) {
    this.sprite = scene.physics.add.sprite(x, y, TextureKeys.TemporaryPlayer);
    // The sprite's (x, y) is the point between its feet, which is what sorting and
    // interaction checks will care about later.
    this.sprite.setOrigin(0.5, TEMPORARY_PLAYER_FEET_Y / TEMPORARY_PLAYER.height);

    const { width, height, offsetX, offsetY } = TEMPORARY_PLAYER_BODY;
    this.sprite.body.setSize(width, height, false).setOffset(offsetX, offsetY);
    this.sprite.setCollideWorldBounds(true);
  }

  /** @param direction unit vector (or zero) from `getMovementVector` */
  move(direction: Vector2Like, speed: number): void {
    this.sprite.setVelocity(direction.x * speed, direction.y * speed);
  }
}
