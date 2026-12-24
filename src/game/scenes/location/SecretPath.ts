import type * as Phaser from 'phaser';
import { GATE_ART, GATE_SOCKETS } from '../../art/secretArt';
import { TextureKeys } from '../../art/textureKeys';
import type { Character } from '../../entities/Character';
import { sparkle } from '../../interactions/effects';
import type { MapPoint } from '../../maps/mapTypes';
import type { ActionInput } from '../../systems/ActionInput';
import { Depth } from '../../systems/depth';
import type { Point } from '../../utils/geometry';
import { playSound } from '../../audio/soundBoard';

const TILE = 16;
const STEP_GLOW = 0x9cc4ff;
/** The reveal's beats (ms). */
const TO_GATE_MS = 1700;
const STAR_MS = 420;
const OPEN_MS = 700;
const STEP_MS = 220;
const LINGER_MS = 1300;
const BACK_MS = 1400;

export interface SecretPathStage {
  readonly scene: Phaser.Scene;
  readonly actions: ActionInput;
  /** Everything characters bump into (the closed gate joins it). */
  readonly obstacles: Phaser.Physics.Arcade.StaticGroup;
  readonly her: () => Character;
  readonly focus: (target: Point) => void;
  /** Called as the gate swings open (the exit at the top of the stair opens with it). */
  readonly opened: () => void;
  readonly reducedMotion: () => boolean;
}

interface Step {
  readonly image: Phaser.GameObjects.Image;
  readonly glow: Phaser.GameObjects.Image;
}

/**
 * The garden's secret (the map's `secretPath`): an old gate in the balustrade with five
 * star-shaped hollows round its arch, one lit for every hidden star found, and behind
 * it, nothing but sky. Once every star is found and the main ending seen, the five stars
 * blaze, the gate swings open and a stair of light climbs into the sky, step by step.
 * Escape skips to the end. From then on it stays open.
 */
export class SecretPath {
  private readonly stage: SecretPathStage;
  private readonly gate: Phaser.GameObjects.Image;
  private readonly sockets: Phaser.GameObjects.Image[];
  private readonly steps: Step[] = [];
  private readonly flash: Phaser.GameObjects.Image;
  private blocker: Phaser.GameObjects.Zone | undefined;
  private open = false;
  private playing = false;
  private cut = false;
  private hurry: (() => void) | null = null;
  private tween: Phaser.Tweens.Tween | undefined;

  constructor(stage: SecretPathStage, at: MapPoint) {
    this.stage = stage;
    const { scene } = stage;
    const centerX = (at.x + 1) * TILE;
    const base = (at.y + 1) * TILE;
    this.gate = scene.add
      .image(centerX, base, TextureKeys.SecretGate)
      .setOrigin(0.5, 1)
      .setDepth(base);
    const left = centerX - GATE_ART.width / 2;
    const top = base - GATE_ART.height;
    this.sockets = GATE_SOCKETS.map(([x, y]) =>
      scene.add
        .image(left + x + 0.5, top + y + 0.5, TextureKeys.SocketStar)
        .setDepth(base + 0.1)
        .setVisible(false),
    );
    this.flash = scene.add
      .image(centerX, top + 14, TextureKeys.LightGlow)
      .setTint(0xffe7a0)
      .setBlendMode('ADD')
      .setDepth(Depth.Overhead + 52)
      .setAlpha(0)
      .setVisible(false);
    // Closed, the gate is in the way.
    this.blocker = scene.add.zone(centerX, at.y * TILE + TILE / 2, TILE * 2, TILE);
    stage.obstacles.add(this.blocker);
    // The stair, from just above the gate up to the top of the map: dark until revealed.
    for (let row = at.y - 1; row >= 0; row--) {
      const y = row * TILE + TILE / 2;
      this.steps.push({
        image: scene.add
          .image(centerX, y, TextureKeys.StarStep)
          .setDepth(Depth.Ground + 5)
          .setAlpha(0),
        glow: scene.add
          .image(centerX, y, TextureKeys.LightGlow)
          .setTint(STEP_GLOW)
          .setScale(22 / 32, 11 / 32)
          .setBlendMode('ADD')
          .setDepth(Depth.Overhead + 52)
          .setAlpha(0),
      });
    }
  }

  get isPlaying(): boolean {
    return this.playing;
  }

  get isOpen(): boolean {
    return this.open;
  }

  /** Lights a hollow for each star found so far (up to five). */
  showFound(count: number): void {
    this.sockets.forEach((socket, index) => socket.setVisible(index < count));
  }

