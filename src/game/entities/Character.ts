import { GAME_CONFIG } from '../config/gameConfig';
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
const FEET_BODY = GAME_CONFIG.feetBody;

/** Faster than this (pixels per second), someone coasting on ice glides rather than stands. */
const GLIDE_SPEED = 14;

type Motion = 'still' | 'stride' | 'glide';

/**
 * Sitting on the ground: halfway down (sitting down or getting up), sitting, or sitting
 * leaning to one side, on the shoulder of whoever sits there.
 */
export type Seat = 'crouch' | 'sit' | 'lean-left' | 'lean-right';

const SEAT_ANIMATIONS: Readonly<Record<Seat, CharacterAnimationName>> = {
  crouch: 'crouch',
  sit: 'sit',
  'lean-left': 'sit-lean-left',
  'lean-right': 'sit-lean-right',
};

/**
 * Holding someone: a hug (facing them, from the side), or holding hands with whoever
 * stands to the left or right of her in the picture (from the front or behind).
 */
export type Embrace = 'hug' | 'hold-left' | 'hold-right';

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
  private onIce = false;
  /** What the legs are doing; picks the animation together with the ground underfoot. */
  private motion: Motion = 'still';
  /** Sitting on the ground, or not. */
  private seat: Seat | null = null;
  /** Holding someone, or not. */
  private holding: Embrace | null = null;
  /** Called as each foot comes down, walking or skating (footsteps). */
  onStep: ((character: Character) => void) | null = null;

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
    this.sprite.on(
      Phaser.Animations.Events.ANIMATION_UPDATE,
      (_animation: Phaser.Animations.Animation, frame: Phaser.Animations.AnimationFrame) => {
        // The 1st and 3rd frames of a walk or skate are the strides.
        if (frame.index % 2 === 1) this.stepped();
      },
    );
  }

  get facing(): Facing {
    return this.currentFacing;
  }

  get isWalking(): boolean {
    return this.walking;
  }

  /** True while standing (or skating) on ice. */
  get isOnIce(): boolean {
    return this.onIce;
  }

  /** How she is sitting, or null when she isn't. */
  get seated(): Seat | null {
    return this.seat;
  }

  /** The current velocity, in pixels per second. */
  get velocity(): Vector2Like {
    return { x: this.sprite.body.velocity.x, y: this.sprite.body.velocity.y };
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
   * `facing` turns her another way than she moves (slipping sideways past a corner).
   */
  move(direction: Vector2Like, speed: number, facing: Vector2Like = direction): void {
    const moving = direction.x !== 0 || direction.y !== 0;
    this.sprite.setVelocity(direction.x * speed, direction.y * speed);
    this.setMotion(moving ? 'stride' : 'still', facing);
  }

  /**
   * Skates with a velocity worked out by the ice physics (pixels per second).
   * `pushing` is the direction she is pushing toward (the keys held), or zero while
   * coasting: pushing strides, coasting glides, and slow coasting comes to rest.
   */
  skate(velocity: Vector2Like, pushing: Vector2Like): void {
    this.sprite.setVelocity(velocity.x, velocity.y);
    const pushes = pushing.x !== 0 || pushing.y !== 0;
    const gliding = Math.hypot(velocity.x, velocity.y) > GLIDE_SPEED;
    this.setMotion(pushes ? 'stride' : gliding ? 'glide' : 'still', pushes ? pushing : velocity);
  }

  stop(): void {
    this.move({ x: 0, y: 0 }, 0);
  }

  /**
   * Sits down where she stands (stopping first), or changes how she sits; null gets up.
   * Walking off gets up too.
   */
  sitDown(seat: Seat | null): void {
    if (seat !== null) this.stop();
    if (seat === this.seat) return;
    this.seat = seat;
    this.play(this.animationName(), { randomStart: false });
  }

  /** Holds someone (stopping first): a hug, or holding hands; null lets go. Walking off lets go. */
  embrace(embrace: Embrace | null): void {
    if (embrace !== null) this.stop();
    if (embrace === this.holding) return;
    this.holding = embrace;
    this.play(this.animationName(), { randomStart: false });
  }

  /** How she is holding someone, or null. */
  get embracing(): Embrace | null {
    return this.holding;
  }

  /**
   * Puts the character exactly on a point of a path it follows (a background skater),
   * animated as if skating there with `velocity`, pushing or gliding.
   */
  followPath(x: number, y: number, velocity: Vector2Like, pushing: Vector2Like): void {
    this.sprite.body.reset(x, y);
    const pushes = pushing.x !== 0 || pushing.y !== 0;
    const gliding = Math.hypot(velocity.x, velocity.y) > GLIDE_SPEED;
    this.setMotion(pushes ? 'stride' : gliding ? 'glide' : 'still', pushes ? pushing : velocity);
  }

  /** Switches between walking and skating animations as the ground changes underfoot. */
  setOnIce(onIce: boolean): void {
    if (onIce === this.onIce) return;
    this.onIce = onIce;
    // Gliding only exists on the ice.
    if (!onIce && this.motion === 'glide') this.motion = 'still';
    this.play(this.animationName(), { keepPhase: true });
  }

  face(facing: Facing): void {
    if (facing !== this.currentFacing) {
      this.currentFacing = facing;
      this.play(this.animationName(), { keepPhase: true });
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

  /** Plays the steps faster or slower than usual (1), to match a slower or faster walk. */
  setPace(rate: number): void {
    this.sprite.anims.timeScale = rate;
  }

  setImmovable(immovable: boolean): void {
    this.sprite.body.setImmovable(immovable);
    this.sprite.body.pushable = !immovable;
  }

  /**
   * Walking with someone: bumps into walls like anyone walking, but nobody can push
   * them out of the way (whoever walks into them stops instead).
   */
  setSteady(): void {
    this.sprite.body.setImmovable(false);
    this.sprite.body.pushable = false;
  }

  /** Fades the character and its shadow (a student going in at a door). */
  setAlpha(alpha: number): void {
    this.sprite.setAlpha(alpha);
    this.shadow.setAlpha(alpha);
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

  private setMotion(motion: Motion, direction: Vector2Like): void {
    const moving = direction.x !== 0 || direction.y !== 0;
    if (moving && (this.seat !== null || this.holding !== null)) {
      this.seat = null;
      this.holding = null;
      this.motion = 'still';
    }
    const facing = moving ? resolveFacing(direction, this.currentFacing) : this.currentFacing;
    if (motion === this.motion && facing === this.currentFacing) return;
    // Turning mid-stride keeps the stride's phase; starting or stopping restarts it.
    const keepPhase = motion === this.motion;
    this.motion = motion;
    this.currentFacing = facing;
    this.walking = motion !== 'still';
    this.play(this.animationName(), { keepPhase, randomStart: false });
  }

  private animationName(): CharacterAnimationName {
    if (this.seat !== null) return SEAT_ANIMATIONS[this.seat];
    if (this.holding !== null) return this.holding;
    if (this.onIce) {
      return this.motion === 'stride'
        ? 'skate'
        : this.motion === 'glide'
          ? 'skate-glide'
          : 'skate-idle';
    }
    return this.motion === 'stride' ? 'walk' : 'idle';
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
    // Setting off: the first stride is heard at once.
    if (!options.keepPhase) this.stepped();
  }

  private stepped(): void {
    if (this.motion !== 'stride' || this.seat !== null || this.holding !== null) return;
    this.onStep?.(this);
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
