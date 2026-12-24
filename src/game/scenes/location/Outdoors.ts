import { getServices } from '../../services';
import * as Phaser from 'phaser';
import { TextureKeys } from '../../art/textureKeys';
import { LEAF_COLORS } from '../../art/wildlifeArt';
import { GAME_CONFIG } from '../../config/gameConfig';
import type { MapDefinition, MapLight } from '../../maps/mapTypes';
import { Depth } from '../../systems/depth';
import { createRng, type Rng } from '../../utils/random';
import type { GlowLight } from './buildWorld';

/** How many leaves are in the air at once. */
const LEAF_COUNT = 11;
/** How long a fallen leaf lies on the ground before it fades away (ms). */
const LEAF_REST_MS = 2600;

/** A firefly drifts slowly and lights up now and then. */
interface Firefly {
  readonly image: Phaser.GameObjects.Image;
  x: number;
  y: number;
  /** Where it is wandering, as an angle that turns slowly. */
  heading: number;
  turn: number;
  /** Seconds between flashes, and how far through the cycle it is. */
  period: number;
  clock: number;
}

/** How long a firefly's flash lasts (seconds). */
const FLASH_S = 0.9;

/** How long one light takes to give way to another (ms). */
export const LIGHT_FADE_MS = 1400;

/** One kind of light over the scene: its two screen-sized layers and how strong it is. */
interface Light {
  readonly layers: readonly Phaser.GameObjects.Image[];
  alpha: number;
}

/** A lantern's glow: colored light added over the dark, breathing a little. */
interface Glow {
  readonly image: Phaser.GameObjects.Image;
  readonly strength: number;
  readonly phase: number;
  /** A light along the way on: which one (dark until lit). */
  readonly way?: number;
}

/** How long a way light takes to come on (ms). */
const WAY_FADE_MS = 700;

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
 * The open air of an outdoor place: warm light over everything, leaves drifting down on
 * a breeze that comes and goes, and fireflies at dusk. Leaves and fireflies stay away
 * when motion is reduced.
 */
export class Outdoors {
  private readonly scene: Phaser.Scene;
  private readonly lights = new Map<MapLight, Light>();
  private current: MapLight | undefined;
  /** How long the light takes to change, for the change under way (ms). */
  private fadeMs = LIGHT_FADE_MS;
  private readonly glowing: readonly GlowLight[];
  private readonly glows: Glow[] = [];
  private readonly leaves: Leaf[] = [];
  private readonly fireflies: Firefly[] = [];
  private readonly rng: Rng = createRng(4021);
  private elapsed = 0;
  private reducedMotion = false;
  /** Glows above this line are hidden (behind the fireworks' sky). */
  private glowCeiling = -Infinity;
  /** How lit each way light is, 0–1, and which are coming on. */
  private readonly wayLevels = new Map<number, number>();
  private readonly wayLit = new Set<number>();

  /**
   * `light` is the light to start in (the map's, or that of the region she arrives in).
   * `glowing` are the lanterns that light up at night.
   */
  constructor(
    scene: Phaser.Scene,
    map: MapDefinition,
    light: MapLight | undefined,
    glowing: readonly GlowLight[] = [],
  ) {
    this.scene = scene;
    this.glowing = glowing;
    // Every light the place can have is made up front; only one shows at a time. (A
    // light asked for later, such as night for fireworks, is made then.)
    const used = new Set([
      map.light,
      map.completedLight,
      ...map.regions.map((region) => region.light),
    ]);
    for (const name of used) if (name) this.ensureLight(name);
    if (light) this.ensureLight(light);
    this.current = light;
    for (const [name, entry] of this.lights) this.setAlpha(entry, name === light ? 1 : 0);
    this.updateGlows();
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
    for (let i = 0; i < map.fireflies; i++) {
      const image = scene.add
        .image(0, 0, TextureKeys.Firefly)
        .setAlpha(0)
        .setDepth(Depth.Overhead - 25)
        .setBlendMode(Phaser.BlendModes.ADD);
      const firefly: Firefly = { image, x: 0, y: 0, heading: 0, turn: 0, period: 3, clock: 0 };
      this.placeFirefly(firefly);
      this.fireflies.push(firefly);
    }
  }

  setReducedMotion(reduced: boolean): void {
    this.reducedMotion = reduced;
    for (const leaf of this.leaves) leaf.image.setVisible(!reduced);
    for (const firefly of this.fireflies) firefly.image.setVisible(!reduced);
    this.updateGlows();
  }

