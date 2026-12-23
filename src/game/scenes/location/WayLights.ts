import type * as Phaser from 'phaser';
import type { CharacterDefinition } from '../../characters/types';
import type { Character } from '../../entities/Character';
import type { WayAction, WayPresenter } from '../../interactions/actionHandlers';
import { toDialogueLines } from '../../interactions/dialogueLines';
import { sparkle } from '../../interactions/effects';
import { PROP_SPECS, litTextureKey, type PropKind } from '../../maps/props';
import type { ActionInput } from '../../systems/ActionInput';
import type { DialoguePresenter } from '../../ui/dialogue';
import type { Point } from '../../utils/geometry';
import type { PlacedProp } from './buildWorld';
import type { Companion } from './Companion';
import { playSound } from '../../audio/soundBoard';

/** One light along the way on, in map order (its glow is Outdoors' way light `index`). */
interface WayLight {
  readonly index: number;
  readonly kind: PropKind;
  readonly image: Phaser.GameObjects.Image;
  /** Where the camera looks to see it light (a little above its base). */
  readonly point: Point;
  lit: boolean;
}

/**
 * The lights along the way on (chapter 10's garden lanterns and gate): dark until the
 * chapter is done, then lit (their lit texture, and their glows fading on).
 */
export class WayLights {
  private readonly scene: Phaser.Scene;
  private readonly lights: WayLight[] = [];
  private readonly glows: { lightWay(way: number, instant?: boolean): void };

  constructor(
    scene: Phaser.Scene,
    props: readonly PlacedProp[],
    glows: { lightWay(way: number, instant?: boolean): void },
  ) {
    this.scene = scene;
    this.glows = glows;
    for (const { prop, image } of props) {
      if (!PROP_SPECS[prop.kind].way) continue;
      this.lights.push({
        index: this.lights.length,
        kind: prop.kind,
        image,
        point: { x: image.x, y: image.y - Math.min(24, image.height / 2) },
        lit: false,
      });
    }
  }

  get count(): number {
    return this.lights.length;
  }

  /** How many are lit. */
  get litCount(): number {
    return this.lights.filter((light) => light.lit).length;
  }

  /** The lights' indices, nearest to `from` first, and where each is. */
  order(from: Point): { readonly index: number; readonly point: Point }[] {
    return [...this.lights]
      .sort(
        (a, b) =>
          Math.hypot(a.point.x - from.x, a.point.y - from.y) -
          Math.hypot(b.point.x - from.x, b.point.y - from.y),
      )
      .map(({ index, point }) => ({ index, point }));
  }

  /** Lights one, with a little sparkle (or, `quietly`, at once and without one). */
  light(index: number, quietly = false): void {
    const light = this.lights[index];
    if (!light || light.lit) return;
    light.lit = true;
    const key = litTextureKey(light.kind);
    if (this.scene.textures.exists(key)) light.image.setTexture(key);
    this.glows.lightWay(index, quietly);
    if (!quietly) {
      playSound('lights', { pitch: 1 + (index % 6) * 0.06 });
      const { x, y, width, height } = light.image.getBounds();
      sparkle(this.scene, { x, y, width, height: Math.min(height, 28) });
    }
  }

  /** Lights them all at once (the chapter is done, or the moment was skipped). */
  lightAll(quietly = true): void {
    for (const light of this.lights) this.light(light.index, quietly);
  }
}

/** The camera gliding to the first light (pixels per second, and at most this long). */
const GLIDE_SPEED = 320;
const GLIDE_MAX_MS = 2600;
/** From one light to the next, and the pause as each comes on (ms). */
const STEP_MS = 520;
/** Looking at the last light (the gate), then gliding back (ms). */
const LINGER_MS = 1600;
const RETURN_MAX_MS = 1800;
/** The words begin a moment after the lights do (ms). */
const WORDS_AFTER_MS = 700;

