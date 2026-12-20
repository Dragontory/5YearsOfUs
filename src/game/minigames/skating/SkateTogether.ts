import type * as Phaser from 'phaser';
import { TextureKeys } from '../../art/textureKeys';
import type { Character } from '../../entities/Character';
import { SKATE_LAPS } from '../../interactions/types';
import { rectCenter } from '../../maps/ice';
import { Depth } from '../../systems/depth';
import type { ActionInput } from '../../systems/ActionInput';
import { element, pointerButton } from '../../ui/dom';
import { UI_TEXT } from '../../ui/strings';
import type { Point, Rect } from '../../utils/geometry';
import type { Vector2Like } from '../../utils/movement';
import { SKATING, skateVelocity } from '../../utils/skating';
import type { MinigameAction } from '../types';
import { LapTracker, companionTarget } from './lap';

/** Hearts per lap on the progress meter: one for each quarter of the rink. */
const HEARTS_PER_LAP = 4;
/** He can go a little faster than her top speed, to catch up after a turn. */
const HIS_TOP_SPEED = SKATING.maxSpeed * 1.25;
/** How firmly he steers back to his place beside her, and how quickly he responds. */
const FOLLOW = { pull: 3, response: 6 } as const;
/** After the lap: how long they glide to a stop before the interaction carries on. */
const CELEBRATE_MS = 1500;
const MAX_STEP_MS = 50;
const STILL = { x: 0, y: 0 } as const;

export interface SkateStage {
  readonly scene: Phaser.Scene;
  /** The interface layer, for the progress panel. */
  readonly ui: HTMLElement;
  readonly actions: ActionInput;
  readonly players: () => { readonly her: Character; readonly him?: Character };
  /** The ice, in world pixels (null on a map without ice: the step is skipped). */
  readonly ice: Rect | null;
  /** Lets her move while the interaction runs, or holds her still again. */
  readonly setFreeMovement: (free: boolean) => void;
  /** Whether she and he bump into each other (off while he skates at her side). */
  readonly setCompanionCollision: (on: boolean) => void;
  /** The direction she is pushing toward right now (zero while coasting). */
  readonly pushing: () => Vector2Like;
  readonly reducedMotion: () => boolean;
}

type Phase = 'skating' | 'celebrating';

/**
 * Skating together: after he asks, he skates beside her (on the side toward the middle
 * of the rink) while she skates a lap, however she likes, in either direction. Hearts
 * fill as she goes around. Nothing can go wrong: Escape or Stop ends it, and so does
 * stepping off the ice. Runs inside an interaction, which waits for it.
 */
export class SkateTogether {
  private readonly stage: SkateStage;
  private open = false;
  private phase: Phase = 'skating';
  private elapsed = 0;
  private laps: number = SKATE_LAPS.default;
  private tracker: LapTracker | null = null;
  private center: Point = { x: 0, y: 0 };
  private heading: Point = { x: 0, y: 1 };
  private him: Character | null = null;
  private hisVelocity: Point = { x: 0, y: 0 };
  private stopPressed = false;
  private finish: (() => void) | null = null;
  private panel: {
    readonly root: HTMLElement;
    readonly hearts: HTMLElement[];
    readonly message: HTMLElement;
  } | null = null;

  constructor(stage: SkateStage) {
    this.stage = stage;
  }

  get isOpen(): boolean {
    return this.open;
  }

  play(action: MinigameAction): Promise<void> {
    const { ice } = this.stage;
    const { her, him } = this.stage.players();
    // Only on the ice, and only with him there.
    if (this.open || !ice || !him || !her.isOnIce) return Promise.resolve();

    this.open = true;
    this.phase = 'skating';
    this.elapsed = 0;
    this.stopPressed = false;
    this.laps = action.laps ?? SKATE_LAPS.default;
    this.center = rectCenter(ice);
    this.tracker = new LapTracker(this.center);
    this.tracker.update(her);
    this.heading = { x: him.x - her.x, y: him.y - her.y };
    this.him = him;
    this.hisVelocity = { x: 0, y: 0 };
    him.setImmovable(false);
    this.stage.setCompanionCollision(false);
    this.stage.setFreeMovement(true);
    this.openPanel();
    return new Promise((resolve) => {
      this.finish = resolve;
    });
  }

  /** Call every frame, before the player's movement. */
  update(deltaMs: number): void {
    if (!this.open || !this.tracker || !this.him) return;
    const seconds = Math.min(deltaMs, MAX_STEP_MS) / 1000;
    const { her } = this.stage.players();

    if (this.phase === 'skating') {
      if (this.stage.actions.consume('cancel') || this.stopPressed || !her.isOnIce) {
        this.end();
        return;
      }
      this.tracker.update(her);
      this.showProgress();
      this.follow(her, seconds);
      if (this.tracker.laps >= this.laps) this.celebrate(her);
      return;
    }

    // Celebrating: both glide to a stop, then the interaction carries on.
    this.elapsed += deltaMs;
    this.stage.actions.consume('cancel');
    this.hisVelocity = skateVelocity(this.hisVelocity, STILL, seconds, { braking: true });
    this.him.skate(this.hisVelocity, STILL);
    if (this.elapsed >= CELEBRATE_MS) this.end();
  }

