import type * as Phaser from 'phaser';
import { TextureKeys } from '../../art/textureKeys';
import type { HandwrittenLetterContent, SecretContent } from '../../content/types';
import type { Character } from '../../entities/Character';
import type { SecretEndingPresenter } from '../../interactions/actionHandlers';
import { sparkle } from '../../interactions/effects';
import type { MapDefinition } from '../../maps/mapTypes';
import { feetOnTile } from '../../maps/placement';
import { SIT_HER_SPOT, SIT_HIM_SPOT } from '../../maps/spots';
import type { ActionInput } from '../../systems/ActionInput';
import { Depth } from '../../systems/depth';
import type { AnniversaryCard, CardContent } from '../../ui/ending/AnniversaryCard';
import type { HandwrittenLetter } from '../../ui/ending/HandwrittenLetter';
import type { TitleReveal } from '../../ui/ending/TitleReveal';
import type { Point } from '../../utils/geometry';
import type { Companion } from './Companion';
import { fade } from './fade';
import { currentMusic, playMusic, playSound } from '../../audio/soundBoard';

/** The map's spots for the five stars of the constellation, in the order they light. */
export const CONSTELLATION_SPOTS = [1, 2, 3, 4, 5].map((n) => `constellation-${n}`);
const STEP_MS = 160;
const HIS_BEAT_MS = 260;
const APART = 12;
const PAN_MS = 3000;
const STAR_MS = 750;
const AFTER_STARS_MS = 1800;
/** The closing words stay a while before fading (ms). */
const CLOSING_MS = 3200;
const LINE_COLOR = 0xffe7a0;

export interface SecretEndingStage {
  readonly scene: Phaser.Scene;
  readonly actions: ActionInput;
  readonly map: MapDefinition;
  readonly players: () => { readonly her: Character; readonly him?: Character };
  readonly companion: Pick<Companion, 'hold' | 'resume'>;
  readonly setScripted: (scripted: boolean) => void;
  readonly focus: (target: Point) => void;
  readonly sky: { setBright(bright: boolean): void };
  readonly book: Pick<AnniversaryCard, 'open' | 'isOpen'>;
  readonly letter: Pick<HandwrittenLetter, 'open' | 'isOpen'>;
  readonly title: Pick<TitleReveal, 'play' | 'hide' | 'skip' | 'isShowing'>;
  readonly content: () => SecretContent['nextChapter'];
  readonly seen: () => boolean;
  readonly markSeen: () => void;
  readonly reducedMotion: () => boolean;
}

interface Star {
  readonly image: Phaser.GameObjects.Image;
  readonly glow: Phaser.GameObjects.Image;
}

/**
 * The secret ending, at the open book in The Next Chapter. The first time: the two of
 * them sit down together on the bench, the camera rises to the sky, and five stars light
 * up there one by one, joined by lines into a constellation of their own (one for each
 * year). She leans on his shoulder. Then the book opens (secrets.json's `nextChapter`:
 * its words and photos), then the handwritten letter if there is one, and last the
 * closing words ("This is not the end." / "Our adventure continues..."). After that,
 * the stars stay lit, and the book can be read again. Escape hurries each part along.
 */
export class SecretEnding implements SecretEndingPresenter {
  private readonly stage: SecretEndingStage;
  private readonly stars: Star[] = [];
  private readonly lines: Phaser.GameObjects.Graphics;
  private playing = false;
  private inWorld = false;
  private cut = false;
  private hurry: (() => void) | null = null;

  constructor(stage: SecretEndingStage) {
    this.stage = stage;
    const { scene, map } = stage;
    this.lines = scene.add.graphics().setDepth(Depth.Overhead + 53);
    for (const name of CONSTELLATION_SPOTS) {
      const spot = map.spots[name];
      if (!spot) continue;
      const x = spot.x * 16 + 8;
      const y = spot.y * 16 + 8;
      this.stars.push({
        image: scene.add
          .image(x, y, TextureKeys.BrightStar)
          .setDepth(Depth.Overhead + 54)
          .setVisible(false),
        glow: scene.add
          .image(x, y, TextureKeys.LightGlow)
          .setTint(LINE_COLOR)
          .setScale(18 / 32)
          .setBlendMode('ADD')
          .setDepth(Depth.Overhead + 53)
          .setAlpha(0.5)
          .setVisible(false),
      });
    }
  }

  get isPlaying(): boolean {
    return this.playing;
  }

  /** How many of the constellation's stars are lit (for tests and the dev overlay). */
  get lit(): number {
    return this.stars.filter((star) => star.image.visible).length;
  }

  /** The constellation already lit (the secret ending seen on an earlier visit). */
  showStars(): void {
    this.stars.forEach((_, index) => this.lightStar(index, false));
    this.drawLines(this.stars.length);
  }

