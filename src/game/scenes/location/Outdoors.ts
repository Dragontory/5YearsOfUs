import * as Phaser from 'phaser';
import { TextureKeys } from '../../art/textureKeys';
import { LEAF_COLORS } from '../../art/wildlifeArt';
import { GAME_CONFIG } from '../../config/gameConfig';
import type { MapDefinition } from '../../maps/mapTypes';
import { Depth } from '../../systems/depth';
import { createRng, type Rng } from '../../utils/random';

/** How many leaves are in the air at once. */
const LEAF_COUNT = 11;
/** How long a fallen leaf lies on the ground before it fades away (ms). */
const LEAF_REST_MS = 2600;

interface Leaf {
  readonly image: Phaser.GameObjects.Image;
  x: number;
  y: number;
  /** Where it will land (world y). */
  landY: number;
  fall: number;
  sway: number;
  phase: number;
  color: number;
  /** Time left lying on the ground, or 0 while falling. */
  resting: number;
}

/**
 * The open air of an outdoor place: warm light over everything, and leaves drifting
 * down on a breeze that comes and goes. Leaves stay away when motion is reduced.
 */
export class Outdoors {
  private readonly scene: Phaser.Scene;
  private readonly overlays: Phaser.GameObjects.Image[] = [];
  private readonly leaves: Leaf[] = [];
  private readonly rng: Rng = createRng(4021);
  private elapsed = 0;
  private reducedMotion = false;

  constructor(scene: Phaser.Scene, map: MapDefinition) {
    this.scene = scene;
    if (map.light === 'afternoon') this.addAfternoonLight();
    if (map.leaves) {
      for (let i = 0; i < LEAF_COUNT; i++) {
        const image = scene.add.image(0, 0, TextureKeys.Leaf, 0).setVisible(false);
        const leaf: Leaf = {
          image,
          x: 0,
          y: 0,
          landY: 0,
          fall: 0,
          sway: 0,
          phase: 0,
          color: 0,
          resting: 0,
        };
        // Start scattered through the air, not all at the top.
        this.respawn(leaf, true);
        this.leaves.push(leaf);
      }
    }
  }

  setReducedMotion(reduced: boolean): void {
    this.reducedMotion = reduced;
    for (const leaf of this.leaves) leaf.image.setVisible(!reduced);
  }

  update(deltaMs: number): void {
    if (this.leaves.length === 0 || this.reducedMotion) return;
    const seconds = Math.min(deltaMs, 50) / 1000;
    this.elapsed += seconds;
    // The breeze: always a little, sometimes a gust.
    const wind = 9 + 7 * Math.sin(this.elapsed / 3.1) + 4 * Math.sin(this.elapsed / 1.3 + 1);
    const view = this.scene.cameras.main.worldView;
    for (const leaf of this.leaves) {
      if (leaf.resting > 0) {
        leaf.resting -= deltaMs;
        leaf.image.setAlpha(Math.max(0, Math.min(1, leaf.resting / 900)));
        if (leaf.resting <= 0) this.respawn(leaf, false);
        continue;
      }
      leaf.phase += seconds * 2.4;
      leaf.x += (wind + Math.cos(leaf.phase) * leaf.sway) * seconds;
      leaf.y += (leaf.fall + Math.sin(leaf.phase * 2) * 4) * seconds;
      // Fluttering: flat, then edge-on, flipping over as it turns.
      const turn = Math.floor(leaf.phase / 1.1) % 4;
      leaf.image
        .setFrame(leaf.color * 2 + (turn % 2))
        .setFlipX(turn >= 2)
        .setPosition(Math.round(leaf.x), Math.round(leaf.y));
      if (leaf.y >= leaf.landY) {
        // Down: it lies flat on the ground under everyone's feet, then fades.
        leaf.resting = LEAF_REST_MS;
        leaf.image.setFrame(leaf.color * 2).setDepth(Depth.Shadows - 0.5);
      } else if (leaf.x > view.right + 24 || leaf.y > view.bottom + 24) {
        this.respawn(leaf, false);
      }
    }
  }

  destroy(): void {
    for (const overlay of this.overlays) overlay.destroy();
    for (const leaf of this.leaves) leaf.image.destroy();
    this.overlays.length = 0;
    this.leaves.length = 0;
  }

  /** A new leaf above (or, at the start, anywhere in) the view, upwind. */
  private respawn(leaf: Leaf, anywhere: boolean): void {
    const view = this.scene.cameras.main.worldView;
    const width = view.width || GAME_CONFIG.width;
    const height = view.height || GAME_CONFIG.height;
    const rng = this.rng;
    leaf.x = view.x - 60 + rng() * (width + 40);
    leaf.y = anywhere ? view.y + rng() * height * 0.8 : view.y - 8 - rng() * 50;
    leaf.landY = Math.max(leaf.y + 30, view.y + height * (0.25 + rng() * 0.75));
    leaf.fall = 13 + rng() * 10;
    leaf.sway = 8 + rng() * 10;
    leaf.phase = rng() * Math.PI * 2;
    leaf.color = Math.floor(rng() * LEAF_COLORS.length);
    leaf.resting = 0;
    leaf.image
      .setAlpha(1)
      .setDepth(Depth.Overhead - 20)
      .setFrame(leaf.color * 2)
      .setPosition(Math.round(leaf.x), Math.round(leaf.y))
      .setVisible(!this.reducedMotion);
  }

  /**
   * Warm, low afternoon sun: a golden glow from the upper left over everything, and the
   * far corner a little cooler and dimmer. Fixed to the screen.
   */
  private addAfternoonLight(): void {
    const { width, height } = GAME_CONFIG;
    const glowKey = 'light-afternoon-glow';
    const toneKey = 'light-afternoon-tone';
    const textures = this.scene.textures;
    if (!textures.exists(glowKey)) {
      const glow = textures.createCanvas(glowKey, width, height);
      if (glow) {
        const ctx = glow.getContext();
        const gradient = ctx.createRadialGradient(-40, -70, 20, -40, -70, width * 1.15);
        gradient.addColorStop(0, 'rgba(255, 190, 105, 0.42)');
        gradient.addColorStop(0.45, 'rgba(255, 170, 90, 0.15)');
        gradient.addColorStop(1, 'rgba(255, 150, 80, 0)');
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, width, height);
        glow.refresh();
      }
    }
    if (!textures.exists(toneKey)) {
      const tone = textures.createCanvas(toneKey, width, height);
      if (tone) {
        const ctx = tone.getContext();
        const gradient = ctx.createLinearGradient(0, 0, width, height);
        gradient.addColorStop(0, 'rgb(255, 246, 230)');
        gradient.addColorStop(0.6, 'rgb(250, 238, 228)');
        gradient.addColorStop(1, 'rgb(222, 206, 222)');
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, width, height);
        tone.refresh();
      }
    }
    for (const [key, blend] of [
      [toneKey, Phaser.BlendModes.MULTIPLY],
      [glowKey, Phaser.BlendModes.ADD],
    ] as const) {
      this.overlays.push(
        this.scene.add
          .image(0, 0, key)
          .setOrigin(0, 0)
          .setScrollFactor(0)
          .setDepth(Depth.Overhead + 50)
          .setBlendMode(blend),
      );
    }
  }
}
