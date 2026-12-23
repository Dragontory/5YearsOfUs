import * as Phaser from 'phaser';
import { paintSkyLantern } from '../../art/gardenProps';
import { TextureKeys } from '../../art/textureKeys';
import type { CharacterDefinition } from '../../characters/types';
import type { MontageCard } from '../../content/memories';
import type { EndingContent, HandwrittenLetterContent } from '../../content/types';
import type { Character } from '../../entities/Character';
import type { EndingPresenter } from '../../interactions/actionHandlers';
import { toDialogueLines } from '../../interactions/dialogueLines';
import { sparkle } from '../../interactions/effects';
import type { MapLight } from '../../maps/mapTypes';
import type { ActionInput } from '../../systems/ActionInput';
import { FOLLOW_OFFSET_Y } from '../../systems/CameraFollow';
import { Depth } from '../../systems/depth';
import type { DialoguePresenter } from '../../ui/dialogue';
import type { AnniversaryCard, CardContent } from '../../ui/ending/AnniversaryCard';
import type { EndingChoice } from '../../ui/ending/EndingChoice';
import type { HandwrittenLetter } from '../../ui/ending/HandwrittenLetter';
import type { MemoryMontage } from '../../ui/ending/MemoryMontage';
import type { TitleReveal } from '../../ui/ending/TitleReveal';
import type { Point } from '../../utils/geometry';
import type { Companion } from './Companion';
import { currentMusic, playMusic, playSound } from '../../audio/soundBoard';

/** She comes this close to him (pixels, feet to feet), and the ending begins. */
export const REUNION_RADIUS = 44;
/** Where she stops first, beside him (pixels), before they walk to each other. */
const APPROACH_GAP = 34;
/** How far apart they stand to hug, and to hold hands (pixels between their middles). */
export const HUG_APART = 11;
export const HOLD_APART = 13;
/** Walking to each other, a little slower than usual (pixels per second). */
const STROLL_SPEED = 46;
/** The camera's close-up on the two of them. */
const CLOSE_UP_ZOOM = 2;
const ZOOM_IN_MS = 1400;
const ZOOM_OUT_MS = 3400;
const HUG_MS = 3800;
/** The light growing brighter, and the camera rising to the stars (ms). */
const BRIGHTEN_MS = 3600;
const RISE_MS = 4200;
const LINGER_MS = 2600;
const WORDS_AFTER_MS = 1200;
/** Lanterns let go into the sky. */
const SKY_LANTERNS = 14;
const SKY_LANTERN_TEXTURE = 'sky-lantern';
/** The camera coming back down to them after the card (ms). */
const RETURN_MS = 1800;

export interface ReunionStage {
  readonly scene: Phaser.Scene;
  readonly actions: ActionInput;
  readonly dialogue: DialoguePresenter;
  readonly characters: Readonly<Record<string, CharacterDefinition>>;
  readonly players: () => { readonly her: Character; readonly him?: Character };
  readonly companion: Pick<Companion, 'hold' | 'resume'>;
  /** True: the scene stops moving her by the controls. */
  readonly setScripted: (scripted: boolean) => void;
  readonly setCompanionCollision: (on: boolean) => void;
  /** Points the camera at something that moves (her sprite, or a point being panned). */
  readonly focus: (target: Point) => void;
  readonly setLight: (light: MapLight | undefined, fadeMs: number) => void;
  /** Back to the place's own light (enchanted, once the ending has been seen). */
  readonly restoreLight: () => void;
  /** The light as the ending leaves it. */
  readonly brightLight: MapLight;
  /** The sky over the garden: where the camera rises to, and its stars growing bright. */
  readonly sky: {
    readonly exists: boolean;
    readonly center: Point;
    setBright(bright: boolean): void;
  };
  readonly motes: { setBright(bright: boolean): void };
  /** Lights every light in the garden (at once). */
  readonly lightAll: () => void;
  readonly montage: Pick<MemoryMontage, 'play' | 'skip' | 'isPlaying'>;
  readonly title: Pick<TitleReveal, 'play' | 'skip' | 'hide' | 'isShowing'>;
  readonly card: Pick<AnniversaryCard, 'open' | 'update' | 'isOpen'>;
  /** The handwritten letter, after the card (if there is one). */
  readonly letter: Pick<HandwrittenLetter, 'open' | 'update' | 'isOpen'>;
  readonly handwritten: () => HandwrittenLetterContent | undefined;
  readonly choice: Pick<EndingChoice, 'ask' | 'update' | 'isOpen'>;
  readonly ending: EndingContent | undefined;
  readonly cardContent: () => CardContent;
  /** The memories she found, for the montage. */
  readonly montageCards: () => Promise<readonly MontageCard[]>;
  readonly seen: () => boolean;
  /** Records the ending as seen (and the chapter complete). */
  readonly markSeen: () => void;
  readonly reducedMotion: () => boolean;
}

