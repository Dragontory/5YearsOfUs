import * as Phaser from 'phaser';
import { TextureKeys } from '../../art/textureKeys';
import type { Character } from '../../entities/Character';
import { sparkle } from '../../interactions/effects';
import { RALLY_BALLS } from '../../interactions/types';
import type { MapPlacement } from '../../maps/mapTypes';
import { feetOnTile } from '../../maps/placement';
import type { ActionInput } from '../../systems/ActionInput';
import { Depth } from '../../systems/depth';
import { element, pointerButton } from '../../ui/dom';
import { UI_TEXT } from '../../ui/strings';
import type { Facing } from '../../utils/facing';
import type { Point } from '../../utils/geometry';
import type { MinigameAction, MinigamePresenter } from '../types';
import {
  HIT_HEIGHT,
  RALLY_TIMING,
  feedArc,
  feedFlightMs,
  judgeSwing,
  returnArc,
  ringRadius,
  inSwingWindow,
  RING_TARGET,
  type BallPoint,
} from './rally';
import { playSound } from '../../audio/soundBoard';

/** Map spots where she and he stand for the rally (with a fallback if missing). */
export const RALLY_SPOTS = { her: 'rally-her', him: 'rally-him' } as const;
/** Without spots, he stands this far across the net from her. */
const FALLBACK_DISTANCE = 176;
const FADE_MS = 220;
const FADE_COLOR = [27, 20, 36] as const;
/** Roughly how tall a character stands, for framing the camera. */
const FIGURE_HEIGHT = 30;
/** Ignore frame hitches longer than this (e.g. a tab switch), so timing stays fair. */
const MAX_STEP_MS = 50;

export interface RallyStage {
  readonly scene: Phaser.Scene;
  /** The interface layer, for the rally panel. */
  readonly ui: HTMLElement;
  readonly actions: ActionInput;
  /** She returns the balls; he feeds them (without him they come from across the net). */
  readonly players: () => { readonly her: Character; readonly him?: Character };
  readonly spots: Readonly<Record<string, MapPlacement>>;
  readonly reducedMotion: () => boolean;
  /** Points the camera at a spot, or back at the player (null). */
  readonly focus: (target: Point | null) => void;
}

type Phase =
  | { readonly kind: 'staging' }
  | { readonly kind: 'ready'; elapsed: number }
  | { readonly kind: 'feed'; elapsed: number; readonly flight: number }
  | { readonly kind: 'return'; elapsed: number; readonly to: Point }
  | { readonly kind: 'miss'; elapsed: number; readonly flight: number }
  | { readonly kind: 'between'; elapsed: number }
  | { readonly kind: 'done'; elapsed: number };

interface Placed {
  readonly x: number;
  readonly y: number;
  readonly facing: Facing;
}

/**
 * The tennis rally: he feeds a few balls across the net and she swings as each one
 * reaches the ring around her racket. Generous timing, no way to lose, Escape stops.
 * Runs inside an interaction, which waits for it before its next step.
 */
export class TennisRally implements MinigamePresenter {
  private readonly stage: RallyStage;
  private open = false;
  private phase: Phase = { kind: 'staging' };
  private total: number = RALLY_BALLS.default;
  private ball = 0;
  private returned = 0;
  private swingingUntil = 0;
  private clock = 0;
  private tapped = false;
  private finish: (() => void) | null = null;
  /** Stop was tapped while the court was still fading in: stop as soon as it's ready. */
  private stopAsked = false;
  private her: Character | null = null;
  private him: Character | null = null;
  private feedFrom: Point = { x: 0, y: 0 };
  private hitAt: Point = { x: 0, y: 0 };
  private objects: {
    readonly ball: Phaser.GameObjects.Image;
    readonly shadow: Phaser.GameObjects.Image;
    readonly ring: Phaser.GameObjects.Graphics;
    readonly herRacket: Phaser.GameObjects.Image;
    readonly himRacket: Phaser.GameObjects.Image | null;
  } | null = null;
  private panel: {
    readonly root: HTMLElement;
    readonly progress: HTMLElement;
    readonly message: HTMLElement;
    readonly hint: HTMLElement;
  } | null = null;

  constructor(stage: RallyStage) {
    this.stage = stage;
  }

  get isOpen(): boolean {
    return this.open;
  }

