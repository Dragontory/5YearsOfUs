import * as Phaser from 'phaser';
import { TextureKeys } from '../art/textureKeys';
import type { CharacterAnimationName } from '../characters/characterAnimations';
import {
  FRAME_HEIGHT,
  FRAME_POSES,
  composeCharacterFrame,
  frameName,
} from '../characters/characterSheet';
import { characterAnimationKey, characterTextureKey } from '../characters/characterTextures';
import type { CharacterDefinition } from '../characters/types';
import { Depth } from '../systems/depth';
import { facingToward, resolveFacing, type Facing } from '../utils/facing';
import type { Rect } from '../utils/geometry';
import type { Vector2Like } from '../utils/movement';

/** Collision box around the feet: top-down games collide at the feet, not the head. */
const FEET_BODY = { width: 10, height: 6 } as const;

export interface CharacterOptions {
  readonly facing?: Facing;
  /** Immovable characters can't be pushed (e.g. a standing NPC). */
  readonly immovable?: boolean;
}

/**
 * A walking character (the player or an NPC): animated sprite, physics body at the
 * feet and a soft ground shadow. Its (x, y) is the point between its feet.
 */
export class Character {
  readonly definition: CharacterDefinition;
  readonly sprite: Phaser.Types.Physics.Arcade.SpriteWithDynamicBody;
  /** Visible height in pixels, from the feet to the top of the hair. */
  readonly height: number;
  private readonly shadow: Phaser.GameObjects.Image;
  private currentFacing: Facing;
  private walking = false;

  constructor(
    scene: Phaser.Scene,
    definition: CharacterDefinition,
    x: number,
    y: number,
    options: CharacterOptions = {},
  ) {
    this.definition = definition;
    this.currentFacing = options.facing ?? 'down';
    this.height = FRAME_HEIGHT - topOpaqueRow(definition);

    this.sprite = scene.physics.add.sprite(
      x,
      y,
      characterTextureKey(definition.id),
      frameName(this.currentFacing, 0),
    );
    this.sprite.setOrigin(0.5, 1);
    this.sprite.body
      .setSize(FEET_BODY.width, FEET_BODY.height, false)
      .setOffset((this.sprite.width - FEET_BODY.width) / 2, FRAME_HEIGHT - FEET_BODY.height);
    this.sprite.setCollideWorldBounds(true);
    this.setImmovable(options.immovable ?? false);

    this.shadow = scene.add.image(x, y, TextureKeys.ShadowCharacter).setDepth(Depth.Shadows);

    this.play('idle', { randomStart: true });
    this.syncVisuals();
  }

  get facing(): Facing {
    return this.currentFacing;
  }

  get isWalking(): boolean {
    return this.walking;
  }

  get x(): number {
    return this.sprite.x;
  }

  /** The point between the feet. */
  get y(): number {
    return this.sprite.y;
  }

  /** The feet collision box, in world pixels. */
  feetArea(): Rect {
    const { x, y, width, height } = this.sprite.body;
    return { x, y, width, height };
  }

  /**
   * Walks in a direction (a unit vector from getMovementVector), or stops when it is
   * zero. Turning mid-stride keeps the walk cycle's phase so steps stay continuous.
   */
  move(direction: Vector2Like, speed: number): void {
    const moving = direction.x !== 0 || direction.y !== 0;
    this.sprite.setVelocity(direction.x * speed, direction.y * speed);

    if (moving) {
      const facing = resolveFacing(direction, this.currentFacing);
      if (!this.walking || facing !== this.currentFacing) {
        const keepPhase = this.walking;
        this.currentFacing = facing;
        this.walking = true;
        this.play('walk', { keepPhase });
      }
    } else if (this.walking) {
      this.walking = false;
      this.play('idle', { randomStart: false });
    }
  }

  stop(): void {
    this.move({ x: 0, y: 0 }, 0);
  }

  face(facing: Facing): void {
    if (facing !== this.currentFacing) {
      this.currentFacing = facing;
      this.play(this.walking ? 'walk' : 'idle', { keepPhase: true });
    }
  }

  /** Turns (without moving) toward a world position. */
  faceToward(x: number, y: number): void {
    this.face(facingToward(x - this.x, y - this.y, this.currentFacing));
  }

  /** Moves straight to a spot (feet position), e.g. stepping back from a closed exit. */
  placeAt(x: number, y: number, facing?: Facing): void {
    this.sprite.body.reset(x, y);
    if (facing) this.face(facing);
  }

  setImmovable(immovable: boolean): void {
    this.sprite.body.setImmovable(immovable);
    this.sprite.body.pushable = !immovable;
  }

  /** Call after physics has moved the sprite (scene POST_UPDATE). */
  syncVisuals(): void {
    this.sprite.setDepth(this.sprite.y);
    this.shadow.setPosition(this.sprite.x, this.sprite.y - 1);
  }

  destroy(): void {
    this.shadow.destroy();
    this.sprite.destroy();
  }

  private play(
    animation: CharacterAnimationName,
    options: { keepPhase?: boolean; randomStart?: boolean },
  ): void {
    const key = characterAnimationKey(this.definition.id, animation, this.currentFacing);
    const current = this.sprite.anims.currentFrame;
    // AnimationFrame.index is 1-based; startFrame is 0-based.
    const startFrame = options.keepPhase && current ? current.index - 1 : 0;
    this.sprite.anims.play({ key, startFrame, randomFrame: options.randomStart ?? false });
  }
}

/** First non-transparent row of a character's standing frame (top of the hair). */
function topOpaqueRow(definition: CharacterDefinition): number {
  const frame = composeCharacterFrame(definition.appearance, 'down', FRAME_POSES[0]!);
  for (let y = 0; y < frame.height; y++) {
    for (let x = 0; x < frame.width; x++) {
      if (frame.isOpaque(x, y)) return y;
    }
  }
  return 0;
}
