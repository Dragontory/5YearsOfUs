import type * as Phaser from 'phaser';
import type { CharacterDefinition } from '../../characters/types';
import type { Character } from '../../entities/Character';
import type { SitAction, SitPresenter } from '../../interactions/actionHandlers';
import { toDialogueLines } from '../../interactions/dialogueLines';
import { sunsetViewTop } from '../../maps/horizon';
import type { MapDefinition, MapLight } from '../../maps/mapTypes';
import { feetOnTile } from '../../maps/placement';
import { SIT_HER_SPOT, SIT_HIM_SPOT } from '../../maps/spots';
import type { ActionInput } from '../../systems/ActionInput';
import { FOLLOW_OFFSET_Y } from '../../systems/CameraFollow';
import type { DialoguePresenter } from '../../ui/dialogue';
import type { Point } from '../../utils/geometry';
import type { Companion } from './Companion';
import { fade } from './fade';
import type { Horizon } from './Horizon';

/** Sitting down or getting up: halfway, for this long (ms); he follows her a beat later. */
const STEP_MS = 160;
const HIS_BEAT_MS = 260;
/** How far apart they sit (pixels): close enough for her to lean on his shoulder. */
const APART = 12;
/** The camera drifting up to the view (ms). */
const PAN_MS = 3200;
/** The sun going down (ms): slowly, a long, quiet moment. */
const SUNSET_MS = 24000;
/** With no sunset to watch (or after it), they sit this long (ms). */
const QUIET_MS = 9000;
/** She leans on him a moment after sitting down; the words begin a little later (ms). */
const LEAN_AFTER_MS = 3200;
const WORDS_AFTER_MS = 2400;
/** A moment of quiet once it is over, before they get up (ms). */
const AFTER_MS = 1600;

export interface SitStage {
  readonly scene: Phaser.Scene;
  readonly actions: ActionInput;
  readonly dialogue: DialoguePresenter;
  readonly characters: Readonly<Record<string, CharacterDefinition>>;
  readonly map: MapDefinition;
  readonly players: () => { readonly her: Character; readonly him?: Character };
  readonly companion: Pick<Companion, 'hold' | 'resume'>;
  readonly horizon: Pick<Horizon, 'exists' | 'isDown' | 'sunPoint' | 'goDown' | 'finish'>;
  /** True: the scene stops moving her by the controls. */
  readonly setScripted: (scripted: boolean) => void;
  /** Points the camera at something that moves (her sprite, or a point being panned). */
  readonly focus: (target: Point) => void;
  readonly setLight: (light: MapLight | undefined, fadeMs: number) => void;
  /** Back to the place's own light (after the sunset, if it has one). */
  readonly restoreLight: () => void;
  readonly reducedMotion: () => boolean;
}

/**
 * Sitting together, as a scene: the two of them go to their sit spots, sit down side by
 * side facing the view, and the camera drifts up to it. On a beach the sun goes down
 * over the sea, the sky turning to dusk; she leans her head on his shoulder; the words,
 * if there are any, turn by themselves. Then they get up, and he walks with her.
 */
export class SitTogether implements SitPresenter {
  private readonly stage: SitStage;
  private playing = false;
  /** Watching the view (Escape ends it, and the pages turn by themselves). */
  private watching = false;
  /** Escape has cut the moment short. */
  private cut = false;
  /** Ends the quiet moment early. */
  private hurry: (() => void) | null = null;

  constructor(stage: SitStage) {
    this.stage = stage;
  }

  get isPlaying(): boolean {
    return this.playing;
  }

