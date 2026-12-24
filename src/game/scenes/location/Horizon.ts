import { getServices } from '../../services';
import * as Phaser from 'phaser';
import {
  FAR_GULL,
  GLINT_LAYERS,
  SUN_SIZE,
  paintBeachSky,
  paintFarGulls,
  paintSun,
  paintSunPath,
  type SkyTime,
} from '../../art/beachSky';
import type { PixelBuffer } from '../../art/pixelBuffer';
import { TextureKeys } from '../../art/textureKeys';
import { GAME_CONFIG } from '../../config/gameConfig';
import { horizonY, sunAt, sunPathLength, sunShowing } from '../../maps/horizon';
import type { MapDefinition, MapHorizon } from '../../maps/mapTypes';
import { Depth } from '../../systems/depth';
import type { Point } from '../../utils/geometry';
import { createRng, type Rng } from '../../utils/random';

const SUN_TEXTURE = 'beach-sun';
const GULL_TEXTURE = 'beach-far-gulls';
/** The sun's path on the water: how wide it spreads by the shore (pixels). */
const PATH_WIDTH = 84;
/** How long each set of glints takes to glitter and fade (ms). */
const GLINT_MS = 2600;
/** Gulls gliding far off over the water, flapping now and then. */
const FAR_GULLS = 3;
const FLAP_FRAME_MS = 170;

interface FarGull {
  readonly image: Phaser.GameObjects.Image;
  x: number;
  y: number;
  readonly speed: number;
  readonly bob: number;
  /** Time left flapping, or gliding before the next flaps (ms). */
  flapping: number;
  gliding: number;
}

/**
 * The sky over the sea at the top of a beach map (the map's "horizon"): sunset bands,
 * clouds and an island far out, the sun low over the water with its glow, its path of
 * glints on the sea, and gulls far off. The sun can go down (sitting together, watching
 * it), and the sky darkens to dusk. The glints hold still and the gulls stay away with
 * reduced motion.
 */
export class Horizon {
  private readonly horizon: MapHorizon | undefined;
  private readonly skies: Phaser.GameObjects.Image[] = [];
  private dusk: Phaser.GameObjects.Image | undefined;
  private sun: Phaser.GameObjects.Image | undefined;
  private halo: Phaser.GameObjects.Image | undefined;
  private readonly glints: Phaser.GameObjects.Image[] = [];
  private readonly gulls: FarGull[] = [];
  private readonly rng: Rng = createRng(909);
  private readonly width: number;
  private progress = 0;
  private clock = 0;
  private reduced = false;
  private setting: {
    readonly from: number;
    readonly ms: number;
    elapsed: number;
    readonly done: () => void;
  } | null = null;

  constructor(scene: Phaser.Scene, map: MapDefinition) {
    this.horizon = map.horizon;
    const tile = GAME_CONFIG.tileSize;
    this.width = map.width * tile;
    const horizon = this.horizon;
    if (!horizon) return;

    const bottom = horizonY(horizon);
    const sunX = (horizon.sun + 0.5) * tile;
    const islandX = horizon.island === undefined ? undefined : (horizon.island + 0.5) * tile;
    for (const time of ['sundown', 'dusk'] as const satisfies readonly SkyTime[]) {
      const key = `sky-${map.id}-${time}`;
      addTexture(scene, key, () =>
        paintBeachSky(this.width, bottom, {
          time,
          sunX,
          ...(islandX !== undefined ? { islandX } : {}),
          seed: map.width * 31 + horizon.rows,
        }),
      );
      const sky = scene.add
        .image(0, 0, key)
        .setOrigin(0, 0)
        .setDepth(Depth.Ground + 2);
      this.skies.push(sky);
      if (time === 'dusk') this.dusk = sky;
    }

    // The sun's glow over the water, the sun itself, and its path of glints.
    this.halo = scene.add
      .image(sunX, bottom, TextureKeys.LightGlow)
      .setScale(64 / 32, 30 / 32)
      .setTint(0xffb35a)
      .setBlendMode(Phaser.BlendModes.ADD)
      .setDepth(Depth.Ground + 3);
    addTexture(scene, SUN_TEXTURE, paintSun);
    this.sun = scene.add.image(sunX, 0, SUN_TEXTURE).setDepth(Depth.Ground + 3);
    const length = sunPathLength(map, horizon);
    for (let layer = 0; layer < GLINT_LAYERS; layer++) {
      const key = `sun-path-${map.id}-${layer}`;
      addTexture(scene, key, () => paintSunPath(PATH_WIDTH, length, layer));
      this.glints.push(
        scene.add
          .image(sunX - PATH_WIDTH / 2, bottom, key)
          .setOrigin(0, 0)
          .setDepth(Depth.Ground + 3),
      );
    }

    // Gulls far off.
    if (!scene.textures.exists(GULL_TEXTURE)) {
      addTexture(scene, GULL_TEXTURE, paintFarGulls);
      const texture = scene.textures.get(GULL_TEXTURE);
      for (let frame = 0; frame < 2; frame++) {
        texture.add(frame, 0, frame * FAR_GULL.width, 0, FAR_GULL.width, FAR_GULL.height);
      }
    }
    for (let i = 0; i < FAR_GULLS; i++) {
      const image = scene.add.image(0, 0, GULL_TEXTURE, 1).setDepth(Depth.Ground + 4);
      this.gulls.push({
        image,
        x: this.rng() * this.width,
        y: 10 + this.rng() * (bottom + 24),
        speed: (5 + this.rng() * 6) * (this.rng() < 0.5 ? -1 : 1),
        bob: this.rng() * Math.PI * 2,
        flapping: 0,
        gliding: this.rng() * 3000,
      });
    }
    this.apply();
  }

