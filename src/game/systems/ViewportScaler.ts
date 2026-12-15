import * as Phaser from 'phaser';
import { GAME_CONFIG } from '../config/gameConfig';
import { computeScale, type ScaleResult, type ScalingOptions } from '../utils/scaling';

/**
 * Keeps the fixed-resolution canvas as large as possible while staying crisp.
 *
 * Phaser runs in `Scale.NONE` mode and this class sets its zoom (CSS pixels per game
 * pixel) whenever the window size, orientation or devicePixelRatio changes (the latter
 * happens when dragging the window to another monitor or using browser zoom).
 */
export class ViewportScaler {
  private readonly game: Phaser.Game;
  private readonly container: HTMLElement;
  private readonly options: ScalingOptions;
  private result: ScaleResult;
  private pixelRatioQuery: MediaQueryList | null = null;
  private readonly listeners = new Set<(scale: ScaleResult) => void>();

  constructor(game: Phaser.Game, container: HTMLElement, options: ScalingOptions) {
    this.game = game;
    this.container = container;
    this.options = options;
    this.result = ViewportScaler.measure(container, options);
  }

  /** Computes the scale for a container without needing a running game. */
  static measure(container: HTMLElement, options: ScalingOptions): ScaleResult {
    return computeScale({
      ...options,
      viewportWidth: container.clientWidth,
      viewportHeight: container.clientHeight,
      devicePixelRatio: window.devicePixelRatio,
      baseWidth: GAME_CONFIG.width,
      baseHeight: GAME_CONFIG.height,
    });
  }

  get current(): ScaleResult {
    return this.result;
  }

  /** Calls `listener` whenever the scale changes. Returns an unsubscribe function. */
  onChange(listener: (scale: ScaleResult) => void): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  /** Begins tracking viewport changes. Call once the game has booted. */
  start(): void {
    window.addEventListener('resize', this.handleResize);
    window.visualViewport?.addEventListener('resize', this.handleResize);
    this.watchPixelRatio();
    this.game.events.once(Phaser.Core.Events.DESTROY, () => this.stop());
    this.apply(true);
  }

  stop(): void {
    window.removeEventListener('resize', this.handleResize);
    window.visualViewport?.removeEventListener('resize', this.handleResize);
    this.pixelRatioQuery?.removeEventListener('change', this.handlePixelRatioChange);
    this.pixelRatioQuery = null;
  }

  private readonly handleResize = (): void => {
    this.apply(false);
  };

  private readonly handlePixelRatioChange = (): void => {
    this.watchPixelRatio();
    this.apply(false);
  };

  /** A `resolution` media query only fires once per ratio, so it is re-armed after each change. */
  private watchPixelRatio(): void {
    this.pixelRatioQuery?.removeEventListener('change', this.handlePixelRatioChange);
    this.pixelRatioQuery = window.matchMedia(`(resolution: ${window.devicePixelRatio}dppx)`);
    this.pixelRatioQuery.addEventListener('change', this.handlePixelRatioChange);
  }

  private apply(force: boolean): void {
    const next = ViewportScaler.measure(this.container, this.options);
    if (!force && next.zoom === this.result.zoom) {
      return;
    }
    this.result = next;
    this.game.scale.setZoom(next.zoom);
    for (const listener of this.listeners) {
      listener(next);
    }
  }
}
