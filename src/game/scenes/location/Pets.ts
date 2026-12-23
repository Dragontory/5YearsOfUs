import { playSound } from '../../audio/soundBoard';
import type * as Phaser from 'phaser';
import { KITTEN_FRAME } from '../../art/secretArt';
import { TextureKeys } from '../../art/textureKeys';
import type { MapDefinition, MapPet } from '../../maps/mapTypes';
import type { Facing } from '../../utils/facing';
import type { Point, Rect } from '../../utils/geometry';

const TILE = 16;
/** How far behind her a friendly pet keeps (px), and when it trots to catch up. */
export const FOLLOW_GAP = 16;
const CATCH_UP = 22;
/** Further than this (she went somewhere it couldn't follow), it's just there again. */
const LOST = 220;
const SPEED = 95;
const STEP_MS = 120;
const FACING_BEHIND: Readonly<Record<Facing, Point>> = {
  up: { x: 0, y: 1 },
  down: { x: 0, y: -1 },
  left: { x: 1, y: 0 },
  right: { x: -1, y: 0 },
};

/**
 * Where a pet following her heads for: a little behind her, on the side she came from.
 * Pure, for tests.
 */
export function followPoint(her: Point, facing: Facing): Point {
  const behind = FACING_BEHIND[facing];
  return { x: her.x + behind.x * FOLLOW_GAP, y: her.y + behind.y * (FOLLOW_GAP - 4) };
}

interface Pet {
  readonly spec: MapPet;
  readonly sprite: Phaser.GameObjects.Sprite;
  following: boolean;
  /** ms into its walk cycle, or until its next blink. */
  clock: number;
  blink: number;
}

/**
 * Little animals (the map's `pets`: a kitten in the garden). Each sits where it is,
 * blinking, until she makes friends with it (its interaction), and from then on it
 * follows her about, trotting to catch up and sitting down when she stops. A friend
 * stays a friend: on later visits it follows from the start.
 */
export class Pets {
  private readonly pets: Pet[] = [];
  private reduced = false;

  constructor(scene: Phaser.Scene, map: MapDefinition, isFriend: (interaction: string) => boolean) {
    for (const spec of map.pets) {
      const sprite = scene.add
        .sprite(spec.x * TILE + TILE / 2, spec.y * TILE + TILE - 2, TextureKeys.Kitten, 0)
        .setOrigin(0.5, 1);
      sprite.setDepth(sprite.y);
      this.pets.push({
        spec,
        sprite,
        following: spec.interaction !== undefined && isFriend(spec.interaction),
        clock: 0,
        blink: 1500 + this.pets.length * 900,
      });
    }
  }

  /** Each pet with an interaction, and where to talk to it (for the interaction system). */
  get interactable(): readonly {
    readonly interaction: string;
    readonly area: () => Rect;
    readonly anchor: () => Point;
  }[] {
    return this.pets.flatMap((pet) =>
      pet.spec.interaction === undefined
        ? []
        : [
            {
              interaction: pet.spec.interaction,
              area: () => ({
                x: pet.sprite.x - 7,
                y: pet.sprite.y - 6,
                width: 14,
                height: 8,
              }),
              anchor: () => ({ x: pet.sprite.x, y: pet.sprite.y - KITTEN_FRAME.height - 6 }),
            },
          ],
    );
  }

  /** How many are following her now. */
  get following(): number {
    return this.pets.filter((pet) => pet.following).length;
  }

  /** She has made friends with the pet whose interaction this is: it follows her now. */
  befriend(interaction: string): void {
    for (const pet of this.pets) {
      if (pet.spec.interaction !== interaction) continue;
      if (!pet.following) playSound('kitten');
      pet.following = true;
    }
  }

  setReducedMotion(reduced: boolean): void {
    this.reduced = reduced;
  }

  /** Call every frame with where she is and which way she faces. */
  update(delta: number, her: Point, facing: Facing): void {
    for (const pet of this.pets) {
      const { sprite } = pet;
      let walking = false;
      if (pet.following) {
        const target = followPoint(her, facing);
        const dx = target.x - sprite.x;
        const dy = target.y - sprite.y;
        const distance = Math.hypot(dx, dy);
        const fromHer = Math.hypot(her.x - sprite.x, her.y - sprite.y);
        if (distance > LOST) {
          sprite.setPosition(target.x, target.y);
        } else if (fromHer > CATCH_UP || distance > FOLLOW_GAP) {
          const step = Math.min(distance, (SPEED * Math.min(delta, 50)) / 1000);
          if (step > 0.05) {
            sprite.x += (dx / distance) * step;
            sprite.y += (dy / distance) * step;
            if (Math.abs(dx) > 0.5) sprite.setFlipX(dx > 0);
            walking = true;
          }
        }
      }
      if (walking) {
        pet.clock = (pet.clock + delta) % (STEP_MS * 2);
        sprite.setFrame(this.reduced ? 2 : pet.clock < STEP_MS ? 2 : 3);
      } else {
        pet.blink -= delta;
        if (pet.blink <= 0) pet.blink = 2600 + ((sprite.x * 13) % 1800);
        sprite.setFrame(pet.blink < 160 && !this.reduced ? 1 : 0);
        // Sitting, it looks at her.
        if (Math.abs(her.x - sprite.x) > 3) sprite.setFlipX(her.x > sprite.x);
      }
      sprite.setDepth(sprite.y - 0.5);
    }
  }

  destroy(): void {
    for (const pet of this.pets) pet.sprite.destroy();
    this.pets.length = 0;
  }
}
