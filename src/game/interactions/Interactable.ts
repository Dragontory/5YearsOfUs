import type * as Phaser from 'phaser';
import type { Character } from '../entities/Character';
import type { Facing } from '../utils/facing';
import type { Point, Rect } from '../utils/geometry';
import type { InteractionDefinition } from './types';

/** Something in the world the player can interact with. */
export interface Interactable {
  readonly definition: InteractionDefinition;
  /** Interaction footprint in world pixels; the player must be close to it and facing it. */
  area(): Rect;
  /** Where the floating indicator's tail points (world pixels, just above the object). */
  indicatorAnchor(): Point;
  /** What visual effects such as `shake` animate. */
  readonly visual?: Phaser.GameObjects.Image;
  /** Returning false hides it from targeting (e.g. the character you control). */
  isAvailable?(player: Character): boolean;
  /** Runs as the interaction starts (e.g. an NPC turning to face the player). */
  begin?(player: Character): void;
  /** Runs once the interaction has finished. */
  end?(player: Character): void;
}

/** Pixels between the top of an object and its indicator. */
const INDICATOR_GAP = 2;
/**
 * At most this far above a prop's base (pixels). Over a building taller than this the
 * indicator sits on its front, not above its roof: standing at its doors, the roof can
 * be off the top of the screen.
 */
export const INDICATOR_MAX_RISE = 88;

/** A standing prop (sign, rock, bush…) whose base footprint is its interaction area. */
export function propInteractable(
  definition: InteractionDefinition,
  image: Phaser.GameObjects.Image,
  base: Rect,
): Interactable {
  return {
    definition,
    visual: image,
    area: () => base,
    // Props use a bottom-center origin, so y is their base.
    indicatorAnchor: () => ({
      x: image.x,
      y: image.y - Math.min(image.displayHeight + INDICATOR_GAP, INDICATOR_MAX_RISE),
    }),
  };
}

/** A region of the ground (a flower bed, a pond's edge…). */
export function areaInteractable(
  definition: InteractionDefinition,
  area: Rect,
  anchor: Point,
): Interactable {
  return { definition, area: () => area, indicatorAnchor: () => anchor };
}

/** How long an NPC keeps looking at the player after a conversation. */
const LOOK_BACK_DELAY_MS = 1200;

/**
 * A character the player can talk to. They turn to face the player while talking and
 * turn back to where they were facing a moment afterwards. The player can't talk to
 * the character they are controlling.
 */
export function characterInteractable(
  definition: InteractionDefinition,
  character: Character,
): Interactable {
  let originalFacing: Facing | null = null;
  let lookBack: Phaser.Time.TimerEvent | null = null;

  return {
    definition,
    area: () => character.feetArea(),
    indicatorAnchor: () => ({ x: character.x, y: character.y - character.height - INDICATOR_GAP }),
    isAvailable: (player) => player !== character,
    begin: (player) => {
      lookBack?.remove();
      lookBack = null;
      originalFacing ??= character.facing;
      character.faceToward(player.x, player.y);
    },
    end: () => {
      lookBack = character.sprite.scene.time.delayedCall(LOOK_BACK_DELAY_MS, () => {
        // Skip if the player took control of this character in the meantime, or they
        // have sat down somewhere since (to watch the sunset, facing the sea).
        if (originalFacing && !character.isWalking && !character.seated) {
          character.face(originalFacing);
        }
        originalFacing = null;
        lookBack = null;
      });
    },
  };
}
