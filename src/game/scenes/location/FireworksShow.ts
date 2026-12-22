import * as Phaser from 'phaser';
import type { CharacterDefinition } from '../../characters/types';
import { GAME_CONFIG } from '../../config/gameConfig';
import type { Character } from '../../entities/Character';
import type { FireworksAction, FireworksPresenter } from '../../interactions/actionHandlers';
import { toDialogueLines } from '../../interactions/dialogueLines';
import type { MapDefinition, MapLight } from '../../maps/mapTypes';
import { feetOnTile } from '../../maps/placement';
import { FIREWORKS_HER_SPOT, FIREWORKS_HIM_SPOT, FIREWORKS_SPOT } from '../../maps/spots';
import type { ActionInput } from '../../systems/ActionInput';
import type { DialoguePresenter } from '../../ui/dialogue';
import type { Point } from '../../utils/geometry';
import { createRng } from '../../utils/random';
import type { Companion } from './Companion';
import { fade } from './fade';
import { Fireworks } from './Fireworks';

/** Night falling before the first rocket (ms), and the camera's move to the sky. */
const DUSK_MS = 2400;
const BEFORE_SHOW_MS = 1800;
const PAN_MS = 2400;
/**
 * Where the camera looks during the show: this far below the fireworks' middle (pixels),
 * so the bursts fill the top of the screen with the castle's spires below them, clear of
 * the dialogue box.
 */
const LOOK_BELOW = 40;
/**
 * The night sky behind the show: it reaches this far below the fireworks' middle
 * (pixels), fading out over its last `fade`. Whatever stands in front of that line (the
 * castle) shows against it; the rest of the place behind is hidden, lanterns and all.
 */
const SKY = {
  below: 100,
  fade: 48,
  width: 640,
  height: 420,
  inMs: 2400,
  outMs: 900,
  texture: 'fireworks-sky',
} as const;
/** The words begin once the show is under way (ms). */
const WORDS_AFTER_MS = 2600;

export interface FireworksStage {
  readonly scene: Phaser.Scene;
  readonly actions: ActionInput;
  readonly dialogue: DialoguePresenter;
  readonly characters: Readonly<Record<string, CharacterDefinition>>;
  readonly map: MapDefinition;
  readonly players: () => { readonly her: Character; readonly him?: Character };
  readonly companion: Pick<Companion, 'hold' | 'resume'>;
  /** True: the scene stops moving her by the controls. */
  readonly setScripted: (scripted: boolean) => void;
  /** Points the camera at something that moves (her sprite, or a point being panned). */
  readonly focus: (target: Point) => void;
  readonly setLight: (light: MapLight | undefined, fadeMs: number) => void;
  /** Back to the place's own light (night, if finishing the chapter brought it). */
  readonly restoreLight: () => void;
  /** Hides the lanterns' night glows above this line (behind the sky); none: shows them all. */
  readonly hideGlowsAbove: (y: number | undefined) => void;
  readonly reducedMotion: () => boolean;
}

/**
 * The fireworks, as a scene: the two of them stand at their spots facing the castle
 * (the map's "fireworks-her" and "fireworks-him"), the camera rises to the sky over
 * the "fireworks" spot, night falls and the show plays, with words if there are any.
 * Afterwards the camera comes back to her, and he walks with her.
 */
export class FireworksShow implements FireworksPresenter {
  private readonly stage: FireworksStage;
  private readonly fireworks: Fireworks;
  private playing = false;

  constructor(stage: FireworksStage) {
    this.stage = stage;
    this.fireworks = new Fireworks(stage.scene);
  }

  get isPlaying(): boolean {
    return this.playing;
  }

  async play(action: FireworksAction): Promise<void> {
    if (this.playing) return;
    this.playing = true;
    const { scene, map, dialogue } = this.stage;
    const { her, him } = this.stage.players();
    const reduced = this.stage.reducedMotion();
    const wasFollowing = this.stage.companion.hold();
    this.stage.setScripted(true);
    her.stop();
    let sky: Phaser.GameObjects.Image | undefined;
    try {
      // Off to where they watch from, side by side.
      const mine = map.spots[FIREWORKS_HER_SPOT];
      if (mine) {
        await fade(scene, 'out');
        const feet = feetOnTile(mine.x, mine.y);
        her.placeAt(feet.x, feet.y, mine.facing);
        if (him) {
          const his = map.spots[FIREWORKS_HIM_SPOT] ?? {
            x: mine.x + 1,
            y: mine.y,
            facing: mine.facing,
          };
          const at = feetOnTile(his.x, his.y);
          him.placeAt(at.x, at.y, his.facing);
        }
        await fade(scene, 'in');
      }

      // The camera rises from the two of them to the sky over the castle, and the sky
      // darkens to night.
      const center = this.center(her);
      const camera = { x: her.x, y: her.y };
      const goal = { x: center.x, y: center.y + LOOK_BELOW };
      this.stage.focus(camera);
      if (reduced) Object.assign(camera, goal);
      else scene.tweens.add({ targets: camera, ...goal, duration: PAN_MS, ease: 'Sine.easeInOut' });
      sky = this.showSky(center);

      this.stage.setLight('night', reduced ? DUSK_MS / 2 : DUSK_MS);
      await wait(scene, reduced ? BEFORE_SHOW_MS / 3 : BEFORE_SHOW_MS);
      const show = this.fireworks.play(center, { reduced });
      const words =
        action.pages.length === 0
          ? Promise.resolve()
          : wait(scene, WORDS_AFTER_MS).then(() =>
              dialogue.show({
                lines: toDialogueLines({ ...action, type: 'dialogue' }, this.stage.characters),
                // The pages turn by themselves during the show; after it, as usual.
                autoAdvance: () => this.fireworks.isPlaying,
              }),
            );
      await Promise.all([show, words]);
    } finally {
      this.fireworks.stop();
      if (sky) this.hideSky(sky);
      this.stage.focus(her.sprite);
      this.stage.restoreLight();
      this.stage.setScripted(false);
      this.stage.companion.resume(wasFollowing);
      this.playing = false;
    }
  }

