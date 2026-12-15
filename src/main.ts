import './styles/main.css';
import { GAME_CONFIG } from './game/config/gameConfig';
import { createGame } from './game/createGame';

const app = document.getElementById('app');
const gameRoot = document.getElementById('game-root');
if (!app || !gameRoot) {
  throw new Error('index.html must contain #app and #game-root elements.');
}

document.title = GAME_CONFIG.title;
const handle = createGame(gameRoot, app);

if (import.meta.env.DEV) {
  // Exposed for debugging in the browser console and for automated smoke tests.
  (window as unknown as { __game?: typeof handle }).__game = handle;
  void import('./game/ui/DevOverlay').then(({ DevOverlay }) => new DevOverlay(handle).mount());
}
