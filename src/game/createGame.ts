import * as Phaser from 'phaser';
import { GAME_CONFIG } from './config/gameConfig';
import { BootScene } from './scenes/BootScene';
import { SandboxScene } from './scenes/SandboxScene';
import { ViewportScaler } from './systems/ViewportScaler';

export interface GameHandle {
  readonly game: Phaser.Game;
  readonly scaler: ViewportScaler;
}

export function createGame(parent: HTMLElement): GameHandle {
  const { scaling } = GAME_CONFIG;
  // Start at the right size immediately so the canvas doesn't flash at 1× first.
  const initialScale = ViewportScaler.measure(parent, scaling);

  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent,
    title: GAME_CONFIG.title,
    width: GAME_CONFIG.width,
    height: GAME_CONFIG.height,
    backgroundColor: GAME_CONFIG.backgroundColor,
    pixelArt: true,
    roundPixels: true,
    scale: {
      mode: Phaser.Scale.NONE,
      zoom: initialScale.zoom,
      autoRound: false,
      expandParent: false,
    },
    physics: {
      default: 'arcade',
      arcade: { debug: false },
    },
    disableContextMenu: true,
    scene: [BootScene, SandboxScene],
  });

  const scaler = new ViewportScaler(game, parent, scaling);
  game.events.once(Phaser.Core.Events.READY, () => scaler.start());

  return { game, scaler };
}