export interface WayStage {
  readonly scene: Phaser.Scene;
  readonly actions: ActionInput;
  readonly dialogue: DialoguePresenter;
  readonly characters: Readonly<Record<string, CharacterDefinition>>;
  readonly lights: WayLights;
  readonly players: () => { readonly her: Character; readonly him?: Character };
  readonly companion: Pick<Companion, 'hold' | 'resume'>;
  readonly setScripted: (scripted: boolean) => void;
  /** Points the camera at something that moves (her sprite, or a point being panned). */
  readonly focus: (target: Point) => void;
  readonly reducedMotion: () => boolean;
}

/**
 * Lighting the way on, as a scene: the camera glides from her to the nearest of the
 * lights along the way on, and on from one to the next as each comes on, to the last
 * (the gate), lingers there, and comes back to her. The words, if any, turn by
 * themselves meanwhile. Escape lights the rest at once and comes back.
 */
export class LightTheWay implements WayPresenter {
  private readonly stage: WayStage;
  private playing = false;
  /** The lights are coming on (the pages turn by themselves). */
  private touring = false;
  private cut = false;
  private hurry: (() => void) | null = null;

  constructor(stage: WayStage) {
    this.stage = stage;
  }

  get isPlaying(): boolean {
    return this.playing;
  }

  async play(action: WayAction): Promise<void> {
    if (this.playing) return;
    this.playing = true;
    this.cut = false;
    const { scene, dialogue, lights } = this.stage;
    const { her } = this.stage.players();
    const wasFollowing = this.stage.companion.hold();
    this.stage.setScripted(true);
    her.stop();
    const camera = { x: her.x, y: her.y };
    let tween: Phaser.Tweens.Tween | undefined;
    const glide = (to: Point, ms: number): Promise<void> => {
      tween?.stop();
      if (this.cut || ms <= 0) {
        Object.assign(camera, to);
        return Promise.resolve();
      }
      return new Promise((resolve) => {
        tween = scene.tweens.add({
          targets: camera,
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
          tween?.stop();
        };
      });
    };
    try {
      this.touring = true;
      this.stage.focus(camera);
      const words =
        action.pages.length === 0
          ? Promise.resolve()
          : this.pause(WORDS_AFTER_MS).then(() =>
              dialogue.show({
                lines: toDialogueLines({ ...action, type: 'dialogue' }, this.stage.characters),
                autoAdvance: () => this.touring,
              }),
            );
      const order = lights.order(her);
      if (this.stage.reducedMotion()) {
        lights.lightAll(false);
        const last = order[order.length - 1];
        if (last) Object.assign(camera, last.point);
        await this.pause(LINGER_MS + STEP_MS * 2);
      } else {
        let at: Point = camera;
        for (const [step, { index, point }] of order.entries()) {
          const distance = Math.hypot(point.x - at.x, point.y - at.y);
          const ms = step === 0 ? Math.min(GLIDE_MAX_MS, (distance / GLIDE_SPEED) * 1000) : STEP_MS;
          await glide(point, ms);
          lights.light(index, this.cut);
          at = point;
        }
        await this.pause(LINGER_MS);
      }
      // Back to her.
      lights.lightAll();
      const back = Math.hypot(her.x - camera.x, her.y - camera.y);
      await glide({ x: her.x, y: her.y }, Math.min(RETURN_MAX_MS, (back / GLIDE_SPEED) * 1000));
      this.touring = false;
      await words;
    } finally {
      tween?.stop();
      this.touring = false;
      this.hurry = null;
      lights.lightAll();
      this.stage.focus(her.sprite);
      this.stage.setScripted(false);
      this.stage.companion.resume(wasFollowing);
      this.playing = false;
    }
  }

  /** Call every frame, before the dialogue gets its input. Escape lights the rest. */
  update(): void {
    if (!this.playing || !this.touring || !this.stage.actions.consume('cancel')) return;
    this.cut = true;
    this.stage.lights.lightAll();
    this.hurry?.();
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
