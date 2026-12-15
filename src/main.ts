import './styles/main.css';
import { GAME_CONFIG } from './game/config/gameConfig';
import { createGame } from './game/createGame';

const root = document.getElementById('game-root');
if (!root) {
  throw new Error('Missing #game-root element in index.html.');
}

document.title = GAME_CONFIG.title;
const handle = createGame(root);

if (import.meta.env.DEV) {
  void import('./game/ui/DevOverlay').then(({ DevOverlay }) => new DevOverlay(handle).mount());
}