interface Walk {
  readonly character: Character;
  readonly to: Point;
  readonly speed: number;
  /** Gives up (and puts them there) after this long, if something is in the way (ms). */
  remaining: number;
  readonly done: () => void;
}

/**
 * The ending, as a scene, in the anniversary garden. When she comes up to him: they walk
 * to each other, talk (the ending's `conversation`), hug, then turn hand in hand to the
 * gazebo and the sky. The camera, close on them for the hug, draws back as every light in
 * the garden grows brighter and lanterns drift up, and rises to the stars (the
 * `together` words, turning by themselves). Then the memories found along the way, the
 * title ("Happy 5 Years!") and the anniversary card. Afterwards the camera comes back to
 * them for the `afterwards` words, and she can stay in the garden as long as she likes.
 *
 * Escape moves on: from the garden part to the memories, from the memories to the title,
 * from the title to the card, and closes the card.
 */
export class Reunion implements EndingPresenter {
  private readonly stage: ReunionStage;
  private playing = false;
  /** The part in the garden (before the memories): Escape cuts it short. */
  private inWorld = false;
  private cut = false;
  private hurry: (() => void) | null = null;
  private readonly walks: Walk[] = [];
  private readonly tweens: Phaser.Tweens.Tween[] = [];
  private readonly lanterns: Phaser.GameObjects.GameObject[] = [];

  constructor(stage: ReunionStage) {
    this.stage = stage;
  }

  get isPlaying(): boolean {
    return this.playing;
  }

  /** The `ending` step: the first time, the ending; afterwards, a choice. */
  async offer(): Promise<void> {
    if (!this.stage.ending || this.playing) return;
    if (!this.stage.seen()) {
      await this.play();
      return;
    }
    const choice = await this.stage.choice.ask({ letter: this.stage.handwritten() !== undefined });
    if (choice === 'watch') await this.play();
    else if (choice === 'card') await this.readCard();
    else if (choice === 'letter') await this.readLetter();
  }

