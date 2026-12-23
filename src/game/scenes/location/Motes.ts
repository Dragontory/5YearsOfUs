import * as Phaser from 'phaser';
import { paintMote } from '../../art/starrySkyArt';
import { GAME_CONFIG } from '../../config/gameConfig';
import type { MapDefinition } from '../../maps/mapTypes';
import { Depth } from '../../systems/depth';
import { createRng, type Rng } from '../../utils/random';

const MOTE_TEXTURE = 'fx-mote';
/** Their colors: rose, gold, pale blue and lilac light. */
const MOTE_COLORS = [0xffa8d8, 0xffd98a, 0xa8e4ff, 0xd8c0ff] as const;

interface Mote {
  readonly image: Phaser.GameObjects.Image;
  x: number;
  y: number;
  rise: number;
  sway: number;
  phase: number;
  /** Seconds lived, and how long it lives. */
  age: number;
  life: number;
}

/**
 * Little motes of light drifting slowly up from the flowers of the anniversary garden
 * (the map's `motes`), swaying as they rise, glowing and fading. They can wait until the
 * garden has lit up, and come thicker for the ending. None with reduced motion.
 */
export class Motes {
  private readonly scene: Phaser.Scene;
  private readonly motes: Mote[] = [];
  private readonly rng: Rng = createRng(1405);
  private reduced = false;
  private shown = true;
  /** How strongly they glow (1 usually, more for the ending). */
  private glow = 1;

  constructor(scene: Phaser.Scene, map: MapDefinition) {
    this.scene = scene;
    if (map.motes === 0) return;
    if (!scene.textures.exists(MOTE_TEXTURE)) {
      const art = paintMote();
      const texture = scene.textures.createCanvas(MOTE_TEXTURE, art.width, art.height);
      if (texture) {
        art.draw(texture.getContext());
        texture.refresh();
      }
    }
    for (let i = 0; i < map.motes; i++) {
      const image = scene.add
        .image(0, 0, MOTE_TEXTURE)
        .setDepth(Depth.Overhead + 53)
        .setBlendMode(Phaser.BlendModes.ADD)
        .setTint(MOTE_COLORS[i % MOTE_COLORS.length] ?? 0xffffff)
        .setAlpha(0);
      const mote: Mote = { image, x: 0, y: 0, rise: 0, sway: 0, phase: 0, age: 0, life: 1 };
      this.respawn(mote, true);
      this.motes.push(mote);
    }
  }

  setReducedMotion(reduced: boolean): void {
    this.reduced = reduced;
    this.apply();
  }

  /** Shows or hides them (hidden until the garden lights up). */
  setShown(shown: boolean): void {
    this.shown = shown;
    this.apply();
  }

  /** Brighter, for the ending (false: as usual). */
  setBright(bright: boolean): void {
    this.glow = bright ? 1.6 : 1;
  }

  update(deltaMs: number): void {
    if (this.reduced || !this.shown) return;
    const seconds = Math.min(deltaMs, 50) / 1000;
    for (const mote of this.motes) {
      mote.age += seconds;
      if (mote.age >= mote.life) {
        this.respawn(mote, false);
        continue;
      }
      mote.phase += seconds * 1.3;
      mote.y -= mote.rise * seconds;
      mote.x += Math.sin(mote.phase) * mote.sway * seconds;
      // Fade in, glow, fade out.
      const t = mote.age / mote.life;
      const alpha = Math.min(1, Math.sin(t * Math.PI) * 0.75 * this.glow);
      mote.image.setPosition(Math.round(mote.x), Math.round(mote.y)).setAlpha(alpha);
    }
  }

  destroy(): void {
    for (const mote of this.motes) mote.image.destroy();
    this.motes.length = 0;
  }

  private apply(): void {
    const visible = this.shown && !this.reduced;
    for (const mote of this.motes) mote.image.setVisible(visible);
  }

  /** A new mote somewhere in view (low on the screen, to rise through it). */
  private respawn(mote: Mote, anywhere: boolean): void {
    const view = this.scene.cameras.main.worldView;
    const width = view.width || GAME_CONFIG.width;
    const height = view.height || GAME_CONFIG.height;
    mote.x = view.x + this.rng() * width;
    mote.y = view.y + (anywhere ? this.rng() : 0.45 + this.rng() * 0.6) * height;
    mote.rise = 6 + this.rng() * 8;
    mote.sway = 4 + this.rng() * 6;
    mote.phase = this.rng() * Math.PI * 2;
    mote.age = anywhere ? this.rng() * 4 : 0;
    mote.life = 5 + this.rng() * 4;
    mote.image.setAlpha(0);
  }
}
