import type * as Phaser from 'phaser';
import type { CharacterDefinition } from '../characters/types';
import type { CompanionPresenter } from '../companion/types';
import type { Character } from '../entities/Character';
import type { MinigamePresenter } from '../minigames/types';
import type { DialoguePresenter } from '../ui/dialogue';
import type { PhotoPresenter } from '../ui/photos';
import { toDialogueLines } from './dialogueLines';
import { shake, sparkle } from './effects';
import type { Interactable } from './Interactable';
import type { ActionHandlers } from './runActions';
import type { InteractionAction } from './types';

/** Animal spotting: records the animal and shows the card. */
export interface SpottingPresenter {
  spot(action: Extract<InteractionAction, { type: 'spot' }>): void;
}

export interface InteractionContext {
  readonly scene: Phaser.Scene;
  readonly interactable: Interactable;
  readonly player: Character;
}

/** How each kind of interaction step is carried out. */
export function createActionHandlers(
  presenters: {
    readonly dialogue: DialoguePresenter;
    readonly photos: PhotoPresenter;
    /** Plays minigame steps; without one (e.g. in a preview) they are skipped. */
    readonly minigame?: MinigamePresenter;
    /** Him coming along and walking together; without it, those steps are skipped. */
    readonly companion?: CompanionPresenter;
    /** Ticks animals off the spotting card; without it, spot steps are skipped. */
    readonly spotting?: SpottingPresenter;
  },
  /** Characters by id, to show speakers' names and portraits. */
  characters: Readonly<Record<string, CharacterDefinition>>,
): ActionHandlers<InteractionAction, InteractionContext> {
  const { dialogue, photos, minigame, companion, spotting } = presenters;
  return {
    dialogue: (action) => dialogue.show({ lines: toDialogueLines(action, characters) }),
    photos: (action) => photos.show(action),
    minigame: (action) => minigame?.play(action),
    companion: (action) => companion?.setFollowing(action.action === 'follow'),
    walk: (action) => companion?.walk(action),
    spot: (action) => spotting?.spot(action),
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
