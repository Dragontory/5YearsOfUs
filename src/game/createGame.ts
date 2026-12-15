import * as Phaser from 'phaser';
import { GAME_CONFIG } from './config/gameConfig';
import { BootScene } from './scenes/BootScene';
import { SandboxScene } from './scenes/sandbox/SandboxScene';
import { provideServices } from './services';
import { TouchControls, touchControlsModeFromQuery } from './systems/TouchControls';
import { ViewportScaler } from './systems/ViewportScaler';

export interface GameHandle {
  readonly game: Phaser.Game;
  readonly scaler: ViewportScaler;
}

/**
 * @param gameRoot element the canvas is placed in
 * @param overlayRoot element that hosts DOM overlays (touch controls)
 */
export function createGame(gameRoot: HTMLElement, overlayRoot: HTMLElement): GameHandle {
  const { scaling } = GAME_CONFIG;
  // Start at the right size immediately so the canvas doesn't flash at 1× first.
  const initialScale = ViewportScaler.measure(gameRoot, scaling);

  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: gameRoot,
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
      // Variable time step: movement updates every rendered frame, which keeps walking
      // smooth on 90/120/144 Hz displays as well as 60 Hz ones.
      arcade: { debug: false, fixedStep: false },
    },
    disableContextMenu: true,
    scene: [BootScene, SandboxScene],
  });

  const touchControls = new TouchControls(overlayRoot, touchControlsModeFromQuery(location.search));
  provideServices(game, { touchControls, overlayRoot });
  game.events.once(Phaser.Core.Events.DESTROY, () => touchControls.destroy());

  const scaler = new ViewportScaler(game, gameRoot, scaling);
  game.events.once(Phaser.Core.Events.READY, () => scaler.start());

  return { game, scaler };
}
