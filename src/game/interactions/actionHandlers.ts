import type * as Phaser from 'phaser';
import type { CharacterDefinition } from '../characters/types';
import type { Character } from '../entities/Character';
import type { DialoguePresenter } from '../ui/dialogue';
import type { PhotoPresenter } from '../ui/photos';
import { toDialogueLines } from './dialogueLines';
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
  presenters: { readonly dialogue: DialoguePresenter; readonly photos: PhotoPresenter },
  /** Characters by id, to show speakers' names and portraits. */
  characters: Readonly<Record<string, CharacterDefinition>>,
): ActionHandlers<InteractionAction, InteractionContext> {
  const { dialogue, photos } = presenters;
  return {
    dialogue: (action) => dialogue.show({ lines: toDialogueLines(action, characters) }),
    photos: (action) => photos.show(action),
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
