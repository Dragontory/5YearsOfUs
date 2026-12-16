import type * as Phaser from 'phaser';
import { GAME_CONFIG } from '../config/gameConfig';
import type { Progress } from '../progress/Progress';
import { TEXT_SPEED_FACTORS, type Settings } from '../save/settings';
import type { TouchControls, TouchControlsMode } from './TouchControls';

/** Root class that turns off decorative CSS animation (see main.css). */
const REDUCED_MOTION_CLASS = 'reduced-motion';

/**
 * Applies the player's settings to the running game and resolves the "auto" ones:
 * reduced motion follows the device unless forced, touch controls follow the device
 * (or `?touch=` in the address). Listeners hear about every change, whether it came
 * from the settings menu or from the device.
 */
export class Preferences {
  private readonly progress: Progress;
  private readonly game: Phaser.Game;
  private readonly touch: TouchControls;
  private readonly touchOverride: TouchControlsMode | undefined;
  private readonly systemMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  private readonly listeners = new Set<() => void>();
  private readonly unsubscribe: () => void;

  constructor(
    game: Phaser.Game,
    progress: Progress,
    touch: TouchControls,
    touchOverride: TouchControlsMode | undefined,
  ) {
    this.game = game;
    this.progress = progress;
    this.touch = touch;
    this.touchOverride = touchOverride;
    this.unsubscribe = progress.onSettingsChange(this.changed);
    this.systemMotion.addEventListener('change', this.changed);
    this.apply();
  }

  get settings(): Settings {
    return this.progress.settings;
  }

  /** True when decorative movement should be avoided. */
  get reducedMotion(): boolean {
    const { reducedMotion } = this.settings;
    return reducedMotion === 'on' || (reducedMotion === 'auto' && this.systemMotion.matches);
  }

  /** Dialogue reveal speed (0: whole pages at once). */
  get charactersPerSecond(): number {
    return GAME_CONFIG.textSpeed * TEXT_SPEED_FACTORS[this.settings.textSpeed];
  }

  /** Calls `listener` after any preference changes. Returns an unsubscribe function. */
  onChange(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  destroy(): void {
    this.unsubscribe();
    this.systemMotion.removeEventListener('change', this.changed);
    this.listeners.clear();
  }

  private apply(): void {
    document.documentElement.classList.toggle(REDUCED_MOTION_CLASS, this.reducedMotion);
    this.touch.setMode(this.touchOverride ?? this.settings.touchControls);
    // Volumes are used by the audio of Iteration 20; mute already applies everywhere.
    this.game.sound.mute = this.settings.muted;
  }

  private readonly changed = (): void => {
    this.apply();
    for (const listener of this.listeners) listener();
  };
}
