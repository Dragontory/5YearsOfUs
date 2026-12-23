import * as Phaser from 'phaser';
import { toCanvas } from '../art/canvasArt';
import type { PixelBuffer } from '../art/pixelBuffer';
import { TextureKeys } from '../art/textureKeys';
import {
  paintCloud,
  paintFirefly,
  paintFloatingHeart,
  paintHills,
  paintMeadow,
  paintPetal,
  paintTitleSky,
  paintTwinkle,
} from '../art/titleArt';
import { COMPANION_CHARACTER, PLAYER_CHARACTER } from '../config/characters';
import { GAME_CONFIG } from '../config/gameConfig';
import { CHAPTERS } from '../content/locations';
import { Character } from '../entities/Character';
import { getServices } from '../services';
import { createRng } from '../utils/random';
import { travelTo } from './location/travel';
import type { MenuChoice, MenuSceneData } from './MenuScene';
import { SceneKeys } from './sceneKeys';

const TitleTextures = {
  Sky: 'title-sky',
  HillsFar: 'title-hills-far',
  HillsNear: 'title-hills-near',
  Meadow: 'title-meadow',
  Petal: 'title-petal',
  Firefly: 'title-firefly',
  Twinkle: 'title-twinkle',
  Heart: 'title-heart',
} as const;
const cloudKey = (i: number): string => `title-cloud-${i}`;

const FADE_COLOR = [27, 20, 36] as const;
const SUN = { x: 356, y: 150 };
/** Where they stand, side by side, in the middle of the meadow. */
const COUPLE_Y = 232;

interface Cloud {
  readonly image: Phaser.GameObjects.Image;
  readonly speed: number;
}

/**
 * The title screen: the two of them on a meadow at sunset, with drifting clouds,
 * twinkling stars, petals and fireflies. The menu itself is HTML (MenuScene) over it.
 * With reduced motion the scene is still.
 */
export class TitleScene extends Phaser.Scene {
  private clouds: Cloud[] = [];
  private twinkles: Phaser.Tweens.Tween[] = [];
  private emitters: Phaser.GameObjects.Particles.ParticleEmitter[] = [];
  private heartTimer: Phaser.Time.TimerEvent | null = null;
  private reducedMotion = false;
  private leaving = false;

  constructor() {
    super(SceneKeys.Title);
  }

