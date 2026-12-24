import { getServices } from '../../services';
import * as Phaser from 'phaser';
import type { PixelBuffer } from '../../art/pixelBuffer';
import {
  SHOOTING_STAR_ART,
  paintNightSky,
  paintShootingStar,
  paintTwinkle,
} from '../../art/starrySkyArt';
import { GAME_CONFIG } from '../../config/gameConfig';
import type { MapDefinition } from '../../maps/mapTypes';
import { Depth } from '../../systems/depth';
import { createRng, type Rng } from '../../utils/random';

const TWINKLE_TEXTURE = 'sky-twinkle';
const SHOOTING_TEXTURE = 'sky-shooting-star';
/** Stars that twinkle over the picture, per 1000 square pixels of sky. */
const TWINKLES_PER_KPX = 0.45;
/** Seconds between shooting stars, and how long one takes to cross. */
const SHOOTING_EVERY_S = { calm: [7, 13], bright: [1.6, 3.2] } as const;
const SHOOTING_MS = 700;
/** The twinkles and shooting stars are drawn over the night's light (so they shine). */
const OVER_THE_LIGHT = Depth.Overhead + 53;

interface Twinkle {
  readonly image: Phaser.GameObjects.Image;
  readonly period: number;
  readonly phase: number;
  readonly strength: number;
}

/**
 * The starry sky over the top rows of the anniversary garden (the map's `starrySky`): a
 * night of stars, a crescent moon and the milky way above far hills, some stars
 * twinkling, and now and then a shooting star. It can come out slowly (the garden
 * revealing itself as she arrives) and grow brighter (the ending). The stars hold still
 * and nothing shoots across with reduced motion.
 */
export class StarrySky {
  private readonly scene: Phaser.Scene;
  private readonly picture: Phaser.GameObjects.Image | undefined;
  private readonly twinkles: Twinkle[] = [];
  private readonly rng: Rng = createRng(2511);
  private readonly width: number;
  private readonly height: number;
  private shooting: Phaser.GameObjects.Image | undefined;
  private nextShootingS = 4;
  private clock = 0;
  private reduced = false;
  /** How visible the sky is (0 hidden, 1 out), and how bright its stars (1 calm, 2 bright). */
  private visibility = 1;
  private brightness = 1;
  private fadeTween: Phaser.Tweens.Tween | undefined;

  constructor(scene: Phaser.Scene, map: MapDefinition) {
    this.scene = scene;
    const tile = GAME_CONFIG.tileSize;
    this.width = map.width * tile;
    this.height = (map.starrySky ?? 0) * tile;
    if (!map.starrySky) return;
    const key = `sky-${map.id}-stars`;
    addTexture(scene, key, () => paintNightSky(this.width, this.height, map.width * 7 + 11));
    addTexture(scene, TWINKLE_TEXTURE, paintTwinkle);
    addTexture(scene, SHOOTING_TEXTURE, paintShootingStar);
    this.picture = scene.add
      .image(0, 0, key)
      .setOrigin(0, 0)
      .setDepth(Depth.Ground + 2);
    const count = Math.round(((this.width * (this.height - 24)) / 1000) * TWINKLES_PER_KPX);
    for (let i = 0; i < count; i++) {
      const image = scene.add
        .image(
          Math.round(this.rng() * this.width),
          Math.round(4 + this.rng() * (this.height - 30)),
          TWINKLE_TEXTURE,
        )
        .setDepth(OVER_THE_LIGHT)
        .setBlendMode(Phaser.BlendModes.ADD)
        .setAlpha(0);
      this.twinkles.push({
        image,
        period: 1.6 + this.rng() * 3.4,
        phase: this.rng() * Math.PI * 2,
        strength: 0.45 + this.rng() * 0.55,
      });
    }
    this.shooting = scene.add
      .image(0, 0, SHOOTING_TEXTURE)
      .setDepth(OVER_THE_LIGHT)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setVisible(false);
    this.apply();
  }