  destroy(): void {
    this.panel?.root.remove();
    this.panel = null;
    if (this.open) this.end();
  }

  /** Keeps him at her side: matching her speed, steering back to his place. */
  private follow(her: Character, seconds: number): void {
    const him = this.him;
    const ice = this.stage.ice;
    if (!him || !ice) return;
    const velocity = her.velocity;
    if (Math.hypot(velocity.x, velocity.y) > 12) this.heading = velocity;
    const place = companionTarget(her, this.heading, this.center, ice);
    let desired = {
      x: velocity.x + (place.x - him.x) * FOLLOW.pull,
      y: velocity.y + (place.y - him.y) * FOLLOW.pull,
    };
    const speed = Math.hypot(desired.x, desired.y);
    if (speed > HIS_TOP_SPEED) {
      desired = { x: (desired.x / speed) * HIS_TOP_SPEED, y: (desired.y / speed) * HIS_TOP_SPEED };
    }
    const keep = Math.exp(-FOLLOW.response * seconds);
    this.hisVelocity = {
      x: desired.x + (this.hisVelocity.x - desired.x) * keep,
      y: desired.y + (this.hisVelocity.y - desired.y) * keep,
    };
    // He pushes when she does, so they skate in step.
    const pushing = this.stage.pushing();
    const strides = pushing.x !== 0 || pushing.y !== 0;
    him.skate(this.hisVelocity, strides ? this.hisVelocity : STILL);
  }

  private celebrate(her: Character): void {
    this.phase = 'celebrating';
    this.elapsed = 0;
    this.stage.setFreeMovement(false);
    this.showProgress();
    if (this.panel) {
      this.panel.root.classList.add('is-done');
      this.panel.message.textContent = UI_TEXT.skating.done(this.laps);
    }
    const him = this.him;
    const between = him ? { x: (her.x + him.x) / 2, y: (her.y + him.y) / 2 } : her;
    this.floatHearts(between);
  }

  /** Puts everything back as it was and lets the interaction carry on. */
  private end(): void {
    const { her } = this.stage.players();
    const him = this.him;
    this.open = false;
    this.stage.setFreeMovement(false);
    if (him) {
      him.skate(STILL, STILL);
      him.setImmovable(true);
      her.faceToward(him.x, him.y);
      him.faceToward(her.x, her.y);
    }
    this.stage.setCompanionCollision(true);
    this.him = null;
    this.tracker = null;
    this.panel?.root.remove();
    this.panel = null;
    const finish = this.finish;
    this.finish = null;
    finish?.();
  }

  private floatHearts(at: Point): void {
    const { scene } = this.stage;
    const reduced = this.stage.reducedMotion();
    const count = reduced ? 1 : 5;
    for (let i = 0; i < count; i++) {
      const heart = scene.add
        .image(at.x + (reduced ? 0 : (i - 2) * 6), at.y - 34, TextureKeys.Heart)
        .setDepth(Depth.Overhead - 5)
        .setAlpha(0);
      scene.tweens.add({
        targets: heart,
        alpha: { from: 1, to: 0 },
        y: reduced ? heart.y : heart.y - 18 - (i % 2) * 6,
        delay: i * 120,
        duration: 1100,
        ease: 'Sine.easeOut',
        onComplete: () => heart.destroy(),
      });
    }
  }

  private openPanel(): void {
    const root = element('div', 'skate-together');
    const box = element('div', 'skate-together__panel pixel-panel');
    box.setAttribute('role', 'status');
    box.setAttribute('aria-live', 'polite');
    const title = element('p', 'skate-together__title', UI_TEXT.skating.title);
    const meter = element('p', 'skate-together__hearts');
    meter.setAttribute('aria-hidden', 'true');
    const hearts = Array.from({ length: this.laps * HEARTS_PER_LAP }, () =>
      element('span', 'skate-together__heart'),
    );
    meter.append(...hearts);
    const message = element('p', 'skate-together__message', UI_TEXT.skating.hint(this.laps));
    box.append(title, meter, message);
    const stop = pointerButton('skate-together__stop pixel-plate', UI_TEXT.skating.stop, () => {
      this.stopPressed = true;
    });
    stop.append(
      UI_TEXT.skating.stop,
      element('span', 'skate-together__keys', UI_TEXT.skating.stopKey),
    );
    root.append(box, stop);
    this.stage.ui.append(root);
    this.panel = { root, hearts, message };
  }

  private showProgress(): void {
    if (!this.panel || !this.tracker) return;
    const filled = Math.floor(Math.min(this.tracker.laps, this.laps) * HEARTS_PER_LAP);
    this.panel.hearts.forEach((heart, index) => heart.classList.toggle('is-full', index < filled));
  }
}
