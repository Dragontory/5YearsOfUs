import * as Phaser from 'phaser';
import { TextureKeys } from '../../art/textureKeys';
import { LEAF_COLORS } from '../../art/wildlifeArt';
import { GAME_CONFIG } from '../../config/gameConfig';
import type { MapDefinition, MapLight } from '../../maps/mapTypes';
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
    if (map.light) this.addLight(map.light);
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

  /** Screen-sized light overlays for the map's light, painted once and cached. */
  private addLight(light: MapLight): void {
    const preset = LIGHTS[light];
    const { width, height } = GAME_CONFIG;
    const glowKey = `light-${light}-glow`;
    const toneKey = `light-${light}-tone`;
    const textures = this.scene.textures;
    if (!textures.exists(glowKey)) {
      const glow = textures.createCanvas(glowKey, width, height);
      if (glow) {
        const ctx = glow.getContext();
        const { x, y, stops } = preset.glow;
        const gradient = ctx.createRadialGradient(x, y, 20, x, y, width * 1.15);
        for (const [offset, color] of stops) gradient.addColorStop(offset, color);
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
        for (const [offset, color] of preset.tone) gradient.addColorStop(offset, color);
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, width, height);
        if (preset.vignette) {
          // Softly darker toward the corners, like an old photograph.
          const edge = ctx.createRadialGradient(
            width / 2,
            height / 2,
            height * 0.45,
            width / 2,
            height / 2,
            width * 0.62,
          );
          edge.addColorStop(0, 'rgb(255, 255, 255)');
          edge.addColorStop(1, preset.vignette);
          ctx.globalCompositeOperation = 'multiply';
          ctx.fillStyle = edge;
          ctx.fillRect(0, 0, width, height);
          ctx.globalCompositeOperation = 'source-over';
        }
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

type ColorStops = ReadonlyArray<readonly [number, string]>;

interface LightPreset {
  /** A colored glow added over everything, from a point on (or off) the screen. */
  readonly glow: { readonly x: number; readonly y: number; readonly stops: ColorStops };
  /** A tint multiplied over everything, top left to bottom right. */
  readonly tone: ColorStops;
  /** The color the corners fade to, if they darken. */
  readonly vignette?: string;
}

const LIGHTS: Readonly<Record<MapLight, LightPreset>> = {
  // Warm, low afternoon sun: a golden glow from the upper left, the far corner a little
  // cooler and dimmer.
  afternoon: {
    glow: {
      x: -40,
      y: -70,
      stops: [
        [0, 'rgba(255, 190, 105, 0.42)'],
        [0.45, 'rgba(255, 170, 90, 0.15)'],
        [1, 'rgba(255, 150, 80, 0)'],
      ],
    },
    tone: [
      [0, 'rgb(255, 246, 230)'],
      [0.6, 'rgb(250, 238, 228)'],
      [1, 'rgb(222, 206, 222)'],
    ],
  },
  // A summer evening: the sun low in the west, everything warm and a little rosy, the
  // corners soft, like a remembered photograph.
  'golden-hour': {
    glow: {
      x: -70,
      y: 60,
      stops: [
        [0, 'rgba(255, 168, 82, 0.5)'],
        [0.5, 'rgba(255, 140, 80, 0.16)'],
        [1, 'rgba(255, 120, 90, 0)'],
      ],
    },
    tone: [
      [0, 'rgb(255, 232, 200)'],
      [0.55, 'rgb(246, 218, 204)'],
      [1, 'rgb(214, 190, 214)'],
    ],
    vignette: 'rgb(196, 160, 176)',
  },
};