  get exists(): boolean {
    return this.picture !== undefined;
  }

  /** The middle of the sky (world pixels), for the camera to look at. */
  get center(): { x: number; y: number } {
    return { x: this.width / 2, y: this.height / 2 };
  }

  setReducedMotion(reduced: boolean): void {
    this.reduced = reduced;
    if (reduced) this.shooting?.setVisible(false);
    this.apply();
  }

  /** Hides the sky (it comes out later, with `comeOut`). */
  hide(): void {
    this.fadeTween?.stop();
    this.visibility = 0;
    this.apply();
  }

  /** The stars come out over `ms` (at once with reduced motion, or 0). */
  comeOut(ms: number): void {
    this.fadeTween?.stop();
    if (ms <= 0 || this.reduced || !this.picture) {
      this.visibility = 1;
      this.apply();
      return;
    }
    const state = { value: this.visibility };
    this.fadeTween = this.scene.tweens.add({
      targets: state,
      value: 1,
      duration: ms,
      ease: 'Sine.easeInOut',
      onUpdate: () => {
        this.visibility = state.value;
        this.apply();
      },
    });
  }

  /** Brighter stars, and shooting stars more often (the ending); false: calm again. */
  setBright(bright: boolean): void {
    this.brightness = bright ? 2 : 1;
    if (bright) this.nextShootingS = Math.min(this.nextShootingS, 0.6);
    this.apply();
  }

  update(deltaMs: number): void {
    if (!this.picture) return;
    const seconds = Math.min(deltaMs, 50) / 1000;
    this.clock += seconds;
    this.apply();
    if (this.reduced || this.visibility < 0.5) return;
    this.nextShootingS -= seconds;
    if (this.nextShootingS <= 0) {
      this.shoot();
      const [low, high] = this.brightness > 1 ? SHOOTING_EVERY_S.bright : SHOOTING_EVERY_S.calm;
      this.nextShootingS = low + this.rng() * (high - low);
    }
  }

  destroy(): void {
    this.fadeTween?.stop();
    this.picture?.destroy();
    for (const twinkle of this.twinkles) twinkle.image.destroy();
    this.twinkles.length = 0;
    this.shooting?.destroy();
  }

  /** A shooting star streaks down across part of the sky. */
  private shoot(): void {
    const star = this.shooting;
    if (!star || star.visible) return;
    const x = this.width * (0.2 + this.rng() * 0.75);
    const y = 6 + this.rng() * (this.height * 0.35);
    const distance = 50 + this.rng() * 40;
    const slope = SHOOTING_STAR_ART.height / SHOOTING_STAR_ART.width;
    star.setPosition(x, y).setAlpha(0).setVisible(true);
    this.scene.tweens.add({
      targets: star,
      x: x - distance,
      y: y + distance * slope,
      alpha: { from: 1, to: 0 },
      duration: SHOOTING_MS,
      ease: 'Quad.easeIn',
      onComplete: () => star.setVisible(false),
    });
  }

  private apply(): void {
    this.picture?.setAlpha(this.visibility);
    for (const twinkle of this.twinkles) {
      const pulse = this.reduced
        ? 0.75
        : 0.5 + 0.5 * Math.sin((this.clock / twinkle.period) * Math.PI * 2 + twinkle.phase);
      const alpha = Math.min(
        1,
        twinkle.strength * pulse * this.visibility * (this.brightness > 1 ? 1.5 : 0.85),
      );
      twinkle.image.setAlpha(alpha).setVisible(alpha > 0.02);
    }
  }
}

function addTexture(scene: Phaser.Scene, key: string, paint: () => PixelBuffer): void {
  getServices(scene).placeTextures.claim(key);
  if (scene.textures.exists(key)) return;
  const art = paint();
  const texture = scene.textures.createCanvas(key, art.width, art.height);
  if (!texture) return;
  texture.getContext().putImageData(new ImageData(art.toRgba(), art.width, art.height), 0, 0);
  texture.refresh();
}