  async play(): Promise<void> {
    if (this.playing) return;
    this.playing = true;
    this.cut = false;
    const { scene } = this.stage;
    const { her, him } = this.stage.players();
    const reduced = this.stage.reducedMotion();
    const first = !this.stage.seen();
    const wasFollowing = this.stage.companion.hold();
    this.stage.setScripted(true);
    her.stop();
    // The game's theme, as on the title screen, under the stars.
    const music = currentMusic();
    playMusic('title', 3);
    let seated = false;
    try {
      if (first) {
        this.inWorld = true;
        await this.sitDown(her, him);
        seated = true;
        const camera = { x: her.x, y: her.y };
        this.stage.focus(camera);
        const middle = this.middle();
        if (middle) {
          const goal = { x: middle.x, y: middle.y + 50 };
          if (reduced || this.cut) Object.assign(camera, goal);
          else
            scene.tweens.add({
              targets: camera,
              ...goal,
              duration: PAN_MS,
              ease: 'Sine.easeInOut',
            });
          await this.pause(reduced ? 300 : PAN_MS);
        }
        this.stage.sky.setBright(true);
        for (let index = 0; index < this.stars.length; index++) {
          if (this.cut) break;
          this.lightStar(index, !reduced);
          playSound('star', { pitch: 1 + index * 0.12, volume: reduced ? 0.6 : 0.9 });
          this.drawLines(index + 1);
          await this.pause(reduced ? 150 : STAR_MS);
        }
        this.showStars();
        if (him) her.sitDown(him.x >= her.x ? 'lean-right' : 'lean-left');
        await this.pause(AFTER_STARS_MS);
        this.inWorld = false;
      }
      const content = this.stage.content();
      await this.stage.book.open(bookContent(content), { reducedMotion: reduced, variant: 'book' });
      const handwritten: HandwrittenLetterContent | undefined = content.handwritten;
      if (handwritten) await this.stage.letter.open(handwritten, { reducedMotion: reduced });
      const [title = '', subtitle = ''] = content.closing;
      if (title.trim() !== '' || subtitle.trim() !== '') {
        await this.stage.title.play(title, subtitle, { reducedMotion: reduced });
        await this.wait(CLOSING_MS);
        this.stage.title.hide();
      }
      this.stage.markSeen();
    } finally {
      this.inWorld = false;
      this.hurry = null;
      this.stage.title.hide();
      this.stage.sky.setBright(false);
      this.showStars();
      if (seated) {
        her.sitDown('crouch');
        him?.sitDown('crouch');
        await delay(scene, STEP_MS);
        her.sitDown(null);
        him?.sitDown(null);
      }
      this.stage.focus(her.sprite);
      this.stage.setScripted(false);
      this.stage.companion.resume(wasFollowing);
      playMusic(music, 3);
      this.playing = false;
    }
  }

  /** Call every frame (before the dialogue and the book get their input). */
  update(): void {
    if (!this.playing || this.stage.book.isOpen || this.stage.letter.isOpen) return;
    if (!this.stage.actions.consume('cancel')) return;
    if (this.inWorld) {
      this.cut = true;
      this.hurry?.();
    } else if (this.stage.title.isShowing) {
      this.stage.title.skip();
      this.hurry?.();
    }
  }

  destroy(): void {
    this.hurry?.();
  }

  /** Fades out, seats them side by side on the bench, and fades back in. */
  private async sitDown(her: Character, him: Character | undefined): Promise<void> {
    const { scene, map } = this.stage;
    const mine = map.spots[SIT_HER_SPOT];
    const facing = mine?.facing ?? 'up';
    await fade(scene, 'out');
    const hers = mine ? feetOnTile(mine.x, mine.y) : { x: her.x, y: her.y };
    const his = map.spots[SIT_HIM_SPOT];
    const himAt = his ? feetOnTile(his.x, his.y) : { x: hers.x + 16, y: hers.y };
    const pull =
      Math.max(0, (Math.abs(himAt.x - hers.x) - APART) / 2) * Math.sign(himAt.x - hers.x);
    her.placeAt(hers.x + pull, hers.y + 1, facing);
    him?.placeAt(himAt.x - pull, himAt.y, his?.facing ?? facing);
    await fade(scene, 'in');
    her.sitDown('crouch');
    await delay(scene, STEP_MS);
    her.sitDown('sit');
    if (him) {
      await delay(scene, HIS_BEAT_MS);
      him.sitDown('crouch');
      await delay(scene, STEP_MS);
      him.sitDown('sit');
    }
  }

  private middle(): Point | undefined {
    if (this.stars.length === 0) return undefined;
    const x = this.stars.reduce((sum, star) => sum + star.image.x, 0) / this.stars.length;
    const y = this.stars.reduce((sum, star) => sum + star.image.y, 0) / this.stars.length;
    return { x, y };
  }

  private lightStar(index: number, animate: boolean): void {
    const star = this.stars[index];
    if (!star || star.image.visible) return;
    star.image.setVisible(true);
    star.glow.setVisible(true);
    if (!animate) return;
    star.image.setScale(0.2);
    this.stage.scene.tweens.add({
      targets: star.image,
      scale: 1,
      duration: 420,
      ease: 'Back.easeOut',
    });
    this.stage.scene.tweens.add({
      targets: star.glow,
      alpha: { from: 1, to: 0.5 },
      scale: { from: 40 / 32, to: 18 / 32 },
      duration: 900,
    });
    sparkle(this.stage.scene, {
      x: star.image.x - 10,
      y: star.image.y - 6,
      width: 20,
      height: 14,
    });
  }

  /** Lines joining the first `count` stars, one after another. */
  private drawLines(count: number): void {
    this.lines.clear();
    this.lines.lineStyle(1, LINE_COLOR, 0.55);
    for (let i = 1; i < Math.min(count, this.stars.length); i++) {
      const from = this.stars[i - 1]!.image;
      const to = this.stars[i]!.image;
      this.lines.lineBetween(from.x, from.y, to.x, to.y);
    }
  }

  /** Waits in the world, unless Escape cuts it short. */
  private pause(ms: number): Promise<void> {
    if (this.cut) return Promise.resolve();
    return this.wait(ms);
  }

  /** Waits; Escape (through `hurry`) ends it early. */
  private wait(ms: number): Promise<void> {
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

/** The book, as the card shows it: its title on the cover and its pages inside. */
export function bookContent(content: SecretContent['nextChapter']): CardContent {
  return {
    title: content.title,
    headline: content.title,
    date: '',
    letter: content.pages,
    photos: content.photos,
    signature: '',
  };
}

function delay(scene: Phaser.Scene, ms: number): Promise<void> {
  return new Promise((resolve) => scene.time.delayedCall(ms, resolve));
}