  /** The whole ending. */
  async play(): Promise<void> {
    const { him } = this.stage.players();
    if (this.playing || !him || !this.stage.ending) return;
    this.playing = true;
    this.cut = false;
    const { scene, dialogue } = this.stage;
    const { her } = this.stage.players();
    const reduced = this.stage.reducedMotion();
    const wasFollowing = this.stage.companion.hold();
    const camera = scene.cameras.main;
    // The ending's own music: the theme again, fuller, as she walks to him.
    const music = currentMusic();
    playMusic('ending', 3);
    this.stage.setScripted(true);
    this.stage.setCompanionCollision(false);
    her.stop();
    him.stop();
    // She meets him from whichever side she is on; they stand on his row.
    const side = her.x <= him.x ? -1 : 1;
    const meet = { x: him.x + (side * APPROACH_GAP) / 2, y: him.y };
    const view = { x: (her.x + him.x) / 2, y: (her.y + him.y) / 2 };
    try {
      this.inWorld = true;
      this.stage.focus(view);
      this.tween(view, { x: meet.x, y: meet.y }, 1200);

      // They walk to each other: she to his side, then the two of them together.
      him.faceToward(her.x, her.y);
      await this.walk(her, { x: him.x + side * APPROACH_GAP, y: him.y }, STROLL_SPEED);
      her.face(side < 0 ? 'right' : 'left');
      him.face(side < 0 ? 'left' : 'right');
      await this.pause(300);
      await Promise.all([
        this.walk(her, { x: meet.x + (side * HUG_APART) / 2, y: meet.y }, STROLL_SPEED * 0.7),
        this.walk(him, { x: meet.x - (side * HUG_APART) / 2, y: meet.y }, STROLL_SPEED * 0.7),
      ]);
      her.face(side < 0 ? 'right' : 'left');
      him.face(side < 0 ? 'left' : 'right');
      this.hearts(meet, 1);
      await this.pause(500);

      // Close on them, and they talk.
      if (!reduced && !this.cut) camera.zoomTo(CLOSE_UP_ZOOM, ZOOM_IN_MS, 'Sine.easeInOut', true);
      await this.pause(reduced ? 200 : ZOOM_IN_MS);
      const conversation = this.stage.ending.conversation;
      if (conversation && !this.cut) {
        await dialogue.show({ lines: toDialogueLines(conversation, this.stage.characters) });
      }

      // A hug: her a pixel behind him, so his arm is round her.
      this.hug(her, him, meet, side);
      this.hearts(meet, 4);
      await this.pause(HUG_MS);

      // Hand in hand, looking up at the gazebo and the stars.
      this.holdHands(her, him, meet, side);
      await this.pause(900);

      // The camera draws back, the garden grows brighter, lanterns drift up.
      if (!reduced && !this.cut) camera.zoomTo(1, ZOOM_OUT_MS, 'Sine.easeInOut', true);
      this.brighten(reduced);
      await this.pause(reduced ? 600 : ZOOM_OUT_MS);

      // Up to the stars, with the words (turning by themselves while they look).
      const skyward = this.skyView(meet);
      this.tween(view, skyward, reduced ? 0 : RISE_MS);
      const together = this.stage.ending.together;
      const words = this.pause(WORDS_AFTER_MS).then(() =>
        together && !this.cut
          ? dialogue.show({
              lines: toDialogueLines(together, this.stage.characters),
              autoAdvance: () => this.inWorld,
            })
          : undefined,
      );
      await Promise.all([this.pause((reduced ? 600 : RISE_MS) + LINGER_MS), words]);
      if (this.cut) this.finishWorld(her, him, meet, side, view);
      this.inWorld = false;

      // The memories, the title and the card.
      const cards = await this.stage.montageCards();
      await this.stage.montage.play(cards, { reducedMotion: reduced });
      const content = this.stage.cardContent();
      await this.stage.title.play(content.title, content.date, { reducedMotion: reduced });
      this.stage.markSeen();
      const card = this.stage.card.open(content, { reducedMotion: reduced });
      this.stage.title.hide();
      await card;
      // Then the handwritten letter, in its envelope.
      const handwritten = this.stage.handwritten();
      if (handwritten) await this.stage.letter.open(handwritten, { reducedMotion: reduced });

      // Back down to them.
      this.tween(view, { x: meet.x, y: meet.y }, reduced ? 0 : RETURN_MS);
      await wait(scene, reduced ? 200 : RETURN_MS);
      const afterwards = this.stage.ending.afterwards;
      if (afterwards) {
        await dialogue.show({ lines: toDialogueLines(afterwards, this.stage.characters) });
      }
    } finally {
      this.inWorld = false;
      this.hurry = null;
      this.stopMotion();
      resetZoom(camera);
      her.embrace(null);
      him.embrace(null);
      her.face(side < 0 ? 'right' : 'left');
      him.face(side < 0 ? 'left' : 'right');
      this.stage.sky.setBright(false);
      this.stage.motes.setBright(false);
      this.stage.restoreLight();
      this.stage.focus(her.sprite);
      this.stage.setCompanionCollision(true);
      this.stage.setScripted(false);
      this.stage.companion.resume(wasFollowing);
      playMusic(music, 4);
      this.playing = false;
    }
  }

  /** Call every frame, before the dialogue gets its input. Also walks them when walking. */
  update(deltaMs: number): void {
    this.updateWalks(deltaMs);
    if (!this.playing) {
      if (this.stage.choice.isOpen) this.stage.choice.update(this.stage.actions);
      return;
    }
    if (this.stage.card.isOpen || this.stage.letter.isOpen) return;
    if (!this.stage.actions.consume('cancel')) return;
    if (this.inWorld) {
      this.cut = true;
      if (this.stage.dialogue.isOpen) this.stage.dialogue.close();
      this.hurry?.();
    } else if (this.stage.montage.isPlaying) {
      this.stage.montage.skip();
    } else if (this.stage.title.isShowing) {
      this.stage.title.skip();
    }
  }

  /** Call every frame after the photo viewer: the card's own keys. */
  updateCard(): void {
    if (this.stage.card.isOpen) this.stage.card.update(this.stage.actions);
    else if (this.stage.letter.isOpen) this.stage.letter.update(this.stage.actions);
  }

  destroy(): void {
    this.stopMotion();
  }

