import type * as Phaser from 'phaser';
import { getServices } from '../services';
import { combineDirections } from '../utils/joystick';
import type { DirectionalInput } from '../utils/movement';
import type { TouchControls } from './TouchControls';
import { KeyboardMovementInput } from './KeyboardMovementInput';

/** Movement from every input device at once: keyboard plus the touch joystick. */
export class MovementInput {
  private readonly keyboard: KeyboardMovementInput;
  private readonly touch: TouchControls;

  constructor(scene: Phaser.Scene) {
    this.keyboard = new KeyboardMovementInput(scene);
    this.touch = getServices(scene).touchControls;
  }

  read(): DirectionalInput {
    return combineDirections([this.keyboard.read(), this.touch.read()]);
  }
}