  /** Already open (revealed on an earlier visit): the gate open, the stair lit. */
  showOpen(): void {
    this.showFound(this.sockets.length);
    this.gate.setTexture(TextureKeys.SecretGateOpen);
    this.removeBlocker();
    for (const step of this.steps) {
      step.image.setAlpha(1);
      step.glow.setAlpha(0.45);
    }
    this.flash.setVisible(false);
    if (!this.open) {
      this.open = true;
      this.stage.opened();
    }
  }

  /**
   * The reveal: the camera goes to the gate, its five stars blaze one by one, it swings
   * open, and the stair of light climbs into the sky; the camera follows it up, then
   * comes back to her.
   */
  async reveal(): Promise<void> {
    if (this.playing) return;
    this.playing = true;
    this.cut = false;
    const her = this.stage.her();
    try {
      if (this.stage.reducedMotion()) {
        playSound('secret');
        this.showOpen();
        await this.pause(900);
        return;
      }
      const camera = { x: her.x, y: her.y };
      this.stage.focus(camera);
      await this.glide(camera, { x: this.gate.x, y: this.gate.y - 24 }, TO_GATE_MS);
      for (const [index, socket] of this.sockets.entries()) {
        if (this.cut) break;
        playSound('star', { pitch: 1 + index * 0.12, volume: 0.8 });
        socket.setVisible(true).setScale(2.2);
        this.stage.scene.tweens.add({
          targets: socket,
          scale: 1,
          duration: 300,
          ease: 'Back.easeOut',
        });
        sparkle(this.stage.scene, { x: socket.x - 5, y: socket.y - 5, width: 10, height: 10 });
        await this.pause(STAR_MS);
      }
      playSound('secret');
      if (!this.cut) {
        this.flash.setVisible(true).setScale(1);
        this.stage.scene.tweens.add({
          targets: this.flash,
          alpha: { from: 0.9, to: 0 },
          scale: 2.6,
          duration: OPEN_MS * 1.6,
          ease: 'Sine.easeOut',
        });
        await this.pause(OPEN_MS / 2);
      }
      this.gate.setTexture(TextureKeys.SecretGateOpen);
      this.removeBlocker();
      if (!this.open) {
        this.open = true;
        this.stage.opened();
      }
      sparkle(this.stage.scene, {
        x: this.gate.x - 16,
        y: this.gate.y - 30,
        width: 32,
        height: 24,
      });
      await this.pause(OPEN_MS);
      // The stair climbs, and the camera with it.
      const top = this.steps[this.steps.length - 1];
      if (top && !this.cut) {
        void this.glide(
          camera,
          { x: top.image.x, y: top.image.y + 40 },
          STEP_MS * this.steps.length + 600,
        );
      }
      for (const [index, step] of this.steps.entries()) {
        if (this.cut) break;
        playSound('stair', { pitch: 1 + index * 0.06 });
        this.stage.scene.tweens.add({ targets: step.image, alpha: 1, duration: 360 });
        this.stage.scene.tweens.add({ targets: step.glow, alpha: 0.45, duration: 360 });
        sparkle(this.stage.scene, {
          x: step.image.x - 14,
          y: step.image.y - 6,
          width: 28,
          height: 8,
        });
        await this.pause(STEP_MS);
      }
      await this.pause(LINGER_MS + 600);
      await this.glide(camera, { x: her.x, y: her.y }, BACK_MS);
    } finally {
      this.tween?.stop();
      this.hurry = null;
      this.showOpen();
      this.stage.focus(her.sprite);
      this.playing = false;
    }
  }

  /** Call every frame. Escape skips to the end of the reveal. */
  update(): void {
    if (!this.playing || !this.stage.actions.consume('cancel')) return;
    this.cut = true;
    this.hurry?.();
  }

  /**
   * The place is closing. Phaser destroys the obstacles, blocker and all, by itself (and
   * may already have), so the group isn't touched here: removing the blocker from a
   * destroyed group threw, and left her stuck leaving the garden.
   */
  destroy(): void {
    this.tween?.stop();
    this.blocker = undefined;
  }

  private removeBlocker(): void {
    if (!this.blocker) return;
    this.stage.obstacles.remove(this.blocker, true, true);
    this.blocker = undefined;
  }

  private glide(target: Point, to: Point, ms: number): Promise<void> {
    if (this.cut) return Promise.resolve();
    return new Promise((resolve) => {
      const tween = this.stage.scene.tweens.add({
        targets: target,
        x: to.x,
        y: to.y,
        duration: ms,
        ease: 'Sine.easeInOut',
        onComplete: () => resolve(),
        onStop: () => resolve(),
      });
      this.tween = tween;
      const previous = this.hurry;
      this.hurry = () => {
        previous?.();
        tween.stop();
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