  /** The card again, on its own. */
  /** The handwritten letter on its own (after the ending, from the choice). */
  private async readLetter(): Promise<void> {
    const handwritten = this.stage.handwritten();
    if (!handwritten) return;
    this.playing = true;
    this.stage.setScripted(true);
    try {
      await this.stage.letter.open(handwritten, { reducedMotion: this.stage.reducedMotion() });
    } finally {
      this.stage.setScripted(false);
      this.playing = false;
    }
  }

  private async readCard(): Promise<void> {
    this.playing = true;
    this.stage.setScripted(true);
    try {
      await this.stage.card.open(this.stage.cardContent(), {
        reducedMotion: this.stage.reducedMotion(),
      });
    } finally {
      this.stage.setScripted(false);
      this.playing = false;
    }
  }

  private hug(her: Character, him: Character, meet: Point, side: number): void {
    her.placeAt(meet.x + (side * HUG_APART) / 2, meet.y - 1, side < 0 ? 'right' : 'left');
    him.placeAt(meet.x - (side * HUG_APART) / 2, meet.y, side < 0 ? 'left' : 'right');
    her.embrace('hug');
    him.embrace('hug');
  }

  /** Side by side facing up, holding hands (whoever is on the left reaches right). */
  private holdHands(her: Character, him: Character, meet: Point, side: number): void {
    her.embrace(null);
    him.embrace(null);
    her.placeAt(meet.x + (side * HOLD_APART) / 2, meet.y, 'up');
    him.placeAt(meet.x - (side * HOLD_APART) / 2, meet.y, 'up');
    her.embrace(side < 0 ? 'hold-right' : 'hold-left');
    him.embrace(side < 0 ? 'hold-left' : 'hold-right');
  }

  /** The garden grows brighter: the light, the stars, the motes; lanterns drift up. */
  private brighten(reduced: boolean): void {
    this.stage.lightAll();
    this.stage.setLight(this.stage.brightLight, reduced ? 600 : BRIGHTEN_MS);
    this.stage.sky.setBright(true);
    this.stage.motes.setBright(true);
    if (!reduced) this.releaseLanterns(this.stage.players().her);
  }

  /** Everything the garden part would have done, at once (Escape). */
  private finishWorld(
    her: Character,
    him: Character,
    meet: Point,
    side: number,
    view: Point,
  ): void {
    this.stopWalks();
    this.holdHands(her, him, meet, side);
    resetZoom(this.stage.scene.cameras.main);
    this.stage.lightAll();
    this.stage.setLight(this.stage.brightLight, 0);
    this.stage.sky.setBright(true);
    this.stage.motes.setBright(true);
    Object.assign(view, this.skyView(meet));
  }

  /** Where the camera looks at the stars: the top of the garden, over the two of them. */
  private skyView(meet: Point): Point {
    const sky = this.stage.sky;
    // (The camera adds its usual offset to whatever it follows.)
    return sky.exists
      ? { x: meet.x, y: sky.center.y - FOLLOW_OFFSET_Y }
      : { x: meet.x, y: meet.y - 120 };
  }

  /** Lanterns let go from all round the garden, drifting up into the sky. */
  private releaseLanterns(from: Point): void {
    const { scene } = this.stage;
    if (!scene.textures.exists(SKY_LANTERN_TEXTURE)) {
      const art = paintSkyLantern();
      const texture = scene.textures.createCanvas(SKY_LANTERN_TEXTURE, art.width, art.height);
      if (texture) {
        art.draw(texture.getContext());
        texture.refresh();
      }
    }
    const view = scene.cameras.main.worldView;
    for (let i = 0; i < SKY_LANTERNS; i++) {
      // Spread across the screen, let go from the garden round the two of them.
      const x = view.centerX + ((i + 0.5) / SKY_LANTERNS - 0.5) * 440 + (Math.random() - 0.5) * 20;
      const y = from.y - 10 + Math.random() * 70;
      const lantern = scene.add.image(x, y, SKY_LANTERN_TEXTURE).setDepth(Depth.Overhead + 51);
      const glow = scene.add
        .image(x, y, TextureKeys.LightGlow)
        .setScale(0.42)
        .setTint(0xffb860)
        .setBlendMode(Phaser.BlendModes.ADD)
        .setDepth(Depth.Overhead + 52)
        .setAlpha(0.8);
      this.lanterns.push(lantern, glow);
      const duration = 11000 + Math.random() * 4000;
      const sway = 5 + Math.random() * 7;
      // In a scattered order, so they don't go up left to right.
      const delay = ((i * 7) % SKY_LANTERNS) * 330;
      lantern.setAlpha(0);
      glow.setAlpha(0);
      this.tweens.push(
        scene.tweens.add({
          targets: [lantern, glow],
          y: -16,
          duration,
          delay,
          ease: 'Linear',
          onUpdate: (tween) => {
            const t = tween.progress;
            const dx = Math.sin(t * Math.PI * 3 + i) * sway;
            lantern.x = Math.round(x + dx);
            glow.x = lantern.x;
            const fade = t < 0.06 ? t / 0.06 : t > 0.9 ? (1 - t) / 0.1 : 1;
            lantern.setAlpha(fade);
            glow.setAlpha(fade * 0.8);
          },
          onComplete: () => {
            lantern.destroy();
            glow.destroy();
          },
        }),
      );
    }
  }

