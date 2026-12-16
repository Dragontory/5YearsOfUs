import type { ActionInput } from '../systems/ActionInput';

export interface PhotoItem {
  /**
   * Image path inside `public/` (e.g. "content/photos/beach.jpg"), or a placeholder
   * label in brackets such as "[INSERT PHOTO FROM DISNEYLAND]".
   */
  readonly src: string;
  readonly caption?: string;
  /** Description for screen readers; defaults to the caption. */
  readonly alt?: string;
}

export interface PhotoRequest {
  /** Memory title shown above the photos. */
  readonly title?: string;
  /** Date label, written however you like (e.g. "Summer 2021"). */
  readonly date?: string;
  readonly photos: readonly PhotoItem[];
  /** Which photo to show first (default: the first). */
  readonly start?: number;
}

export interface PhotoPresenter {
  readonly isOpen: boolean;
  /** Shows the photos; resolves once the player closes the viewer. */
  show(request: PhotoRequest): Promise<void>;
  update(actions: ActionInput, deltaMs: number): void;
  destroy(): void;
}
