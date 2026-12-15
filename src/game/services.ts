import type * as Phaser from 'phaser';
import { RegistryKeys } from './config/registryKeys';
import type { TouchControls } from './systems/TouchControls';
import type { UiLayer } from './ui/UiLayer';

/** Long-lived helpers created once with the game and shared by every scene. */
export interface GameServices {
  readonly touchControls: TouchControls;
  /** Full-window element for DOM overlays (touch controls, enlarged photos). */
  readonly overlayRoot: HTMLElement;
  /** DOM layer exactly over the game canvas, sized in game pixels (dialogue, photos). */
  readonly uiLayer: UiLayer;
}

export function provideServices(game: Phaser.Game, services: GameServices): void {
  game.registry.set(RegistryKeys.Services, services);
}

export function getServices(scene: Phaser.Scene): GameServices {
  const services = scene.registry.get(RegistryKeys.Services) as GameServices | undefined;
  if (!services) {
    throw new Error('Game services were not provided before the scene started.');
  }
  return services;
}
