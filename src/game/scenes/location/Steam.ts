import type * as Phaser from 'phaser';
import { TextureKeys } from '../../art/textureKeys';
import { PROP_SPECS } from '../../maps/props';
import { STEAM_SPECS, VAPOR_MOTION, wispsPerVent, type SteamVent } from '../../maps/steam';
import type { PlacedProp } from './buildWorld';

/** Only vents this near the view (pixels) send wisps up. */
const MARGIN = 48;

interface Wisp {
  readonly image: Phaser.GameObjects.Image;
  /** ms since it set off, or -1 while waiting its turn. */
  age: number;
  startX: number;
  sway: number;
}

interface Vent {
  readonly spec: SteamVent;
  readonly x: number;
  readonly y: number;
  readonly depth: number;
  readonly wisps: Wisp[];
  /** ms until the next wisp sets off. */
  wait: number;
  turn: number;
}

/**
 * Steam rising from bowls and pots, and smoke from the grills: little wisps that drift
 * up, sway, swell and fade, one after another. Only near the view; none with reduced
 * motion.
 */
export class Steam {
  private readonly scene: Phaser.Scene;
  private readonly vents: Vent[] = [];
  private reduced = false;
  private seed = 1;

  constructor(scene: Phaser.Scene, props: readonly PlacedProp[]) {
    this.scene = scene;
    props.forEach(({ prop, image }, index) => {
      const specs = STEAM_SPECS[prop.kind];
      if (!specs) return;
      const lift = PROP_SPECS[prop.kind].lift ?? 0;
      const flip = prop.flip === true ? -1 : 1;
      for (const spec of specs) {
        const texture = spec.vapor === 'smoke' ? TextureKeys.Smoke : TextureKeys.Steam;
        this.vents.push({
          spec,
          x: image.x + spec.x * flip,
          y: image.y - lift + spec.y,
          // Over the prop it rises from (and whatever stands on it).
          depth: image.depth + 0.5,
          wisps: Array.from({ length: wispsPerVent(spec.vapor) }, () => ({
            image: scene.add.image(0, 0, texture).setVisible(false),
            age: -1,
            startX: 0,
            sway: 0,
          })),
          // Out of step with each other.
          wait: ((index * 7 + this.vents.length * 3) % 10) * 60,
          turn: 0,
        });
      }
    });
  }

  /** How many places steam rises from (for tests and the dev overlay). */
  get count(): number {
    return this.vents.length;
  }

  /** Wisps in the air now. */
  get rising(): number {
    return this.vents.reduce(
      (total, vent) => total + vent.wisps.filter((wisp) => wisp.age >= 0).length,
      0,
    );
  }

  setReducedMotion(reduced: boolean): void {
    this.reduced = reduced;
    if (!reduced) return;
    for (const vent of this.vents) {
      for (const wisp of vent.wisps) {
        wisp.age = -1;
        wisp.image.setVisible(false);
      }
    }
  }

  update(deltaMs: number): void {
    if (this.reduced || this.vents.length === 0) return;
    const step = Math.min(deltaMs, 50);
    const view = this.scene.cameras.main.worldView;
    for (const vent of this.vents) {
      const near =
        vent.x > view.x - MARGIN &&
        vent.x < view.right + MARGIN &&
        vent.y > view.y - MARGIN &&
        vent.y < view.bottom + MARGIN * 2;
      const motion = VAPOR_MOTION[vent.spec.vapor];
      vent.wait -= step;
      if (near && vent.wait <= 0) {
        vent.wait += motion.everyMs;
        const wisp = vent.wisps[vent.turn % vent.wisps.length]!;
        vent.turn++;
        const spread = vent.spec.spread ?? 2;
        wisp.age = 0;
        wisp.startX = vent.x + (this.random() - 0.5) * spread * 2;
        wisp.sway = this.random() * Math.PI * 2;
      }
      for (const wisp of vent.wisps) {
        if (wisp.age < 0) continue;
        wisp.age += step;
        const t = wisp.age / motion.lifeMs;
        if (t >= 1) {
          wisp.age = -1;
          wisp.image.setVisible(false);
          continue;
        }
        // Up, swaying, swelling as it goes, fading in quickly and out slowly.
        const x = wisp.startX + Math.sin(wisp.sway + t * 5) * (1 + t * 2);
        const y = vent.y - motion.rise * t;
        wisp.image
          .setVisible(true)
          .setPosition(Math.round(x), Math.round(y))
          .setDepth(vent.depth)
          .setScale(0.7 + t * 0.6)
          .setAlpha(Math.min(1, t * 6) * (1 - t) * 0.9);
      }
    }
  }

  destroy(): void {
    for (const vent of this.vents) for (const wisp of vent.wisps) wisp.image.destroy();
    this.vents.length = 0;
  }

  /** A small steady random sequence, so the steam is the same on every load. */
  private random(): number {
    this.seed = (this.seed * 16807) % 2147483647;
    return (this.seed - 1) / 2147483646;
  }
}