  /** The light now (undefined: none). */
  get light(): MapLight | undefined {
    return this.current;
  }

  /**
   * How dark it is, from 0 (day) to 1 (night): how brightly the lanterns glow. At dusk
   * they are on, but not yet as bright.
   */
  get nightness(): number {
    let lamps = 0;
    for (const [name, entry] of this.lights) lamps += entry.alpha * (LIGHTS[name].lamps ?? 0);
    return Math.min(1, lamps);
  }

  /** Changes to another light (none: daylight as drawn), fading over `fadeMs`. */
  setLight(light: MapLight | undefined, fadeMs = LIGHT_FADE_MS): void {
    if (light) this.ensureLight(light);
    this.current = light;
    this.fadeMs = fadeMs > 0 ? fadeMs : LIGHT_FADE_MS;
    if (fadeMs <= 0) {
      for (const [name, entry] of this.lights) this.setAlpha(entry, name === light ? 1 : 0);
      this.updateGlows();
    }
  }

  update(deltaMs: number): void {
    this.updateLights(deltaMs);
    if (this.reducedMotion) return;
    const seconds = Math.min(deltaMs, 50) / 1000;
    this.updateFireflies(seconds);
    if (this.leaves.length === 0) return;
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
    for (const light of this.lights.values()) for (const layer of light.layers) layer.destroy();
    for (const glow of this.glows) glow.image.destroy();
    this.lights.clear();
    this.glows.length = 0;
    for (const leaf of this.leaves) leaf.image.destroy();
    for (const firefly of this.fireflies) firefly.image.destroy();
    this.leaves.length = 0;
    this.fireflies.length = 0;
  }

  /** Lights one of the lights along the way on (see PropSpec.way): at once, or fading on. */
  lightWay(way: number, instant = false): void {
    this.wayLit.add(way);
    if (instant) {
      this.wayLevels.set(way, 1);
      this.updateGlows();
    }
  }

  /** How lit a way light is, 0 (dark) to 1. */
  wayLevel(way: number): number {
    return this.wayLevels.get(way) ?? 0;
  }

  /** Hides the lanterns' glows above a line (behind something); none: shows them all again. */
  hideGlowsAbove(y: number | undefined): void {
    this.glowCeiling = y ?? -Infinity;
    this.updateGlows();
  }

  /** Lights fade toward the current one; the lanterns follow the dark. */
  private updateLights(deltaMs: number): void {
    const step = Math.min(deltaMs, 50) / this.fadeMs;
    let changed = false;
    for (const [name, entry] of this.lights) {
      const target = name === this.current ? 1 : 0;
      if (entry.alpha === target) continue;
      const alpha =
        entry.alpha < target
          ? Math.min(target, entry.alpha + step)
          : Math.max(target, entry.alpha - step);
      this.setAlpha(entry, alpha);
      changed = true;
    }
    // Way lights coming on.
    for (const way of this.wayLit) {
      const level = this.wayLevels.get(way) ?? 0;
      if (level >= 1) continue;
      this.wayLevels.set(way, Math.min(1, level + Math.min(deltaMs, 50) / WAY_FADE_MS));
      changed = true;
    }
    if (changed || (!this.reducedMotion && this.nightness > 0)) this.updateGlows();
  }

  private setAlpha(light: Light, alpha: number): void {
    light.alpha = alpha;
    for (const layer of light.layers) layer.setAlpha(alpha).setVisible(alpha > 0);
  }

  /** Each lantern glows as dark as it is, breathing gently (steady with reduced motion). */
  private updateGlows(): void {
    const night = this.nightness;
    const time = this.scene.time.now / 1000;
    for (const glow of this.glows) {
      const breath = this.reducedMotion
        ? 1
        : 0.9 + 0.06 * Math.sin(time * 1.9 + glow.phase) + 0.04 * Math.sin(time * 5.3 + glow.phase);
      const hidden = glow.image.y < this.glowCeiling;
      const lit = glow.way === undefined ? 1 : (this.wayLevels.get(glow.way) ?? 0);
      glow.image
        .setAlpha(glow.strength * night * breath * lit)
        .setVisible(night > 0 && lit > 0 && !hidden);
    }
  }