  async play(action: MinigameAction): Promise<void> {
    if (this.open) return;
    this.open = true;
    this.stopAsked = false;
    this.total = action.balls ?? RALLY_BALLS.default;
    this.ball = 0;
    this.returned = 0;
    this.phase = { kind: 'staging' };
    const { her, him } = this.stage.players();
    const before = { her: placed(her), him: him ? placed(him) : null };

    await this.fade('out');
    this.setUp(her, him ?? null);
    await this.fade('in');
    this.phase = { kind: 'ready', elapsed: 0 };
    if (!this.stopAsked) await new Promise<void>((resolve) => (this.finish = resolve));

    this.phase = { kind: 'staging' };
    await this.fade('out');
    this.tearDown();
    her.placeAt(before.her.x, before.her.y, before.her.facing);
    if (him && before.him) him.placeAt(before.him.x, before.him.y, before.him.facing);
    this.stage.focus(null);
    await this.fade('in');
    this.open = false;
  }

  /** Call every frame (before anything else reads button presses). */
  update(delta: number): void {
    const phase = this.phase;
    if (!this.open || !this.objects || phase.kind === 'staging') return;
    const step = Math.min(delta, MAX_STEP_MS);
    this.clock += step;
    const { actions } = this.stage;
    if (actions.consume('cancel')) {
      this.end();
      return;
    }
    const pressed = actions.consume('interact') || this.tapped;
    this.tapped = false;
    phase.elapsed += step;
    switch (phase.kind) {
      case 'ready':
        if (pressed) this.swing();
        if (phase.elapsed >= 900) this.feed();
        break;
      case 'feed': {
        if (pressed && this.swing()) {
          const judgement = judgeSwing(phase.elapsed - phase.flight);
          if (judgement === 'great' || judgement === 'good') {
            this.hit(judgement);
            break;
          }
          if (judgement === 'early') this.say(UI_TEXT.rally.early);
        }
        if (phase.elapsed > phase.flight + RALLY_TIMING.late) {
          this.phase = { kind: 'miss', elapsed: phase.elapsed, flight: phase.flight };
          playSound('tennis-bounce', { pan: -0.3, volume: 0.8 });
          const last = this.ball + 1 >= this.total;
          this.say(last ? UI_TEXT.rally.lastMissed : UI_TEXT.rally.missed);
        } else {
          this.showBall(feedArc(this.feedFrom, this.hitAt, phase.elapsed / phase.flight));
          this.drawRing(
            ringRadius(phase.elapsed / phase.flight),
            inSwingWindow(phase.elapsed, phase.flight),
          );
        }
        break;
      }
      case 'return': {
        if (pressed) this.swing();
        const t = phase.elapsed / RALLY_TIMING.returnFlight;
        this.showBall(returnArc(this.hitAt, phase.to, Math.min(1, t)), t > 1 ? 1 - (t - 1) * 3 : 1);
        if (t >= 1.33) this.next();
        break;
      }
      case 'miss': {
        if (pressed) this.swing();
        const t = phase.elapsed / phase.flight;
        const fade = 1 - (phase.elapsed - phase.flight) / RALLY_TIMING.missRoll;
        this.showBall(feedArc(this.feedFrom, this.hitAt, t), fade);
        this.drawRing(0, false);
        if (fade <= 0) this.next();
        break;
      }
      case 'between':
        if (pressed) this.swing();
        if (phase.elapsed >= RALLY_TIMING.between) this.feed();
        break;
      case 'done':
        if (pressed && phase.elapsed > 500) this.end();
        break;
    }
    this.placeRackets();
  }

  destroy(): void {
    this.tearDown();
    this.finish = null;
    this.open = false;
  }

  /** Puts both players on court, hands them rackets and points the camera between them. */
  private setUp(her: Character, him: Character | null): void {
    const { scene, spots } = this.stage;
    const herSpot = spots[RALLY_SPOTS.her];
    const herFeet = herSpot ? feetOnTile(herSpot.x, herSpot.y) : { x: her.x, y: her.y };
    her.placeAt(herFeet.x, herFeet.y, 'up');
    const himSpot = spots[RALLY_SPOTS.him];
    const himFeet = himSpot
      ? feetOnTile(himSpot.x, himSpot.y)
      : { x: herFeet.x, y: herFeet.y - FALLBACK_DISTANCE };
    him?.placeAt(himFeet.x, himFeet.y, 'down');
    this.her = her;
    this.him = him;
    this.feedFrom = { x: himFeet.x - 9, y: himFeet.y + 3 };
    this.hitAt = { x: herFeet.x + 10, y: herFeet.y - 6 };

    const ball = scene.add.image(0, 0, TextureKeys.TennisBall).setVisible(false);
    const shadow = scene.add
      .image(0, 0, TextureKeys.BallShadow)
      .setDepth(Depth.Shadows + 1)
      .setVisible(false);
    const ring = scene.add.graphics().setDepth(Depth.Overhead - 20);
    const herRacket = scene.add.image(0, 0, TextureKeys.RacketHer).setOrigin(0.5, 0.95);
    herRacket.setAngle(25);
    const himRacket = him
      ? scene.add.image(0, 0, TextureKeys.RacketHim).setOrigin(0.5, 0.95).setAngle(-25)
      : null;
    this.objects = { ball, shadow, ring, herRacket, himRacket };
    this.placeRackets();
    // Frame both of them, from his hair to her feet, between the panel and the hint.
    this.stage.focus({
      x: (herFeet.x + himFeet.x) / 2,
      y: (himFeet.y - FIGURE_HEIGHT + herFeet.y) / 2,
    });
    this.openPanel();
  }

