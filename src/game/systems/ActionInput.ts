import * as Phaser from 'phaser';
import type { TouchControls } from './TouchControls';

/** Button-style inputs (as opposed to held movement directions). */
export type ButtonAction = 'interact' | 'cancel' | 'previous' | 'next' | 'zoom';

const { KeyCodes } = Phaser.Input.Keyboard;

const BINDINGS: Readonly<Record<ButtonAction, readonly number[]>> = {
  interact: [KeyCodes.E, KeyCodes.SPACE, KeyCodes.ENTER],
  cancel: [KeyCodes.ESC],
  // Used by menus and the photo viewer; walking reads the same keys separately.
  previous: [KeyCodes.LEFT, KeyCodes.A],
  next: [KeyCodes.RIGHT, KeyCodes.D],
  zoom: [KeyCodes.Z],
};

/**
 * Button presses from the keyboard and the touch interact button.
 *
 * Each press belongs to exactly one frame and can be consumed once, by whichever system
 * gets to it first (the open dialogue before the world). So the press that closes a
 * dialogue can never also start a new interaction, and a press that nothing used is
 * dropped instead of firing late.
 */
export class ActionInput {
  private readonly queued = new Set<ButtonAction>();
  private current = new Set<ButtonAction>();
  private readonly unsubscribeTouch: () => void;

  constructor(scene: Phaser.Scene, touch: TouchControls) {
    const keyboard = scene.input.keyboard;
    if (keyboard) {
      for (const action of Object.keys(BINDINGS) as ButtonAction[]) {
        for (const code of BINDINGS[action]) {
          // Keys only emit DOWN once per press (holding doesn't repeat). Adding a key
          // also captures it, so Space doesn't scroll the page.
          keyboard
            .addKey(code)
            .on(Phaser.Input.Keyboard.Events.DOWN, () => this.queued.add(action));
        }
      }
    }
    this.unsubscribeTouch = touch.onInteract(() => this.queued.add('interact'));
  }

  /** Call once at the start of every frame. */
  update(): void {
    this.current = new Set(this.queued);
    this.queued.clear();
  }

  /** True if the action was pressed this frame and nothing has used the press yet. */
  consume(action: ButtonAction): boolean {
    return this.current.delete(action);
  }

  destroy(): void {
    this.unsubscribeTouch();
  }
}