  create(): void {
    const services = getServices(this);
    const { width, height } = GAME_CONFIG;
    this.clouds = [];
    this.twinkles = [];
    this.emitters = [];
    this.leaving = false;
    services.touchControls.setSuppressed(true);
    services.titleCard.hide();
    // The game's theme (heard from her first key press or tap; browsers wait for one).
    services.audio.playMusic('title', 1.5);
    services.audio.setAmbience(null);
    createTitleTextures(this.textures);

    this.add.image(0, 0, TitleTextures.Sky).setOrigin(0, 0);
    const rng = createRng(7);
    for (let i = 0; i < 16; i++) {
      const star = this.add.image(
        Math.round(rng() * width),
        Math.round(4 + rng() * 80),
        TitleTextures.Twinkle,
      );
      this.twinkles.push(
        this.tweens.add({
          targets: star,
          alpha: { from: 1, to: 0.2 },
          duration: 900 + rng() * 1400,
          delay: rng() * 2000,
          yoyo: true,
          repeat: -1,
          ease: 'Sine.easeInOut',
        }),
      );
    }
    for (let i = 0; i < 4; i++) {
      const image = this.add.image(Math.round(rng() * width), 28 + i * 18, cloudKey(i));
      this.clouds.push({ image, speed: 2 + rng() * 3 });
    }
    this.add.image(0, 136, TitleTextures.HillsFar).setOrigin(0, 0);
    this.add.image(0, 168, TitleTextures.HillsNear).setOrigin(0, 0);
    this.add.image(0, 192, TitleTextures.Meadow).setOrigin(0, 0);
    this.add.image(30, 250, TextureKeys.Tree).setOrigin(0.5, 1);
    this.add.image(454, 256, TextureKeys.Tree).setOrigin(0.5, 1);
    this.add.image(78, 262, TextureKeys.Bush).setOrigin(0.5, 1);
    this.add.image(410, 266, TextureKeys.Bush).setOrigin(0.5, 1);

    const { characters } = services.content;
    const her = characters[PLAYER_CHARACTER];
    const him = characters[COMPANION_CHARACTER];
    if (her) new Character(this, her, 226, COUPLE_Y, { facing: 'right', immovable: true });
    if (him) new Character(this, him, 254, COUPLE_Y, { facing: 'left', immovable: true });

    this.emitters.push(
      this.add.particles(0, 0, TitleTextures.Petal, {
        x: { min: -40, max: width },
        y: -6,
        lifespan: 14000,
        speedX: { min: 6, max: 16 },
        speedY: { min: 10, max: 18 },
        frequency: 900,
        alpha: { start: 1, end: 0.3 },
      }),
      this.add.particles(0, 0, TitleTextures.Firefly, {
        x: { min: 0, max: width },
        y: { min: 214, max: height },
        lifespan: { min: 3500, max: 6000 },
        speedX: { min: -4, max: 4 },
        speedY: { min: -9, max: -3 },
        alpha: { values: [0, 1, 0.4, 1, 0] },
        frequency: 450,
      }),
    );
    this.heartTimer = this.time.addEvent({
      delay: 4200,
      startAt: 2600,
      loop: true,
      callback: () => this.floatHeart(),
    });

    const { preferences } = services;
    this.applyMotion(preferences.reducedMotion);
    const unsubscribe = preferences.onChange(() => this.applyMotion(preferences.reducedMotion));
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      unsubscribe();
      this.scene.stop(SceneKeys.Menu);
    });

    this.cameras.main.fadeIn(700, ...FADE_COLOR);
    this.scene.launch(SceneKeys.Menu, {
      mode: 'title',
      onChoice: (choice) => this.onChoice(choice),
    } satisfies MenuSceneData);
  }

  override update(_time: number, delta: number): void {
    if (this.reducedMotion) return;
    const { width } = GAME_CONFIG;
    for (const cloud of this.clouds) {
      const { image } = cloud;
      image.x += (cloud.speed * delta) / 1000;
      if (image.x - image.width / 2 > width) image.x = -image.width / 2;
    }
  }

  private onChoice(choice: MenuChoice): void {
    if (this.leaving) return;
    if (choice.type !== 'continue' && choice.type !== 'new-adventure') return;
    this.leaving = true;
    const { progress } = getServices(this);
    this.cameras.main.fadeOut(600, ...FADE_COLOR);
    this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
      this.scene.stop(SceneKeys.Menu);
      if (choice.type === 'continue') {
        const start = progress.start();
        void travelTo(this, start.location, start.position ? { position: start.position } : {});
      } else {
        const first = CHAPTERS[0];
        if (first) void travelTo(this, first, {});
      }
    });
  }

  private floatHeart(): void {
    if (this.reducedMotion) return;
    const heart = this.add.image(240, COUPLE_Y - 30, TitleTextures.Heart).setAlpha(0);
    this.tweens.add({
      targets: heart,
      y: heart.y - 22,
      alpha: { values: [0, 1, 1, 0] },
      duration: 2600,
      ease: 'Sine.easeOut',
      onComplete: () => heart.destroy(),
    });
  }

  private applyMotion(reduced: boolean): void {
    this.reducedMotion = reduced;
    for (const emitter of this.emitters) {
      emitter.emitting = !reduced;
      if (reduced) emitter.killAll();
    }
    for (const tween of this.twinkles) {
      if (reduced) tween.pause();
      else tween.resume();
    }
    if (this.heartTimer) this.heartTimer.paused = reduced;
  }
}

/** Paints the title screen's art once (it is only needed here). */
function createTitleTextures(textures: Phaser.Textures.TextureManager): void {
  if (textures.exists(TitleTextures.Sky)) return;
  const { width } = GAME_CONFIG;
  const add = (key: string, art: PixelBuffer): void => {
    textures.addCanvas(key, toCanvas(art));
  };
  add(TitleTextures.Sky, paintTitleSky(width, 200, SUN));
  add(
    TitleTextures.HillsFar,
    paintHills(
      width,
      70,
      { fill: '#5b3f72', rim: '#8a5f8f', shade: '#4d3563' },
      (x) => 16 + 8 * Math.sin(x / 41) + 5 * Math.sin(x / 17 + 2),
    ),
  );
  add(
    TitleTextures.HillsNear,
    paintHills(
      width,
      50,
      { fill: '#3f6662', rim: '#6c9277', shade: '#365753' },
      (x) => 12 + 7 * Math.sin(x / 29 + 1) + 3 * Math.sin(x / 11),
    ),
  );
  add(TitleTextures.Meadow, paintMeadow(width, 78));
  add(TitleTextures.Petal, paintPetal());
  add(TitleTextures.Firefly, paintFirefly());
  add(TitleTextures.Twinkle, paintTwinkle());
  add(TitleTextures.Heart, paintFloatingHeart());
  [
    [44, 12],
    [60, 14],
    [34, 10],
    [52, 12],
  ].forEach(([w, h], i) => add(cloudKey(i), paintCloud(w ?? 40, h ?? 12, 31 + i * 17)));
}
