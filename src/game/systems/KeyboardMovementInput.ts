import * as Phaser from 'phaser';
import type { DirectionalInput } from '../utils/movement';

type Direction = keyof DirectionalInput;

const { KeyCodes } = Phaser.Input.Keyboard;

/** WASD and arrow keys both work; either key of a pair moves the player. */
const BINDINGS: Readonly<Record<Direction, readonly number[]>> = {
  up: [KeyCodes.W, KeyCodes.UP],
  down: [KeyCodes.S, KeyCodes.DOWN],
  left: [KeyCodes.A, KeyCodes.LEFT],
  right: [KeyCodes.D, KeyCodes.RIGHT],
};

/** Reads held movement keys as device-independent directions. */
export class KeyboardMovementInput {
  private readonly keys: Record<Direction, Phaser.Input.Keyboard.Key[]>;

  constructor(scene: Phaser.Scene) {
    const keyboard = scene.input.keyboard;
    // Adding a key also captures it, so arrows don't scroll the page while playing.
    const bind = (direction: Direction): Phaser.Input.Keyboard.Key[] =>
      keyboard ? BINDINGS[direction].map((code) => keyboard.addKey(code)) : [];

    this.keys = { up: bind('up'), down: bind('down'), left: bind('left'), right: bind('right') };
  }

  read(): DirectionalInput {
    const held = (direction: Direction): boolean => this.keys[direction].some((key) => key.isDown);
    return { up: held('up'), down: held('down'), left: held('left'), right: held('right') };
  }
}
