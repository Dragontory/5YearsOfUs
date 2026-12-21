import type * as Phaser from 'phaser';
import { SQUIRREL_POSES, type SquirrelPose } from '../../art/squirrelArt';
import { TextureKeys } from '../../art/textureKeys';
import type { MapDefinition } from '../../maps/mapTypes';
import { SQUIRREL, dashAway, nextBound, squirrelSpots, startledBy } from '../../maps/squirrels';
import { between } from '../../maps/students';
import { pickSpot } from '../../maps/wildlife';
import { Depth } from '../../systems/depth';
import type { Point } from '../../utils/geometry';
import { createRng, type Rng } from '../../utils/random';

type SquirrelState = 'forage' | 'bound' | 'dash';

interface Squirrel {
  readonly image: Phaser.GameObjects.Image;
  readonly shadow: Phaser.GameObjects.Image;
  x: number;
  y: number;
  state: SquirrelState;
  target: Point | undefined;
  /** Time left foraging (ms). */
  timer: number;
  sitting: boolean;
  /** Time since it started bounding (ms), for the leaps. */
  clock: number;
  facesLeft: boolean;
}

/** One leap and landing while bounding (ms); dashing is quicker. */
const BOUND_MS = 260;
const DASH_MS = 170;

/**
 * Squirrels on the lawns: they forage, sit up now and then, bound a little way and
 * forage again; when anyone comes close they dash off across the grass. They never block
 * anyone. With reduced motion they keep still.
 */
export class Squirrels {
  private readonly squirrels: Squirrel[] = [];
  private readonly spots: Point[];
  private readonly rng: Rng;
  private readonly people: () => readonly Point[];
  private reduced = false;

  constructor(scene: Phaser.Scene, map: MapDefinition, people: () => readonly Point[]) {
    this.people = people;
    this.rng = createRng(7703 + map.width * 7 + map.height);
    this.spots = map.squirrels > 0 ? squirrelSpots(map) : [];
    const start = { x: (map.player.x + 0.5) * 16, y: (map.player.y + 0.5) * 16 };
    for (let i = 0; i < map.squirrels && this.spots.length > 0; i++) {
      const spot = pickSpot(this.spots, this.rng, [start], 80) ?? start;
      const shadow = scene.add
        .image(spot.x, spot.y, TextureKeys.ShadowSmall)
        .setDepth(Depth.Shadows)
        .setScale(0.7, 0.6);
      const image = scene.add.image(spot.x, spot.y, TextureKeys.Squirrel, 0).setOrigin(0.5, 1);
      this.squirrels.push({
        image,
        shadow,
        x: spot.x,
        y: spot.y,
        state: 'forage',
        target: undefined,
        timer: between(SQUIRREL.pauseMs, this.rng),
        sitting: this.rng() < SQUIRREL.sitChance,
        clock: 0,
        facesLeft: this.rng() < 0.5,
      });
    }
    this.draw();
  }

  get count(): number {
    return this.squirrels.length;
  }

  /** Where each one is and what it is doing (for tests and the dev overlay). */
  get states(): readonly { x: number; y: number; state: SquirrelState }[] {
    return this.squirrels.map(({ x, y, state }) => ({ x, y, state }));
  }

  setReducedMotion(reduced: boolean): void {
    this.reduced = reduced;
    this.draw();
  }

  update(deltaMs: number): void {
    if (this.reduced || this.squirrels.length === 0) return;
    const ms = Math.min(deltaMs, 50);
    const people = this.people();
    for (const squirrel of this.squirrels) {
      if (squirrel.state !== 'dash') {
        const startler = startledBy(squirrel, people);
        const away = startler ? dashAway(squirrel, startler, this.spots) : undefined;
        if (away) {
          squirrel.state = 'dash';
          squirrel.target = away;
          squirrel.clock = 0;
          squirrel.facesLeft = away.x < squirrel.x;
        }
      }
      if (squirrel.state === 'forage') {
        squirrel.timer -= ms;
        if (squirrel.timer > 0) continue;
        const target = nextBound(squirrel, this.spots, this.rng);
        if (target) {
          squirrel.state = 'bound';
          squirrel.target = target;
          squirrel.clock = 0;
          squirrel.facesLeft = target.x < squirrel.x;
        } else {
          squirrel.timer = between(SQUIRREL.pauseMs, this.rng);
        }
        continue;
      }
      const target = squirrel.target;
      if (!target) continue;
      squirrel.clock += ms;
      const speed = squirrel.state === 'dash' ? SQUIRREL.dashSpeed : SQUIRREL.hopSpeed;
      const step = (speed * ms) / 1000;
      const dx = target.x - squirrel.x;
      const dy = target.y - squirrel.y;
      const distance = Math.hypot(dx, dy);
      if (distance <= step) {
        squirrel.x = target.x;
        squirrel.y = target.y;
        squirrel.state = 'forage';
        squirrel.target = undefined;
        squirrel.timer = between(SQUIRREL.pauseMs, this.rng);
        squirrel.sitting = this.rng() < SQUIRREL.sitChance;
      } else {
        squirrel.x += (dx / distance) * step;
        squirrel.y += (dy / distance) * step;
      }
    }
    this.draw();
  }

  destroy(): void {
    for (const squirrel of this.squirrels) {
      squirrel.image.destroy();
      squirrel.shadow.destroy();
    }
    this.squirrels.length = 0;
  }

  private draw(): void {
    for (const squirrel of this.squirrels) {
      let pose: SquirrelPose = squirrel.sitting ? 'sit' : 'stand';
      let lift = 0;
      if (!this.reduced && squirrel.state !== 'forage') {
        const period = squirrel.state === 'dash' ? DASH_MS : BOUND_MS;
        const phase = (squirrel.clock % period) / period;
        pose = phase < 0.6 ? 'leap' : 'stand';
        lift = phase < 0.6 ? Math.round(Math.sin((phase / 0.6) * Math.PI) * 3) : 0;
      }
      squirrel.image
        .setFrame(SQUIRREL_POSES.indexOf(pose))
        .setFlipX(squirrel.facesLeft)
        .setPosition(Math.round(squirrel.x), Math.round(squirrel.y) - lift)
        .setDepth(squirrel.y);
      squirrel.shadow.setPosition(Math.round(squirrel.x), Math.round(squirrel.y) - 1);
    }
  }
}
