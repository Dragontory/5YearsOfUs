import type { InteractionAction } from '../interactions/types';

/** A `walk` interaction step. */
export type WalkAction = Extract<InteractionAction, { readonly type: 'walk' }>;

/** Carries out what interactions ask of him: coming along, waiting, walking side by side. */
export interface CompanionPresenter {
  /** True while he walks with her. */
  readonly isFollowing: boolean;
  /** He walks with her wherever she goes (true) or waits where he is (false). */
  setFollowing(following: boolean): void;
  /** Walks the two of them along a route while the pages play; resolves at the end. */
  walk(action: WalkAction): Promise<void>;
}