  async play(action: SitAction): Promise<void> {
    if (this.playing) return;
    this.playing = true;
    this.cut = false;
    const { scene, map, dialogue, horizon } = this.stage;
    const { her, him } = this.stage.players();
    const reduced = this.stage.reducedMotion();
    const wasFollowing = this.stage.companion.hold();
    this.stage.setScripted(true);
    her.stop();
    let lean: Phaser.Time.TimerEvent | undefined;
    try {
      // Off to where they sit, side by side.
      const mine = map.spots[SIT_HER_SPOT];
      const facing = mine?.facing ?? her.facing;
      await fade(scene, 'out');
      const hers = mine ? feetOnTile(mine.x, mine.y) : { x: her.x, y: her.y };
      const his = map.spots[SIT_HIM_SPOT];
      const himAt = his ? feetOnTile(his.x, his.y) : { x: hers.x + 16, y: hers.y };
      // A little closer together than a tile apart; she is in front, to lean on him.
      const pull =
        Math.max(0, (Math.abs(himAt.x - hers.x) - APART) / 2) * Math.sign(himAt.x - hers.x);
      her.placeAt(hers.x + pull, hers.y + 1, facing);
      him?.placeAt(himAt.x - pull, himAt.y, his?.facing ?? facing);
      await fade(scene, 'in');

      // Down they sit: her, then him.
      this.watching = true;
      her.face(facing);
      her.sitDown('crouch');
      await this.pause(STEP_MS);
      her.sitDown('sit');
      if (him) {
        await this.pause(HIS_BEAT_MS);
        him.face(his?.facing ?? facing);
        him.sitDown('crouch');
        await this.pause(STEP_MS);
        him.sitDown('sit');
      }

      // The camera drifts up to the view.
      const camera = { x: her.x, y: her.y };
      const goal = this.view(her, him);
      this.stage.focus(camera);
      if (reduced) Object.assign(camera, goal);
      else scene.tweens.add({ targets: camera, ...goal, duration: PAN_MS, ease: 'Sine.easeInOut' });

      // She leans on his shoulder after a moment.
      if (him) {
        lean = scene.time.delayedCall(LEAN_AFTER_MS, () =>
          her.sitDown(him.x >= her.x ? 'lean-right' : 'lean-left'),
        );
      }

      // The sun goes down, the light following it, or they just sit for a while.
      const sunset = horizon.exists && !horizon.isDown;
      const after = map.horizon?.afterSunset;
      if (sunset && after) this.stage.setLight(after, SUNSET_MS);
      const watched = sunset ? horizon.goDown(SUNSET_MS) : this.pause(QUIET_MS);
      const words =
        action.pages.length === 0
          ? Promise.resolve()
          : this.pause(WORDS_AFTER_MS).then(() =>
              !this.cut
                ? dialogue.show({
                    lines: toDialogueLines({ ...action, type: 'dialogue' }, this.stage.characters),
                    // The pages turn by themselves while they watch; after it, as usual.
                    autoAdvance: () => this.watching,
                  })
                : undefined,
            );
      await watched;
      this.watching = false;
      await words;
      await this.pause(AFTER_MS);
    } finally {
      this.watching = false;
      this.hurry = null;
      lean?.remove();
      // Cut short, the sun goes down at once (it never comes back up halfway).
      if (horizon.exists && !horizon.isDown) horizon.finish();
      this.stage.restoreLight();
      // Up again.
      her.sitDown('crouch');
      him?.sitDown('crouch');
      await wait(scene, STEP_MS);
      her.sitDown(null);
      him?.sitDown(null);
      this.stage.focus(her.sprite);
      this.stage.setScripted(false);
      this.stage.companion.resume(wasFollowing);
      this.playing = false;
    }
  }

  /** Call every frame, before the dialogue gets its input. Escape gets them up. */
  update(): void {
    if (!this.playing || !this.watching || !this.stage.actions.consume('cancel')) return;
    this.watching = false;
    this.cut = true;
    if (this.stage.dialogue.isOpen) this.stage.dialogue.close();
    this.stage.horizon.finish();
    this.hurry?.();
  }

  /**
   * Where the camera looks: on a beach, between the two of them and the sun, with the
   * horizon high on the screen and them near its bottom; elsewhere, at them.
   */
  private view(her: Character, him: Character | undefined): Point {
    const middle = him
      ? { x: (her.x + him.x) / 2, y: (her.y + him.y) / 2 }
      : { x: her.x, y: her.y };
    const sun = this.stage.horizon.sunPoint;
    const horizon = this.stage.map.horizon;
    if (!sun || !horizon) return { x: middle.x, y: middle.y - 24 };
    const height = this.stage.scene.scale.gameSize.height;
    const top = sunsetViewTop(horizon, middle.y);
    // (The camera adds its usual offset to whatever it follows.)
    return { x: middle.x + (sun.x - middle.x) * 0.35, y: top + height / 2 - FOLLOW_OFFSET_Y };
  }

  /** Waits, unless Escape cuts the moment short. */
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

function wait(scene: Phaser.Scene, ms: number): Promise<void> {
  return new Promise((resolve) => scene.time.delayedCall(ms, () => resolve()));
}
