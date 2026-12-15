import '@fontsource/jersey-10/400.css';
import './styles/main.css';
import { GAME_CONFIG } from './game/config/gameConfig';
import { createGame } from './game/createGame';

function required(id: string): HTMLElement {
  const element = document.getElementById(id);
  if (!element) {
    throw new Error(`index.html must contain an element with id "${id}".`);
  }
  return element;
}

document.title = GAME_CONFIG.title;
const handle = createGame({
  gameRoot: required('game-root'),
  gameFrame: required('game-frame'),
  uiLayer: required('ui-layer'),
  overlayRoot: required('app'),
});

if (import.meta.env.DEV) {
  // Exposed for debugging in the browser console and for automated smoke tests.
  (window as unknown as { __game?: typeof handle }).__game = handle;
  void import('./game/ui/DevOverlay').then(({ DevOverlay }) => new DevOverlay(handle).mount());
}
