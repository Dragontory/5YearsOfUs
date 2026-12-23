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
import { playSound } from '../audio/soundBoard';

/** Animal spotting: records the animal and shows the card. */
export interface SpottingPresenter {
  spot(action: Extract<InteractionAction, { type: 'spot' }>): void;
}

/** A `fireworks` interaction step. */
export type FireworksAction = Extract<InteractionAction, { readonly type: 'fireworks' }>;

/** Plays the fireworks; resolves when the show (and its words) are over. */
export interface FireworksPresenter {
  play(action: FireworksAction): Promise<void>;
}

/** A `sit` interaction step. */
export type SitAction = Extract<InteractionAction, { readonly type: 'sit' }>;

/** Sits the two of them down to watch the view; resolves once they are up again. */
export interface SitPresenter {
  play(action: SitAction): Promise<void>;
}

/** A `gallery` interaction step. */
export type GalleryAction = Extract<InteractionAction, { readonly type: 'gallery' }>;

/** Shows a grid of photos to pick from; resolves once the gallery is closed. */
export interface GalleryPresenter {
  show(action: GalleryAction): Promise<void>;
}

/** A `light-the-way` interaction step. */
export type WayAction = Extract<InteractionAction, { readonly type: 'light-the-way' }>;

/** Lights the lanterns along the way on; resolves once the camera is back with her. */
export interface WayPresenter {
  play(action: WayAction): Promise<void>;
}

/** A `memories` interaction step. */
export type MemoriesAction = Extract<InteractionAction, { readonly type: 'memories' }>;

/** Shows the memories found in a chapter; resolves once they are closed. */
export interface MemoriesPresenter {
  show(action: MemoriesAction): Promise<void>;
}

/** Plays the ending (or offers it again); resolves once it is over. */
export interface EndingPresenter {
  offer(): Promise<void>;
}

/** Plays the secret ending (or opens the book again); resolves once it is over. */
export interface SecretEndingPresenter {
  play(): Promise<void>;
}

/** A `telescope` interaction step. */
export type TelescopeAction = Extract<InteractionAction, { readonly type: 'telescope' }>;

/** Shows the view through a telescope; resolves once it is closed. */
export interface TelescopePresenter {
  show(action: TelescopeAction): Promise<void>;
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
    /** Plays the fireworks; without it, fireworks steps show only their words. */
    readonly fireworks?: FireworksPresenter;
    /** Sits them down together; without it, sit steps show only their words. */
    readonly sitting?: SitPresenter;
    /** Shows galleries; without it, a gallery's photos show one after another. */
    readonly gallery?: GalleryPresenter;
    /** Lights the way on; without it, those steps show only their words. */
    readonly way?: WayPresenter;
    /** Shows a chapter's memories; without it, those steps are skipped. */
    readonly memories?: MemoriesPresenter;
    /** Plays the ending; without it, those steps are skipped. */
    readonly ending?: EndingPresenter;
    /** Plays the secret ending; without it, those steps are skipped. */
    readonly secretEnding?: SecretEndingPresenter;
    /** Shows the view through a telescope; without it, only its caption. */
    readonly telescope?: TelescopePresenter;
  },
  /** Characters by id, to show speakers' names and portraits. */
  characters: Readonly<Record<string, CharacterDefinition>>,
): ActionHandlers<InteractionAction, InteractionContext> {
  const {
    dialogue,
    photos,
    minigame,
    companion,
    spotting,
    fireworks,
    sitting,
    gallery,
    way,
    memories,
    ending,
    secretEnding,
    telescope,
  } = presenters;
  const words = (action: FireworksAction | SitAction | WayAction): Promise<void> | undefined =>
    action.pages.length > 0
      ? dialogue.show({ lines: toDialogueLines({ ...action, type: 'dialogue' }, characters) })
      : undefined;
  return {
    dialogue: (action) => dialogue.show({ lines: toDialogueLines(action, characters) }),
    photos: (action) => photos.show(action),
    minigame: (action) => minigame?.play(action),
    companion: (action) => companion?.setFollowing(action.action === 'follow'),
    walk: (action) => companion?.walk(action),
    spot: (action) => spotting?.spot(action),
    fireworks: (action) => (fireworks ? fireworks.play(action) : words(action)),
    sit: (action) => (sitting ? sitting.play(action) : words(action)),
    gallery: (action) =>
      gallery
        ? gallery.show(action)
        : photos.show({
            ...(action.title !== undefined ? { title: action.title } : {}),
            photos: action.photos,
          }),
    'light-the-way': (action) => (way ? way.play(action) : words(action)),
    memories: (action) => memories?.show(action),
    ending: () => ending?.offer(),
    'secret-ending': () => secretEnding?.play(),
    telescope: (action) =>
      telescope
        ? telescope.show(action)
        : action.caption !== undefined
          ? dialogue.show({ lines: [{ text: action.caption }] })
          : undefined,
    effect: (action, { scene, interactable }) => {
      switch (action.effect) {
        case 'shake':
          return interactable.visual ? shake(scene, interactable.visual) : undefined;
        case 'sparkle':
          sparkle(scene, interactable.area());
          playSound('sparkle');
          return undefined;
      }
    },
  };
}