  /** True on a map with a sky. */
  get exists(): boolean {
    return this.horizon !== undefined;
  }

  /** True once the sun has gone down. */
  get isDown(): boolean {
    return this.progress >= 1;
  }

  /** Where the sun rests low over the sea, before it goes down (pixels). */
  get sunPoint(): Point | undefined {
    return this.horizon ? sunAt(this.horizon, 0) : undefined;
  }

  /** The sun goes down over `ms`, slowly at first; resolves once it has gone. */
  goDown(ms: number): Promise<void> {
    if (!this.horizon || this.isDown) return Promise.resolve();
    this.setting?.done();
    if (ms <= 0) {
      this.progress = 1;
      this.apply();
      return Promise.resolve();
    }
    return new Promise((done) => {
      this.setting = { from: this.progress, ms, elapsed: 0, done };
    });
  }

  /** The sun goes down at once (the end of the scene, cut short). */
  finish(): void {
    if (!this.horizon) return;
    this.progress = 1;
    const setting = this.setting;
    this.setting = null;
    this.apply();
    setting?.done();
  }

  setReducedMotion(reduced: boolean): void {
    this.reduced = reduced;
    for (const gull of this.gulls) gull.image.setVisible(!reduced);
    this.apply();
  }

  update(deltaMs: number): void {
    if (!this.horizon) return;
    const dt = Math.min(deltaMs, 50);
    this.clock += dt;
    const setting = this.setting;
    if (setting) {
      setting.elapsed += dt;
      const t = Math.min(1, setting.elapsed / setting.ms);
      // Slowly at first, then sinking steadily into the sea.
      this.progress = setting.from + (1 - setting.from) * (t * t * (3 - 2 * t));
      if (t >= 1) {
        this.progress = 1;
        this.setting = null;
        setting.done();
      }
    }
    if (!this.reduced) this.updateGulls(dt);
    this.apply();
  }

  destroy(): void {
    this.setting?.done();
    this.setting = null;
    for (const image of [...this.skies, ...this.glints, this.sun, this.halo]) image?.destroy();
    for (const gull of this.gulls) gull.image.destroy();
    this.skies.length = 0;
    this.glints.length = 0;
    this.gulls.length = 0;
  }

  /** Puts the sun where it has got to, and dims the sky, its glow and glints to match. */
  private apply(): void {
    const horizon = this.horizon;
    if (!horizon || !this.sun) return;
    const p = this.progress;
    const at = sunAt(horizon, p);
    const showing = sunShowing(horizon, at.y);
    this.sun
      .setPosition(at.x, at.y)
      .setCrop(0, 0, SUN_SIZE, showing)
      .setVisible(showing > 0);
    this.halo?.setPosition(at.x, Math.min(at.y + 4, horizonY(horizon))).setAlpha(0.6 * (1 - p));
    // Dusk comes in as the sun sinks.
    this.dusk?.setAlpha(Math.max(0, Math.min(1, (p - 0.15) / 0.85)));
    const light = (1 - p) ** 1.5;
    this.glints.forEach((glint, layer) => {
      if (this.reduced) {
        glint.setAlpha(layer === 0 ? light * 0.9 : 0);
        return;
      }
      const wave = Math.sin(((this.clock / GLINT_MS + layer / GLINT_LAYERS) % 1) * Math.PI * 2);
      glint.setAlpha(light * (0.25 + 0.75 * Math.max(0, wave)));
    });
  }

  private updateGulls(dt: number): void {
    for (const gull of this.gulls) {
      gull.x += (gull.speed * dt) / 1000;
      if (gull.x < -20) gull.x = this.width + 20;
      if (gull.x > this.width + 20) gull.x = -20;
      // Gliding, then a few flaps.
      if (gull.flapping > 0) {
        gull.flapping -= dt;
        if (gull.flapping <= 0) gull.gliding = 2000 + this.rng() * 3500;
      } else {
        gull.gliding -= dt;
        if (gull.gliding <= 0) gull.flapping = 700 + this.rng() * 700;
      }
      const flap = gull.flapping > 0 && Math.floor(gull.flapping / FLAP_FRAME_MS) % 2 === 0;
      const bob = Math.sin(this.clock / 900 + gull.bob) * 1.5;
      gull.image
        .setFrame(flap ? 0 : 1)
        .setFlipX(gull.speed < 0)
        .setPosition(Math.round(gull.x), Math.round(gull.y + bob));
    }
  }
}

/**
 * Paints a picture into a texture, unless it is there already. The pixels go onto the
 * canvas in one go: the skies are wide, and drawing them a pixel at a time stalled the
 * graphics card for seconds on arrival.
 */
function addTexture(scene: Phaser.Scene, key: string, paint: () => PixelBuffer): void {
  getServices(scene).placeTextures.claim(key);
  if (scene.textures.exists(key)) return;
  const art = paint();
  const texture = scene.textures.createCanvas(key, art.width, art.height);
  if (!texture) return;
  texture.getContext().putImageData(new ImageData(art.toRgba(), art.width, art.height), 0, 0);
  texture.refresh();
}
