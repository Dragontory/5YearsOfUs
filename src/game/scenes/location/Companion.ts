import * as Phaser from 'phaser';
import type { CharacterDefinition } from '../../characters/types';
import type { CompanionPresenter, WalkAction } from '../../companion/types';
import { GAME_CONFIG } from '../../config/gameConfig';
import type { Character } from '../../entities/Character';
import { toDialogueLines } from '../../interactions/dialogueLines';
import type { MapDefinition } from '../../maps/mapTypes';
import { mapRoute, sideBySide } from '../../maps/routes';
import type { ActionInput } from '../../systems/ActionInput';
import type { DialoguePresenter } from '../../ui/dialogue';
import { FollowTrail, SlipPast, followSpeed } from '../../utils/followTrail';
import type { Point } from '../../utils/geometry';
import type { Route } from '../../utils/route';
import { fade } from './fade';

/** Following: how far behind her he walks (along her path), and his top speed. */
const FOLLOW = { gap: 22, close: 17, topSpeed: GAME_CONFIG.playerSpeed * 1.25 } as const;
/** Stuck behind something this long (ms), or this far behind, he catches up at once. */
const STUCK_MS = 1100;
const TOO_FAR = 110;
/** She has stood still this long (ms), so he turns to look at her. */
const LOOK_MS = 700;

/** Walking side by side: an easy stroll (pixels per second). */
const STROLL = { speed: 40, ease: 22 } as const;

export interface CompanionStage {
  readonly scene: Phaser.Scene;
  readonly actions: ActionInput;
  readonly dialogue: DialoguePresenter;
  readonly characters: Readonly<Record<string, CharacterDefinition>>;
  readonly map: MapDefinition;
  readonly players: () => { readonly her: Character; readonly him?: Character };
  /** True: the scene stops moving her by the controls (the walk moves her). */
  readonly setScripted: (scripted: boolean) => void;
  readonly setCompanionCollision: (on: boolean) => void;
  /** The way the controls push her this frame (zero when they don't). */
  readonly pushing: () => Point;
  /** He has started walking with her. */
  readonly joined: () => void;
}

interface Stroll {
  readonly route: Route;
  distance: number;
  speed: number;
  finish: () => void;
}

/**
 * Him walking with her. Following, he walks where she walked, a couple of steps behind,
 * catching up when she gets ahead and turning to her when she stops. Walking side by
 * side, the two of them stroll along one of the map's routes while dialogue plays.
 */
export class Companion implements CompanionPresenter {
  private readonly stage: CompanionStage;
  private readonly trail = new FollowTrail(FOLLOW.gap);
  private readonly slip = new SlipPast();
  private following = false;
  private stroll: Stroll | null = null;
  private stuckMs = 0;
  private stillMs = 0;
  private last = { x: 0, y: 0 };

  constructor(stage: CompanionStage) {
    this.stage = stage;
  }

  get isFollowing(): boolean {
    return this.following;
  }

  /** True during a side-by-side walk. */
  get isWalking(): boolean {
    return this.stroll !== null;
  }

  setFollowing(following: boolean): void {
    const { him } = this.stage.players();
    if (!him || following === this.following) return;
    if (following) {
      this.startFollowing();
      this.stage.joined();
    } else {
      this.following = false;
      this.slip.reset();
      this.stage.setCompanionCollision(true);
      him.setImmovable(true);
      him.stop();
    }
  }

  async walk(action: WalkAction): Promise<void> {
    const { scene, dialogue, characters, map } = this.stage;
    const { her, him } = this.stage.players();
    const route = mapRoute(map, action.route);
    if (!him || !route) return;

    const wasFollowing = this.following;
    this.following = false;
    this.stage.setScripted(true);
    this.stage.setCompanionCollision(false);
    her.stop();
    him.stop();
    try {
      // Off to the start of the walk, side by side.
      await fade(scene, 'out');
      this.place(route, 0);
      await fade(scene, 'in');

      const walked = new Promise<void>((finish) => {
        this.stroll = { route, distance: 0, speed: 0, finish };
      });
      const talk = dialogue.show({
        lines: toDialogueLines(
          {
            type: 'dialogue',
            pages: action.pages,
            ...(action.speaker !== undefined ? { speaker: action.speaker } : {}),
            ...(action.expression ? { expression: action.expression } : {}),
          },
          characters,
        ),
        // Pages turn by themselves while they walk; at the end, as usual.
        autoAdvance: () => this.stroll !== null,
      });
      await Promise.all([walked, talk]);
    } finally {
      this.stroll = null;
      this.arrive();
      this.stage.setScripted(false);
      // Having walked together, he stays with her (which keeps them from colliding).
      this.startFollowing();
      if (!wasFollowing) this.stage.joined();
    }
  }

  /**
   * Stops him following for a scripted moment (he stands still, wherever he is put);
   * returns whether he was following, for `resume`.
   */
  hold(): boolean {
    const was = this.following;
    this.following = false;
    this.stage.setCompanionCollision(false);
    this.stage.players().him?.stop();
    return was;
  }

