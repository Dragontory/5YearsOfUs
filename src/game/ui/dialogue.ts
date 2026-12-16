import type { Expression } from '../characters/expressions';
import type { CharacterDefinition } from '../characters/types';
import type { ActionInput } from '../systems/ActionInput';

/** One speaker's text. Long text is split into as many pages as it needs. */
export interface DialogueLine {
  readonly text: string;
  /** Name shown on the name plate; none for narration. */
  readonly speaker?: string;
  /** Portrait to show; none for narration and characters without one. */
  readonly portrait?: { readonly character: CharacterDefinition; readonly expression: Expression };
}

export interface DialogueRequest {
  readonly lines: readonly DialogueLine[];
}

/**
 * Anything that can show dialogue. Interactions only talk to this interface, so the
 * presentation can change without touching them.
 */
export interface DialoguePresenter {
  readonly isOpen: boolean;
  /** Shows the lines in order; resolves once the player closes the dialogue. */
  show(request: DialogueRequest): Promise<void>;
  /** Call every frame before the world reads input, so open dialogue gets presses first. */
  update(actions: ActionInput, deltaMs: number): void;
  /** Characters revealed per second from the next page on (0: whole pages at once). */
  setSpeed(charactersPerSecond: number): void;
  destroy(): void;
}
