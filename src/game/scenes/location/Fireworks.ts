import * as Phaser from 'phaser';
import { TextureKeys } from '../../art/textureKeys';
import { duckMusic, playSound } from '../../audio/soundBoard';
import { Depth } from '../../systems/depth';
import {
  FIREWORKS,
  FIREWORK_COLORS,
  burstSparks,
  rocketAt,
  showLength,
  showSchedule,
  sparkAlpha,
  sparkAt,
  trailLength,
  type Launch,
  type Spark,
} from '../../utils/fireworks';
import type { Point } from '../../utils/geometry';
import { createRng } from '../../utils/random';

/** Gap between a spark's trail samples (ms). */
const TRAIL_STEP_MS = 40;
/** With reduced motion each burst is shown still, opened out, fading in and out. */
const STILL = { at: 650, in: 350, out: 1100 } as const;

interface Burst {
  readonly launch: Launch;
  readonly sparks: readonly Spark[];
  glow: Phaser.GameObjects.Image | null;
  /** Its flash has been (or is being) shown. */
  flashed: boolean;
  /** Its rocket has gone up (and been heard). */
  launched: boolean;
}

interface Show {
  readonly center: Point;
  readonly bursts: readonly Burst[];
  readonly length: number;
  readonly reduced: boolean;
  clock: number;
  readonly finish: () => void;
}

/**
 * Draws a fireworks show in the sky over a point: rockets climbing, bursts spreading
 * and drooping as they fade, each with a soft flash of light. Small pixels on a
 * Graphics layer above the night, so they shine at full brightness. With reduced motion
 * the bursts appear still, already opened out, and fade gently in and out.
 */