  /** After a scripted moment together he walks with her (saying so only if he wasn't). */
  resume(wasFollowing: boolean): void {
    if (!this.stage.players().him) return;
    this.startFollowing();
    if (!wasFollowing) this.stage.joined();
  }

  /** Call every frame before the dialogue gets its input, and after she has moved. */
  update(deltaMs: number): void {
    const dt = Math.min(deltaMs, 50);
    if (this.stroll) {
      // Escape ends the walk where they are.
      if (this.stage.actions.consume('cancel')) {
        this.stage.dialogue.close();
        this.endStroll();
        return;
      }
      this.updateStroll(this.stroll, dt);
      return;
    }
    if (this.following) this.updateFollowing(dt);
  }

  destroy(): void {
    this.stroll = null;
    this.following = false;
  }

  private startFollowing(): void {
    const { her, him } = this.stage.players();
    if (!him) return;
    this.following = true;
    // Walking with her, he bumps into things but isn't shoved about. She stops when she
    // walks into him, but pushing on she slips past (see SlipPast).
    this.slip.reset();
    this.stage.setCompanionCollision(true);
    him.setSteady();
    him.setPace(1);
    this.trail.reset(him, her);
    this.stuckMs = 0;
    this.last = { x: him.x, y: him.y };
  }

  private updateFollowing(dt: number): void {
    const { her, him } = this.stage.players();
    if (!him) return;
    this.stage.setCompanionCollision(this.slip.update(her, him, this.stage.pushing(), dt));
    this.trail.record(her);
    const target = this.trail.target(her);
    const toTarget = Math.hypot(target.x - him.x, target.y - him.y);
    const toHer = Math.hypot(her.x - him.x, her.y - him.y);
    const herSpeed = Math.hypot(her.velocity.x, her.velocity.y);
    this.stillMs = herSpeed < 1 ? this.stillMs + dt : 0;

    // Far behind, or stuck on something for a while: he catches up at once.
    const moved = Math.hypot(him.x - this.last.x, him.y - this.last.y);
    this.last = { x: him.x, y: him.y };
    const trying = toTarget > 6 && toHer > FOLLOW.close;
    this.stuckMs = trying && moved < 0.2 ? this.stuckMs + dt : 0;
    if (toHer > TOO_FAR || this.stuckMs > STUCK_MS) {
      him.placeAt(target.x, target.y);
      this.trail.reset(target, her);
      this.stuckMs = 0;
      return;
    }

    // Close enough already (she may have turned back toward him): he waits.
    const speed = toHer <= FOLLOW.close ? 0 : followSpeed(toTarget, herSpeed, FOLLOW.topSpeed);
    if (speed === 0) {
      him.stop();
      him.setPace(1);
      if (this.stillMs > LOOK_MS) him.faceToward(her.x, her.y);
      return;
    }
    him.move({ x: (target.x - him.x) / toTarget, y: (target.y - him.y) / toTarget }, speed);
    him.setPace(Phaser.Math.Clamp(speed / GAME_CONFIG.playerSpeed, 0.6, 1.3));
  }

  private updateStroll(stroll: Stroll, dt: number): void {
    const seconds = dt / 1000;
    const left = stroll.route.length - stroll.distance;
    // Easing into the walk and slowing for the last few steps.
    const wanted =
      left < STROLL.ease ? Math.max(12, (STROLL.speed * left) / STROLL.ease) : STROLL.speed;
    stroll.speed += (wanted - stroll.speed) * Math.min(1, seconds * 3);
    stroll.distance = Math.min(stroll.route.length, stroll.distance + stroll.speed * seconds);
    this.place(stroll.route, stroll.distance, stroll.speed);
    if (stroll.distance >= stroll.route.length) this.endStroll();
  }

  /** Puts both of them side by side at a point of the route, walking at `speed`. */
  private place(route: Route, distance: number, speed = 0): void {
    const { her, him } = this.stage.players();
    if (!him) return;
    const point = route.at(distance);
    const { her: hers, him: his } = sideBySide(point);
    const velocity = {
      x: Math.cos(point.heading) * speed,
      y: Math.sin(point.heading) * speed,
    };
    if (speed === 0) {
      her.placeAt(hers.x, hers.y);
      him.placeAt(his.x, his.y);
      const heading = { x: Math.cos(point.heading), y: Math.sin(point.heading) };
      her.faceToward(her.x + heading.x, her.y + heading.y);
      him.faceToward(him.x + heading.x, him.y + heading.y);
      return;
    }
    her.followPath(hers.x, hers.y, velocity, velocity);
    him.followPath(his.x, his.y, velocity, velocity);
    const pace = Phaser.Math.Clamp(speed / GAME_CONFIG.playerSpeed, 0.4, 1);
    her.setPace(pace);
    him.setPace(pace);
  }

  /** The walk is over (or cut short): they stop and turn to each other. */
  private endStroll(): void {
    const stroll = this.stroll;
    if (!stroll) return;
    this.stroll = null;
    this.arrive();
    stroll.finish();
  }

  private arrive(): void {
    const { her, him } = this.stage.players();
    if (!him) return;
    her.stop();
    him.stop();
    her.setPace(1);
    him.setPace(1);
    her.faceToward(him.x, him.y);
    him.faceToward(her.x, her.y);
  }
}