  private tearDown(): void {
    if (this.objects) {
      const { ball, shadow, ring, herRacket, himRacket } = this.objects;
      for (const object of [ball, shadow, ring, herRacket, himRacket]) object?.destroy();
      this.objects = null;
    }
    this.panel?.root.remove();
    this.panel = null;
    this.her = null;
    this.him = null;
  }

  private feed(): void {
    const flight = feedFlightMs(this.ball);
    this.phase = { kind: 'feed', elapsed: 0, flight };
    this.updateProgress();
    if (this.objects?.himRacket) this.swingRacket(this.objects.himRacket, -25, -70, 55);
    playSound('tennis-hit', { pitch: 0.92, pan: 0.3, volume: 0.8 });
    this.showBall(feedArc(this.feedFrom, this.hitAt, 0));
  }

  private hit(judgement: 'great' | 'good'): void {
    this.returned++;
    playSound('tennis-hit', { pitch: judgement === 'great' ? 1.12 : 1.04, pan: -0.2 });
    this.say(judgement === 'great' ? UI_TEXT.rally.great : UI_TEXT.rally.good);
    this.updateProgress();
    this.drawRing(0, false);
    const target = this.him ?? { x: this.feedFrom.x, y: this.feedFrom.y };
    const spread = (Math.random() - 0.5) * 40;
    this.phase = {
      kind: 'return',
      elapsed: 0,
      to: { x: target.x + spread, y: target.y - 18 },
    };
    if (judgement === 'great' && !this.stage.reducedMotion()) {
      const y = this.hitAt.y - HIT_HEIGHT;
      sparkle(this.stage.scene, { x: this.hitAt.x - 8, y: y - 8, width: 16, height: 14 });
    }
  }

  /** After a ball is done with: the next one, or the result. */
  private next(): void {
    this.ball++;
    this.objects?.ball.setVisible(false);
    this.objects?.shadow.setVisible(false);
    if (this.ball < this.total) {
      this.phase = { kind: 'between', elapsed: 0 };
      return;
    }
    this.phase = { kind: 'done', elapsed: 0 };
    if (!this.panel) return;
    this.panel.root.classList.add('is-done');
    this.panel.progress.textContent = UI_TEXT.rally.result(this.returned, this.total);
    this.panel.message.replaceChildren(
      element('span', 'rally__keys', UI_TEXT.rally.continueKeys),
      element('span', 'rally__touch', UI_TEXT.rally.continueTouch),
    );
    this.panel.hint.hidden = true;
  }

  private end(): void {
    const finish = this.finish;
    this.finish = null;
    if (!finish) this.stopAsked = true;
    this.objects?.ball.setVisible(false);
    this.objects?.shadow.setVisible(false);
    this.objects?.ring.clear();
    finish?.();
  }

  /** Starts her swing, unless she is still mid-swing. Returns whether she swung. */
  private swing(): boolean {
    if (this.clock < this.swingingUntil || !this.objects) return false;
    this.swingingUntil = this.clock + RALLY_TIMING.swing;
    this.swingRacket(this.objects.herRacket, 25, 70, -80);
    return true;
  }

  private swingRacket(
    racket: Phaser.GameObjects.Image,
    rest: number,
    windUp: number,
    through: number,
  ): void {
    const { tweens } = this.stage.scene;
    tweens.killTweensOf(racket);
    racket.setAngle(rest);
    tweens.chain({
      targets: racket,
      tweens: [
        { angle: windUp, duration: 60, ease: 'Sine.easeOut' },
        { angle: through, duration: 100, ease: 'Quad.easeIn' },
        { angle: rest, duration: 180, ease: 'Sine.easeInOut' },
      ],
    });
  }