  /** Fireflies wander about the view, each flashing on its own rhythm. */
  private updateFireflies(seconds: number): void {
    const view = this.scene.cameras.main.worldView;
    for (const firefly of this.fireflies) {
      firefly.turn += (this.rng() - 0.5) * seconds * 1.6;
      firefly.turn = Math.max(-0.9, Math.min(0.9, firefly.turn));
      firefly.heading += firefly.turn * seconds;
      firefly.x += Math.cos(firefly.heading) * 7 * seconds;
      firefly.y += Math.sin(firefly.heading) * 5 * seconds;
      firefly.clock = (firefly.clock + seconds) % firefly.period;
      const flash = firefly.clock < FLASH_S ? Math.sin((Math.PI * firefly.clock) / FLASH_S) : 0;
      firefly.image
        .setAlpha(flash * flash)
        .setPosition(Math.round(firefly.x), Math.round(firefly.y));
      const away =
        firefly.x < view.x - 30 ||
        firefly.x > view.right + 30 ||
        firefly.y < view.y - 30 ||
        firefly.y > view.bottom + 30;
      if (away && flash === 0) this.placeFirefly(firefly);
    }
  }

  /** Puts a firefly somewhere in view, partway through its rhythm. */
  private placeFirefly(firefly: Firefly): void {
    const view = this.scene.cameras.main.worldView;
    const width = view.width || GAME_CONFIG.width;
    const height = view.height || GAME_CONFIG.height;
    firefly.x = view.x + 10 + this.rng() * (width - 20);
    firefly.y = view.y + 20 + this.rng() * (height - 30);
    firefly.heading = this.rng() * Math.PI * 2;
    firefly.turn = 0;
    firefly.period = 2.4 + this.rng() * 2.6;
    firefly.clock = FLASH_S + this.rng() * (firefly.period - FLASH_S);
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
  /** Makes a light (and, for night, the lanterns' glows) the first time it's needed. */
  private ensureLight(name: MapLight): void {
    if (this.lights.has(name)) return;
    this.addLight(name);
    this.setAlpha(this.lights.get(name)!, 0);
    // The lanterns, the first time a light that turns them on is made.
    if (!LIGHTS[name].lamps || this.glows.length > 0) return;
    this.glowing.forEach((glow, index) => {
      const image = this.scene.add
        .image(glow.x, glow.y, TextureKeys.LightGlow)
        .setScale(glow.rx / 32, glow.ry / 32)
        .setTint(glow.color)
        .setBlendMode(Phaser.BlendModes.ADD)
        .setDepth(Depth.Overhead + 52)
        .setAlpha(0);
      this.glows.push({
        image,
        strength: glow.strength,
        phase: index * 1.7,
        ...(glow.way !== undefined ? { way: glow.way } : {}),
      });
    });
  }

  private addLight(light: MapLight): void {
    const preset = LIGHTS[light];
    const { width, height } = GAME_CONFIG;
    const glowKey = `light-${light}-glow`;
    const toneKey = `light-${light}-tone`;
    const textures = this.scene.textures;
    const { placeTextures } = getServices(this.scene);
    placeTextures.claim(glowKey);
    placeTextures.claim(toneKey);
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
    const layers = (
      [
        [toneKey, Phaser.BlendModes.MULTIPLY],
        [glowKey, Phaser.BlendModes.ADD],
      ] as const
    ).map(([key, blend]) =>
      this.scene.add
        .image(0, 0, key)
        .setOrigin(0, 0)
        .setScrollFactor(0)
        .setDepth(Depth.Overhead + 50)
        .setBlendMode(blend),
    );
    this.lights.set(light, { layers, alpha: 1 });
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
  /** How brightly lanterns glow in this light, 0–1 (none: they are off). */
  readonly lamps?: number;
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
  // A bright California day: clear light from high on the left, barely tinted, the far
  // corner only a touch cooler. No darkened corners.
  sunny: {
    glow: {
      x: -20,
      y: -90,
      stops: [
        [0, 'rgba(255, 236, 170, 0.3)'],
        [0.5, 'rgba(255, 226, 150, 0.1)'],
        [1, 'rgba(255, 220, 140, 0)'],
      ],
    },
    tone: [
      [0, 'rgb(255, 253, 244)'],
      [0.6, 'rgb(253, 250, 242)'],
      [1, 'rgb(238, 236, 240)'],
    ],
  },
  // The sun going down over the sea, to the left: a big orange glow low on that side,
  // everything rose and peach, the far corner violet.
  sunset: {
    glow: {
      x: -60,
      y: 150,
      stops: [
        [0, 'rgba(255, 160, 70, 0.55)'],
        [0.4, 'rgba(255, 120, 100, 0.2)'],
        [1, 'rgba(230, 90, 140, 0)'],
      ],
    },
    tone: [
      [0, 'rgb(255, 226, 190)'],
      [0.5, 'rgb(252, 206, 194)'],
      [1, 'rgb(206, 172, 212)'],
    ],
    vignette: 'rgb(190, 146, 178)',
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
  // The sun going down ahead, over the sea at the top of the map: a gold and coral glow
  // from the top of the screen, everything peach and rose, the near corner violet.
  sundown: {
    glow: {
      x: GAME_CONFIG.width * 0.42,
      y: -50,
      stops: [
        [0, 'rgba(255, 184, 96, 0.5)'],
        [0.4, 'rgba(255, 136, 104, 0.2)'],
        [1, 'rgba(226, 96, 150, 0)'],
      ],
    },
    tone: [
      [0, 'rgb(255, 230, 198)'],
      [0.5, 'rgb(250, 208, 198)'],
      [1, 'rgb(204, 172, 214)'],
    ],
    vignette: 'rgb(188, 142, 178)',
  },
  // Just after the sun has gone: the sky's last pink at the top of the screen, the rest
  // lavender and cooling toward blue, and the lamps coming on.
  dusk: {
    glow: {
      x: GAME_CONFIG.width * 0.42,
      y: -60,
      stops: [
        [0, 'rgba(255, 150, 128, 0.34)'],
        [0.45, 'rgba(214, 112, 156, 0.1)'],
        [1, 'rgba(150, 90, 180, 0)'],
      ],
    },
    tone: [
      [0, 'rgb(222, 192, 216)'],
      [0.55, 'rgb(184, 164, 208)'],
      [1, 'rgb(146, 134, 190)'],
    ],
    vignette: 'rgb(150, 122, 172)',
    lamps: 0.75,
  },
  // A summer night: deep blue, a faint moonlight from the upper right, the corners
  // darker still. Lanterns (their glows) bring back warm light where they hang.
  night: {
    glow: {
      x: GAME_CONFIG.width + 40,
      y: -60,
      stops: [
        [0, 'rgba(120, 150, 255, 0.16)'],
        [0.5, 'rgba(90, 110, 220, 0.05)'],
        [1, 'rgba(60, 80, 200, 0)'],
      ],
    },
    tone: [
      [0, 'rgb(98, 104, 168)'],
      [0.55, 'rgb(86, 90, 156)'],
      [1, 'rgb(70, 72, 138)'],
    ],
    vignette: 'rgb(120, 110, 170)',
    lamps: 1,
  },
  // Indoors in the evening, under warm lamps: everything honey-gold and soft, the corners
  // a little dim, and the lanterns and lamps glowing.
  lamplight: {
    glow: {
      x: GAME_CONFIG.width * 0.5,
      y: -30,
      stops: [
        [0, 'rgba(255, 196, 120, 0.28)'],
        [0.5, 'rgba(255, 160, 96, 0.08)'],
        [1, 'rgba(255, 140, 90, 0)'],
      ],
    },
    tone: [
      [0, 'rgb(250, 222, 186)'],
      [0.55, 'rgb(238, 204, 176)'],
      [1, 'rgb(208, 172, 160)'],
    ],
    vignette: 'rgb(160, 118, 112)',
    lamps: 0.85,
  },
  // A clear night full of stars, on a hilltop: violet-blue, lighter than plain night, a
  // soft rose glow from the sky at the top of the screen. The lights glow at full.
  starlight: {
    glow: {
      x: GAME_CONFIG.width * 0.5,
      y: -80,
      stops: [
        [0, 'rgba(255, 150, 210, 0.2)'],
        [0.45, 'rgba(170, 130, 255, 0.08)'],
        [1, 'rgba(120, 110, 240, 0)'],
      ],
    },
    tone: [
      [0, 'rgb(132, 128, 198)'],
      [0.55, 'rgb(116, 112, 188)'],
      [1, 'rgb(96, 92, 170)'],
    ],
    vignette: 'rgb(128, 110, 176)',
    lamps: 1,
  },
  // The starry night grown brighter and warmer: rose and gold over everything, as if the
  // whole garden were glowing.
  enchanted: {
    glow: {
      x: GAME_CONFIG.width * 0.5,
      y: -40,
      stops: [
        [0, 'rgba(255, 186, 214, 0.32)'],
        [0.5, 'rgba(255, 160, 200, 0.12)'],
        [1, 'rgba(220, 140, 255, 0)'],
      ],
    },
    tone: [
      [0, 'rgb(186, 166, 222)'],
      [0.55, 'rgb(168, 150, 212)'],
      [1, 'rgb(140, 126, 196)'],
    ],
    vignette: 'rgb(150, 124, 184)',
    lamps: 1,
  },
};
