import type * as Phaser from 'phaser';
import { CHARACTERS } from '../config/characters';
import type { Character } from '../entities/Character';
import type { DialoguePresenter } from '../ui/dialogue';
import { shake, sparkle } from './effects';
import type { Interactable } from './Interactable';
import type { ActionHandlers } from './runActions';
import type { InteractionAction } from './types';

export interface InteractionContext {
  readonly scene: Phaser.Scene;
  readonly interactable: Interactable;
  readonly player: Character;
}

/** How each kind of interaction step is carried out. */
export function createActionHandlers(
  dialogue: DialoguePresenter,
): ActionHandlers<InteractionAction, InteractionContext> {
  return {
    dialogue: (action) =>
      dialogue.show({ speaker: speakerName(action.speaker), pages: action.pages }),
    effect: (action, { scene, interactable }) => {
      switch (action.effect) {
        case 'shake':
          return interactable.visual ? shake(scene, interactable.visual) : undefined;
        case 'sparkle':
          sparkle(scene, interactable.area());
          return undefined;
      }
    },
  };
}

/** A character id becomes that character's configured name; anything else is shown as-is. */
export function speakerName(speaker: string | undefined): string | undefined {
  if (speaker !== undefined && Object.hasOwn(CHARACTERS, speaker)) {
    return CHARACTERS[speaker as keyof typeof CHARACTERS].name;
  }
  return speaker;
}