  private placeRackets(): void {
    if (!this.objects || !this.her) return;
    const { herRacket, himRacket } = this.objects;
    herRacket.setPosition(this.her.x + 7, this.her.y - 11).setDepth(this.her.y + 1);
    if (himRacket && this.him) {
      himRacket.setPosition(this.him.x - 7, this.him.y - 11).setDepth(this.him.y + 1);
    }
  }

  private showBall(point: BallPoint, alpha = 1): void {
    if (!this.objects) return;
    const { ball, shadow } = this.objects;
    const visible = alpha > 0;
    ball
      .setVisible(visible)
      .setAlpha(Math.min(1, alpha))
      .setPosition(Math.round(point.x), Math.round(point.y - point.height))
      .setDepth(point.y + 2);
    shadow
      .setVisible(visible)
      .setAlpha(Math.min(1, alpha))
      .setPosition(Math.round(point.x), Math.round(point.y));
  }

  /**
   * Dots closing in on her racket; they meet the ball the moment it arrives. A faint
   * ring marks where they will meet, and while a swing would return the ball the dots
   * are bigger and white (so the moment shows by size, not color alone), staying on the
   * mark for the last of the window.
   */
  private drawRing(radius: number, ready: boolean): void {
    const ring = this.objects?.ring;
    if (!ring) return;
    ring.clear();
    if (radius <= 0 && !ready) return;
    const cx = Math.round(this.hitAt.x);
    const cy = Math.round(this.hitAt.y - HIT_HEIGHT);
    const dots = (r: number, count: number, size: number, color: number, alpha: number): void => {
      for (let i = 0; i < count; i++) {
        const angle = (i / count) * Math.PI * 2;
        const x = Math.round(cx + Math.cos(angle) * r) - Math.floor(size / 2);
        const y = Math.round(cy + Math.sin(angle) * r) - Math.floor(size / 2);
        ring.fillStyle(0x22161f, alpha).fillRect(x + 1, y + 1, size, size);
        ring.fillStyle(color, alpha).fillRect(x, y, size, size);
      }
    };
    dots(RING_TARGET + 1, 8, 1, 0xffffff, 0.55);
    if (ready) dots(Math.max(radius, RING_TARGET), 12, 3, 0xffffff, 1);
    else dots(radius, 12, 2, 0xf6cd5b, 1);
  }

  private openPanel(): void {
    const root = element('div', 'rally');
    root.setAttribute('role', 'dialog');
    root.setAttribute('aria-label', UI_TEXT.rally.title);
    // A tap anywhere (except the stop button) swings.
    root.addEventListener('pointerdown', (event) => {
      event.preventDefault();
      this.tapped = true;
    });
    const box = element('div', 'rally__panel pixel-panel');
    const progress = element('p', 'rally__progress');
    const message = element('p', 'rally__message', UI_TEXT.rally.ready);
    box.setAttribute('aria-live', 'polite');
    box.append(progress, message);
    const hint = element('p', 'rally__hint pixel-plate');
    hint.append(
      element('span', 'rally__keys', UI_TEXT.rally.hintKeys),
      element('span', 'rally__touch', UI_TEXT.rally.hintTouch),
    );
    const stop = pointerButton('rally__stop pixel-plate', UI_TEXT.rally.stop, () => this.end());
    stop.append(UI_TEXT.rally.stop, element('span', 'rally__keys', UI_TEXT.rally.stopKey));
    root.append(box, hint, stop);
    this.stage.ui.append(root);
    this.panel = { root, progress, message, hint };
    this.updateProgress();
  }

  private updateProgress(): void {
    if (!this.panel) return;
    this.panel.progress.textContent = UI_TEXT.rally.progress(
      Math.min(this.ball + 1, this.total),
      this.total,
      this.returned,
    );
  }

  private say(text: string): void {
    if (this.panel) this.panel.message.textContent = text;
  }

  private fade(direction: 'in' | 'out'): Promise<void> {
    const camera = this.stage.scene.cameras.main;
    return new Promise((resolve) => {
      if (direction === 'out') {
        camera.fadeOut(FADE_MS, ...FADE_COLOR);
        camera.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => resolve());
      } else {
        camera.fadeIn(FADE_MS, ...FADE_COLOR);
        camera.once(Phaser.Cameras.Scene2D.Events.FADE_IN_COMPLETE, () => resolve());
      }
    });
  }
}

function placed(character: Character): Placed {
  return { x: character.x, y: character.y, facing: character.facing };
}
