import type * as Phaser from 'phaser';
import { FACINGS, type Facing } from '../utils/facing';
import { CHARACTER_ANIMATIONS, type CharacterAnimationName } from './characterAnimations';
import {
  FRAME_HEIGHT,
  FRAME_POSES,
  FRAME_WIDTH,
  SHEET_HEIGHT,
  SHEET_WIDTH,
  frameName,
  paintCharacterSheet,
} from './characterSheet';
import type { CharacterDefinition } from './types';

export function characterTextureKey(characterId: string): string {
  return `character-${characterId}`;
}

export function characterAnimationKey(
  characterId: string,
  animation: CharacterAnimationName,
  facing: Facing,
): string {
  return `${characterId}-${animation}-${facing}`;
}

/**
 * Paints a character's sprite sheet into a texture and registers its animations.
 * Safe to call more than once.
 */
export function registerCharacter(
  textures: Phaser.Textures.TextureManager,
  anims: Phaser.Animations.AnimationManager,
  character: CharacterDefinition,
): void {
  const key = characterTextureKey(character.id);
  if (textures.exists(key)) {
    return;
  }

  const texture = textures.createCanvas(key, SHEET_WIDTH, SHEET_HEIGHT);
  if (!texture) {
    throw new Error(`Could not create the sprite sheet for "${character.id}".`);
  }
  paintCharacterSheet(texture.getContext(), character.appearance);
  texture.refresh();

  FACINGS.forEach((facing, row) => {
    FRAME_POSES.forEach((_pose, column) => {
      texture.add(
        frameName(facing, column),
        0,
        column * FRAME_WIDTH,
        row * FRAME_HEIGHT,
        FRAME_WIDTH,
        FRAME_HEIGHT,
      );
    });
  });

  for (const [name, steps] of Object.entries(CHARACTER_ANIMATIONS)) {
    for (const facing of FACINGS) {
      anims.create({
        key: characterAnimationKey(character.id, name as CharacterAnimationName, facing),
        frames: steps.map((step) => ({
          key,
          frame: frameName(facing, step.column),
          duration: step.duration,
        })),
        repeat: -1,
      });
    }
  }
}
