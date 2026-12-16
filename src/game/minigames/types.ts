import type { InteractionAction } from '../interactions/types';

/** A `minigame` interaction step. */
export type MinigameAction = Extract<InteractionAction, { readonly type: 'minigame' }>;

/** Plays short games for interactions; resolves once the game is over and put away. */
export interface MinigamePresenter {
  readonly isOpen: boolean;
  play(action: MinigameAction): Promise<void>;
}
