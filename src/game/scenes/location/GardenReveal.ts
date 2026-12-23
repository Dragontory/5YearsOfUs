import type * as Phaser from 'phaser';
import type { Character } from '../../entities/Character';
import type { MapLight } from '../../maps/mapTypes';
import type { ActionInput } from '../../systems/ActionInput';
import type { Point } from '../../utils/geometry';
import type { WayLights } from './WayLights';

/** The whole garden takes about this long to light up (ms), however many lights it has. */
const LIGHTING_MS = 4200;
/** But no light waits less, or longer, than this after the one before (ms). */
const STEP_MS = { min: 35, max: 160 } as const;
/** The stars coming out, and the night giving way to starlight (ms). */
const STARS_MS = 4800;
const DAWN_MS = 3800;
/** Then the camera goes to see him waiting, lingers, and comes back (ms). */
const TO_HIM_MS = 1800;
const LINGER_MS = 1500;
const BACK_MS = 1500;

export interface RevealStage {
  readonly scene: Phaser.Scene;
  readonly actions: ActionInput;
  readonly lights: WayLights;
  readonly sky: { hide(): void; comeOut(ms: number): void };
  readonly motes: { setShown(shown: boolean): void };
  readonly players: () => { readonly her: Character; readonly him?: Character };
  /** Points the camera at something that moves (her sprite, or a point being panned). */
  readonly focus: (target: Point) => void;
  readonly setLight: (light: MapLight | undefined, fadeMs: number) => void;
  /** The place's own light (starlight). */
  readonly light: () => MapLight | undefined;
  readonly reducedMotion: () => boolean;
}

/**
 * A place that lights up as she first arrives (the map's `reveal`: the anniversary
 * garden). It begins dark, under a plain night with no stars. Then the lights come on
 * one after another, nearest her first, spreading out through the garden (the lanterns,
 * the flowers, the fairy lights, the gazebo); the stars come out, the night turns to
 * starlight and motes of light begin to drift. Last, the camera goes to see him waiting,
 * and comes back to her. Escape lights everything at once. On later visits it is lit.
 */
export class GardenReveal {
  private readonly stage: RevealStage;
  private playing = false;
  private cut = false;
  private hurry: (() => void) | null = null;
  private tween: Phaser.Tweens.Tween | undefined;

  constructor(stage: RevealStage) {
    this.stage = stage;
  }

  get isPlaying(): boolean {
    return this.playing;
  }

  /** Dark, before she arrives: no lights, no stars, plain night. */
  prepare(): void {
    this.stage.sky.hide();
    this.stage.motes.setShown(false);
    this.stage.setLight('night', 0);
  }

  /** Already lit (a later visit). */
  showLit(): void {
    this.stage.lights.lightAll();
    this.stage.sky.comeOut(0);
    this.stage.motes.setShown(true);
  }

  async play(): Promise<void> {
    if (this.playing) return;
    this.playing = true;
    this.cut = false;
    const { lights, sky, motes } = this.stage;
    const { her, him } = this.stage.players();
    const reduced = this.stage.reducedMotion();
    try {
      if (reduced) {
        this.showLit();
        this.stage.setLight(this.stage.light(), 600);
        await this.pause(900);
        return;
      }
      sky.comeOut(STARS_MS);
      this.stage.setLight(this.stage.light(), DAWN_MS);
      const order = lights.order(her);
      const step = Math.min(
        STEP_MS.max,
        Math.max(STEP_MS.min, LIGHTING_MS / Math.max(1, order.length)),
      );
      for (const [i, { index }] of order.entries()) {
        if (this.cut) break;
        // A sparkle on every few, so the wave glitters without drowning in sparkles.
        lights.light(index, i % 3 !== 0);
        if (i === Math.floor(order.length / 3)) motes.setShown(true);
        await this.pause(step);
      }
      this.showLit();
      if (him && !this.cut) {
        const camera = { x: her.x, y: her.y };
        this.stage.focus(camera);
        await this.glide(camera, { x: him.x, y: him.y }, TO_HIM_MS);
        await this.pause(LINGER_MS);
        await this.glide(camera, { x: her.x, y: her.y }, BACK_MS);
      }
    } finally {
      this.tween?.stop();
      this.hurry = null;
      this.showLit();
      if (this.cut) this.stage.setLight(this.stage.light(), 0);
      this.stage.focus(her.sprite);
      this.playing = false;
    }
  }

  /** Call every frame. Escape lights everything at once. */
  update(): void {
    if (!this.playing || !this.stage.actions.consume('cancel')) return;
    this.cut = true;
    this.showLit();
    this.stage.sky.comeOut(0);
    this.hurry?.();
  }

  private glide(target: Point, to: Point, ms: number): Promise<void> {
    if (this.cut) return Promise.resolve();
    return new Promise((resolve) => {
      this.tween = this.stage.scene.tweens.add({
        targets: target,
        x: to.x,
        y: to.y,
        duration: ms,
        ease: 'Sine.easeInOut',
        onComplete: () => resolve(),
        onStop: () => resolve(),
      });
      const previous = this.hurry;
      this.hurry = () => {
        previous?.();
        this.tween?.stop();
      };
    });
  }

  /** Waits, unless Escape cuts it short. */
  private pause(ms: number): Promise<void> {
    if (this.cut) return Promise.resolve();
    return new Promise((resolve) => {
      const timer = this.stage.scene.time.delayedCall(ms, finish);
      const previous = this.hurry;
      function finish(): void {
        timer.remove();
        resolve();
      }
      this.hurry = () => {
        previous?.();
        finish();
      };
    });
  }
}
