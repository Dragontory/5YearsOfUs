import type { ActionInput } from '../systems/ActionInput';

export interface DialogueRequest {
  /** Display name shown above the text. */
  readonly speaker?: string;
  /** One string per page. */
  readonly pages: readonly string[];
}

/**
 * Anything that can show dialogue. Interactions only talk to this interface, so the
 * temporary panel can be swapped for the real dialogue UI (Iteration 4) without
 * touching them.
 */
export interface DialoguePresenter {
  readonly isOpen: boolean;
  /** Shows the pages one at a time; resolves once the player closes the dialogue. */
  show(request: DialogueRequest): Promise<void>;
  /** Call every frame before the world reads input, so open dialogue gets presses first. */
  update(actions: ActionInput): void;
  destroy(): void;
}
