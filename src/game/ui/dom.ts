/** Creates an element with a class name (and optional text). */
export function element<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className?: string,
  text?: string,
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

/**
 * A button for pointer input only. Keyboard input goes through the game's own key
 * handling, so these never take focus (which would make Space or Enter press them twice).
 */
export function pointerButton(
  className: string,
  label: string,
  onPress: () => void,
): HTMLButtonElement {
  // tap-target: taps land from a fingertip's distance around it (see main.css).
  const button = element('button', `${className} tap-target`);
  button.type = 'button';
  button.tabIndex = -1;
  button.setAttribute('aria-label', label);
  button.addEventListener('pointerdown', (event) => {
    event.preventDefault();
    event.stopPropagation();
  });
  button.addEventListener('pointerup', (event) => {
    event.stopPropagation();
    onPress();
  });
  return button;
}