export class Fireworks {
  private readonly scene: Phaser.Scene;
  private readonly graphics: Phaser.GameObjects.Graphics;
  private show: Show | null = null;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
    this.graphics = scene.add.graphics().setDepth(Depth.Overhead + 60);
  }

  get isPlaying(): boolean {
    return this.show !== null;
  }

  /** Plays the show over `center` (world pixels); resolves when it is over. */
  play(
    center: Point,
    options: { readonly reduced: boolean; readonly seed?: number },
  ): Promise<void> {
    this.stop();
    const launches = showSchedule(options.seed ?? 1);
    const rng = createRng((options.seed ?? 1) * 31 + 7);
    return new Promise((finish) => {
      this.show = {
        center,
        bursts: launches.map((launch) => ({
          launch,
          sparks: burstSparks(launch, rng),
          glow: null,
          flashed: false,
          launched: false,
        })),
        length: showLength(launches) + (options.reduced ? STILL.out : 0),
        reduced: options.reduced,
        clock: 0,
        finish,
      };
      duckMusic(0.35);
    });
  }

  /** Ends the show now (Escape). */
  stop(): void {
    const show = this.show;
    if (!show) return;
    this.show = null;
    duckMusic(1);
    for (const burst of show.bursts) burst.glow?.destroy();
    this.graphics.clear();
    show.finish();
  }

  update(deltaMs: number): void {
    const show = this.show;
    if (!show) return;
    show.clock += Math.min(deltaMs, 50);
    this.graphics.clear();
    for (const burst of show.bursts) {
      if (show.reduced) this.drawStill(show, burst);
      else this.drawMoving(show, burst);
    }
    if (show.clock >= show.length) this.stop();
  }

  destroy(): void {
    this.stop();
    this.graphics.destroy();
  }

  private drawMoving(show: Show, burst: Burst): void {
    const { launch } = burst;
    const phase = show.clock - launch.at;
    if (phase < 0) return;
    const x = show.center.x + launch.x;
    const y = show.center.y + launch.y;
    if (!burst.launched) {
      burst.launched = true;
      playSound('firework-launch', { pan: panOf(launch), volume: 0.7 });
    }
    if (phase < FIREWORKS.rocketMs) {
      // The rocket: a bright point with a short fading tail.
      const progress = phase / FIREWORKS.rocketMs;
      for (let i = 3; i >= 0; i--) {
        const at = rocketAt(progress - i * 0.035);
        this.graphics.fillStyle(FIREWORK_COLORS.white, i === 0 ? 1 : 0.5 - i * 0.12);
        this.graphics.fillRect(Math.round(x + at.x), Math.round(y + at.y), 1, i === 0 ? 2 : 1);
      }
      return;
    }
    const since = phase - FIREWORKS.rocketMs;
    this.flash(burst, x, y, since, 0.42, 700);
    const trail = trailLength(launch.pattern);
    for (const spark of burst.sparks) {
      const alpha = sparkAlpha(spark, since);
      if (alpha <= 0) continue;
      const at = sparkAt(spark, since);
      // Fresh sparks are bigger.
      const size = since < spark.life * 0.35 ? 2 : 1;
      this.graphics.fillStyle(spark.color, alpha);
      this.graphics.fillRect(Math.round(x + at.x), Math.round(y + at.y), size, size);
      for (let i = 1; i <= trail; i++) {
        const back = since - i * TRAIL_STEP_MS;
        if (back <= 0) break;
        const behind = sparkAt(spark, back);
        this.graphics.fillStyle(spark.color, alpha * 0.55 * (1 - i / (trail + 1)));
        this.graphics.fillRect(Math.round(x + behind.x), Math.round(y + behind.y), 1, 1);
      }
    }
  }

  /** Reduced motion: the burst, opened out and still, fading in and out. */
  private drawStill(show: Show, burst: Burst): void {
    const { launch } = burst;
    const since = show.clock - launch.at - FIREWORKS.rocketMs;
    const hold = burstLife(burst) * 0.5;
    if (since < 0 || since > hold + STILL.out) return;
    const alpha =
      since < STILL.in ? since / STILL.in : since < hold ? 1 : 1 - (since - hold) / STILL.out;
    const x = show.center.x + launch.x;
    const y = show.center.y + launch.y;
    this.flash(burst, x, y, since, 0.2, hold + STILL.out);
    for (const spark of burst.sparks) {
      // Each spark with a short streak behind it, as if caught in a photograph.
      const at = sparkAt(spark, STILL.at);
      const behind = sparkAt(spark, STILL.at - 160);
      this.graphics.fillStyle(spark.color, alpha * 0.5);
      this.graphics.fillRect(Math.round(x + behind.x), Math.round(y + behind.y), 1, 1);
      this.graphics.fillStyle(spark.color, alpha);
      this.graphics.fillRect(Math.round(x + at.x), Math.round(y + at.y), 2, 2);
    }
  }

  /** A soft glow of the burst's color over the sky around it, fading out. */
  private flash(
    burst: Burst,
    x: number,
    y: number,
    since: number,
    strength: number,
    ms: number,
  ): void {
    if (!burst.glow) {
      if (burst.flashed) return;
      burst.flashed = true;
      // Bigger bursts are louder; with reduced motion, all of them a little softer.
      const volume = Math.min(1, 0.45 + burst.launch.size / 60) * (strength < 0.3 ? 0.6 : 1);
      playSound('firework-burst', { pan: panOf(burst.launch), volume });
      burst.glow = this.scene.add
        .image(x, y, TextureKeys.LightGlow)
        .setBlendMode(Phaser.BlendModes.ADD)
        .setTint(FIREWORK_COLORS[burst.launch.color])
        .setScale((burst.launch.size * 1.8) / 32)
        .setDepth(Depth.Overhead + 59);
    }
    const left = 1 - since / ms;
    burst.glow.setAlpha(Math.max(0, left) * strength);
    if (left <= 0) {
      burst.glow.destroy();
      burst.glow = null;
    }
  }
}

function burstLife(burst: Burst): number {
  return burst.sparks.reduce((longest, spark) => Math.max(longest, spark.life), 0);
}

/** Left or right of the show's middle, as a stereo position. */
function panOf(launch: Launch): number {
  return Math.max(-0.8, Math.min(0.8, launch.x / 120));
}
