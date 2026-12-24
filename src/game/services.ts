import type * as Phaser from 'phaser';
import type { AudioDirector } from './audio/AudioDirector';
import type { AudioManifest } from './audio/manifest';
import { RegistryKeys } from './config/registryKeys';
import type { ChapterContent } from './content/ChapterContent';
import type { ContentLog } from './content/ContentLog';
import type { CoreContent, TextReader } from './content/loadContent';
import type { Progress } from './progress/Progress';
import type { PlaceTextures } from './scenes/location/PlaceTextures';
import type { Preferences } from './systems/Preferences';
import type { TouchControls } from './systems/TouchControls';
import type { Journey } from './ui/progress/Journey';
import type { TitleCard } from './ui/progress/TitleCard';
import type { UiLayer } from './ui/UiLayer';

/** Long-lived helpers created once with the game and shared by every scene. */
export interface GameServices {
  readonly touchControls: TouchControls;
  /** Full-window element for DOM overlays (touch controls, enlarged photos). */
  readonly overlayRoot: HTMLElement;
  /** DOM layer exactly over the game canvas, sized in game pixels (dialogue, photos). */
  readonly uiLayer: UiLayer;
  readonly content: ContentServices;
  /** The player's progress and save. */
  readonly progress: Progress;
  /** Covers the game while travelling between places. */
  readonly titleCard: TitleCard;
  /** The trip across the chapter map between far-apart chapters (Ohio to California). */
  readonly journey: Journey;
  /** The settings as they apply right now (text speed, reduced motion…). */
  readonly preferences: Preferences;
  /** Music, ambience and sounds. */
  readonly audio: AudioDirector;
  /** Which places use the large painted pictures, so old ones can be let go. */
  readonly placeTextures: PlaceTextures;
}

/** Personal content loaded at startup, and what is needed to load the rest. */
export interface ContentServices extends CoreContent {
  readonly read: TextReader;
  /** Problems found while loading (printed to the console). */
  readonly log: ContentLog;
  /** Every chapter's content, for the journal and the chapter map. */
  readonly chapters: ChapterContent;
  /** What public/assets/audio/audio.json says to play (built-in sounds or recordings). */
  readonly audioManifest: AudioManifest;
}

export function provideServices(game: Phaser.Game, services: GameServices): void {
  game.registry.set(RegistryKeys.Services, services);
}

export function getServices(scene: Phaser.Scene | Phaser.Game): GameServices {
  const services = scene.registry.get(RegistryKeys.Services) as GameServices | undefined;
  if (!services) {
    throw new Error('Game services were not provided before the scene started.');
  }
  return services;
}
