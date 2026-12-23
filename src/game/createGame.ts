import * as Phaser from 'phaser';
import { AudioDirector } from './audio/AudioDirector';
import { setSoundPlayer } from './audio/soundBoard';
import { GAME_CONFIG } from './config/gameConfig';
import { BootScene } from './scenes/BootScene';
import { LocationScene } from './scenes/location/LocationScene';
import { MenuScene } from './scenes/MenuScene';
import { TitleScene } from './scenes/TitleScene';
import { Progress } from './progress/Progress';
import { SaveStore } from './save/SaveStore';
import { provideServices, type ContentServices } from './services';
import { Preferences } from './systems/Preferences';
import { TouchControls, touchControlsModeFromQuery } from './systems/TouchControls';
import { ViewportScaler } from './systems/ViewportScaler';
import { Journey } from './ui/progress/Journey';
import { TitleCard } from './ui/progress/TitleCard';
import { UiLayer } from './ui/UiLayer';

export interface GameHandle {
  readonly game: Phaser.Game;
  readonly scaler: ViewportScaler;
}

export interface GameElements {
  /** Fills the window; the canvas is centered in it. */
  readonly gameRoot: HTMLElement;
  /** Wraps the canvas exactly; the canvas is created inside it. */
  readonly gameFrame: HTMLElement;
  /** Covers the canvas; hosts the dialogue and photo interfaces. */
  readonly uiLayer: HTMLElement;
  /** Full-window layer for touch controls and the enlarged photo view. */
  readonly overlayRoot: HTMLElement;
}

export function createGame(elements: GameElements, content: ContentServices): GameHandle {
  const { gameRoot, gameFrame, overlayRoot } = elements;
  const { scaling } = GAME_CONFIG;
  // Start at the right size immediately so the canvas doesn't flash at 1× first.
  const initialScale = ViewportScaler.measure(gameRoot, scaling);

  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: gameFrame,
    title: content.config.title,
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
    // The game's own AudioDirector plays everything; Phaser's sound system isn't used.
    audio: { noAudio: true },
    // In drawing order: the menus go over the title screen or the paused game.
    scene: [BootScene, TitleScene, LocationScene, MenuScene],
  });

  const scaler = new ViewportScaler(game, gameRoot, scaling);
  const progress = new Progress(new SaveStore(SaveStore.browserStorage()));
  const touchControls = new TouchControls(overlayRoot, progress.settings.touchControls);
  const preferences = new Preferences(
    progress,
    touchControls,
    touchControlsModeFromQuery(location.search),
  );
  const audio = new AudioDirector({
    manifest: content.audioManifest,
    settings: () => progress.settings,
    onSettingsChange: (listener) => progress.onSettingsChange(listener),
    baseUrl: import.meta.env.BASE_URL,
  });
  setSoundPlayer(audio);
  const uiLayer = new UiLayer(gameFrame, elements.uiLayer, scaler);
  // The journey goes under the title card, which fades in over it.
  const journey = new Journey(uiLayer.element);
  const titleCard = new TitleCard(uiLayer.element);
  provideServices(game, {
    touchControls,
    overlayRoot,
    uiLayer,
    content,
    progress,
    titleCard,
    journey,
    preferences,
    audio,
  });
  game.events.once(Phaser.Core.Events.DESTROY, () => {
    setSoundPlayer(null);
    audio.destroy();
    preferences.destroy();
    touchControls.destroy();
    titleCard.destroy();
    journey.destroy();
    uiLayer.destroy();
  });

  game.events.once(Phaser.Core.Events.READY, () => scaler.start());

  return { game, scaler };
}