  /** Little hearts float up over them. */
  private hearts(at: Point, count: number): void {
    const { scene } = this.stage;
    playSound('hearts', { volume: count > 1 ? 1 : 0.7 });
    for (let i = 0; i < count; i++) {
      const heart = scene.add
        .image(at.x + (Math.random() - 0.5) * 14, at.y - 30, TextureKeys.Heart)
        .setDepth(Depth.Overhead - 1)
        .setAlpha(0);
      this.tweens.push(
        scene.tweens.add({
          targets: heart,
          y: heart.y - 18,
          alpha: { from: 1, to: 0 },
          delay: i * 420,
          duration: 1500,
          ease: 'Sine.easeOut',
          onComplete: () => heart.destroy(),
        }),
      );
    }
    if (count > 1) sparkle(scene, { x: at.x - 16, y: at.y - 34, width: 32, height: 30 });
  }

  /** Walks a character straight to a point (or puts them there, cut short). */
  private walk(character: Character, to: Point, speed: number): Promise<void> {
    const distance = Math.hypot(to.x - character.x, to.y - character.y);
    if (this.cut || distance < 1) {
      character.placeAt(to.x, to.y);
      return Promise.resolve();
    }
    return new Promise((resolve) => {
      this.walks.push({
        character,
        to,
        speed,
        remaining: (distance / speed) * 1000 + 1500,
        done: resolve,
      });
    });
  }

  private updateWalks(deltaMs: number): void {
    for (const walk of [...this.walks]) {
      const { character, to } = walk;
      const dx = to.x - character.x;
      const dy = to.y - character.y;
      const distance = Math.hypot(dx, dy);
      walk.remaining -= deltaMs;
      const step = (walk.speed * Math.min(deltaMs, 50)) / 1000;
      if (this.cut || distance <= Math.max(1, step) || walk.remaining <= 0) {
        character.stop();
        character.placeAt(to.x, to.y);
        this.walks.splice(this.walks.indexOf(walk), 1);
        walk.done();
        continue;
      }
      character.move({ x: dx / distance, y: dy / distance }, walk.speed);
    }
  }

  private stopWalks(): void {
    for (const walk of this.walks.splice(0)) {
      walk.character.stop();
      walk.character.placeAt(walk.to.x, walk.to.y);
      walk.done();
    }
  }

  private stopMotion(): void {
    this.stopWalks();
    for (const tween of this.tweens.splice(0)) tween.stop();
    for (const lantern of this.lanterns.splice(0)) lantern.destroy();
  }

  /** Moves a point (the camera's target) over `ms`; at once when cut short. */
  private tween(target: Point, to: Point, ms: number): void {
    if (this.cut || ms <= 0) {
      Object.assign(target, to);
      return;
    }
    this.tweens.push(
      this.stage.scene.tweens.add({
        targets: target,
        x: to.x,
        y: to.y,
        duration: ms,
        ease: 'Sine.easeInOut',
      }),
    );
  }

  /** Waits, unless Escape cuts the garden part short. */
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

/** Back to the usual zoom, at once (stopping a zoom under way). */
function resetZoom(camera: Phaser.Cameras.Scene2D.Camera): void {
  camera.zoomEffect.reset();
  camera.setZoom(1);
}

function wait(scene: Phaser.Scene, ms: number): Promise<void> {
  return new Promise((resolve) => scene.time.delayedCall(ms, () => resolve()));
}
