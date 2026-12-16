import { pointerButton } from '../dom';

/**
 * The small menu button in the top-right corner, for mouse and touch (keyboard players
 * press Escape). Hidden while dialogue or photos are open.
 */
export class PauseButton {
  private readonly button: HTMLButtonElement;

  constructor(layer: HTMLElement, onPress: () => void) {
    this.button = pointerButton('pause-button pixel-plate', 'Menu', onPress);
    layer.append(this.button);
  }

  setVisible(visible: boolean): void {
    if (this.button.hidden === !visible) return;
    this.button.hidden = !visible;
  }

  destroy(): void {
    this.button.remove();
  }
}