  /** Call every frame, before the dialogue gets its input. Escape ends the show. */
  update(deltaMs: number): void {
    if (this.fireworks.isPlaying && this.stage.actions.consume('cancel')) {
      this.fireworks.stop();
      if (this.stage.dialogue.isOpen) this.stage.dialogue.close();
    }
    this.fireworks.update(deltaMs);
  }

  destroy(): void {
    this.fireworks.destroy();
  }

  /** The night sky behind the fireworks, fading in. */
  private showSky(center: Point): Phaser.GameObjects.Image {
    const { scene } = this.stage;
    if (!scene.textures.exists(SKY.texture)) paintSky(scene.textures);
    const bottom = center.y + SKY.below;
    this.stage.hideGlowsAbove(bottom - SKY.fade / 2);
    const sky = scene.add
      .image(center.x, bottom, SKY.texture)
      .setOrigin(0.5, 1)
      // In front of everything behind its bottom edge, behind everything before it.
      .setDepth(bottom)
      .setAlpha(0);
    scene.tweens.add({ targets: sky, alpha: 1, duration: SKY.inMs, ease: 'Sine.easeIn' });
    return sky;
  }

  private hideSky(sky: Phaser.GameObjects.Image): void {
    this.stage.scene.tweens.add({
      targets: sky,
      alpha: 0,
      duration: SKY.outMs,
      onComplete: () => {
        sky.destroy();
        if (!this.playing) this.stage.hideGlowsAbove(undefined);
      },
    });
  }

  /** Where the fireworks go off: the map's "fireworks" spot, or just above her. */
  private center(her: Character): Point {
    const tile = GAME_CONFIG.tileSize;
    const spot = this.stage.map.spots[FIREWORKS_SPOT];
    return spot
      ? { x: (spot.x + 0.5) * tile, y: (spot.y + 0.5) * tile }
      : { x: her.x, y: her.y - 150 };
  }
}

/** A night sky: deep blue, darker toward the top, with stars, fading out at the bottom. */
function paintSky(textures: Phaser.Textures.TextureManager): void {
  const texture = textures.createCanvas(SKY.texture, SKY.width, SKY.height);
  if (!texture) return;
  const ctx = texture.getContext();
  const blue = ctx.createLinearGradient(0, 0, 0, SKY.height);
  blue.addColorStop(0, '#05071a');
  blue.addColorStop(1, '#1b2150');
  ctx.fillStyle = blue;
  ctx.fillRect(0, 0, SKY.width, SKY.height);
  const rng = createRng(1956);
  for (let i = 0; i < 90; i++) {
    const x = Math.floor(rng() * SKY.width);
    const y = Math.floor(rng() * (SKY.height - SKY.fade - 20));
    ctx.fillStyle = rng() < 0.2 ? '#fff3c4' : '#dfe6ff';
    ctx.globalAlpha = 0.35 + rng() * 0.6;
    ctx.fillRect(x, y, 1, 1);
  }
  ctx.globalAlpha = 1;
  // Fade out over the bottom. (The mask covers the whole canvas: 'destination-in' clears
  // whatever it doesn't cover.)
  ctx.globalCompositeOperation = 'destination-in';
  const fade = ctx.createLinearGradient(0, 0, 0, SKY.height);
  fade.addColorStop(0, 'rgba(0, 0, 0, 1)');
  fade.addColorStop(1 - SKY.fade / SKY.height, 'rgba(0, 0, 0, 1)');
  fade.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = fade;
  ctx.fillRect(0, 0, SKY.width, SKY.height);
  ctx.globalCompositeOperation = 'source-over';
  texture.refresh();
}

function wait(scene: Phaser.Scene, ms: number): Promise<void> {
  return new Promise((resolve) => scene.time.delayedCall(ms, () => resolve()));
}
