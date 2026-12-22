import type * as Phaser from 'phaser';
import { TextureKeys } from '../../art/textureKeys';
import {
  BIRD_POSES,
  GULL,
  SONGBIRDS,
  DUCK_KINDS,
  DUCK_POSES,
  type BirdPose,
} from '../../art/wildlifeArt';
import type { MapDefinition } from '../../maps/mapTypes';
import {
  BIRD,
  DUCK,
  birdPerches,
  duckWaters,
  fleeDirection,
  gullPerches,
  isStartled,
  nextPaddle,
  pickSpot,
} from '../../maps/wildlife';
import { Depth } from '../../systems/depth';
import type { Point } from '../../utils/geometry';
import { createRng, type Rng } from '../../utils/random';

type BirdState = 'ground' | 'flying' | 'away' | 'landing';

interface Bird {
  readonly image: Phaser.GameObjects.Image;
  readonly kind: number;
  /** Where it lands: on the grass, or for a gull, the sand. */
  readonly perches: readonly Point[];
  state: BirdState;
  /** Where it stands (or will land), in world pixels. */
  x: number;
  y: number;
  /** Height above the ground while flying. */
  lift: number;
  velocity: Point;
  /** Time left in the current thing it is doing (ms). */
  timer: number;
  pose: BirdPose;
  facesLeft: boolean;
  /** For landing: where it flies in from. */
  from: Point;
  flap: number;
}

interface Duck {
  readonly image: Phaser.GameObjects.Image;
  readonly kind: number;
  x: number;
  y: number;
  target: Point | undefined;
  timer: number;
  dabbling: boolean;
  stroke: number;
  facesLeft: boolean;
}

const LANDING_MS = 1300;

/**
 * The park's animals: little birds pecking about on the grass, which flutter off when
 * someone comes close and later land somewhere else, and ducks paddling on the water.
 * With reduced motion they keep still.
 */
export class Wildlife {
  private readonly birds: Bird[] = [];
  private readonly ducks: Duck[] = [];
  private readonly waters: Point[];
  private readonly rng: Rng;
  /** Everyone birds are wary of (her, and him). */
  private readonly people: () => readonly Point[];
  private reducedMotion = false;

  constructor(scene: Phaser.Scene, map: MapDefinition, people: () => readonly Point[]) {
    this.people = people;
    this.rng = createRng(5101 + map.width * 31 + map.height);
    const perches = map.birds > 0 ? birdPerches(map) : [];
    const sands = map.gulls > 0 ? gullPerches(map) : [];
    this.waters = map.ducks > 0 ? duckWaters(map) : [];

    const start = { x: (map.player.x + 0.5) * 16, y: (map.player.y + 0.5) * 16 };
    // Little birds of different kinds, then the gulls.
    const flock = [
      ...Array.from({ length: perches.length > 0 ? map.birds : 0 }, (_, i) => ({
        kind: i % SONGBIRDS,
        perches,
      })),
      ...Array.from({ length: sands.length > 0 ? map.gulls : 0 }, () => ({
        kind: GULL,
        perches: sands,
      })),
    ];
    for (const { kind, perches: from } of flock) {
      const spot = pickSpot(from, this.rng, [start], BIRD.landFar) ?? start;
      const image = scene.add.image(spot.x, spot.y, TextureKeys.Birds, 0).setOrigin(0.5, 1);
      this.birds.push({
        image,
        kind,
        perches: from,
        state: 'ground',
        x: spot.x,
        y: spot.y,
        lift: 0,
        velocity: { x: 0, y: 0 },
        timer: 300 + this.rng() * 1500,
        pose: 'stand',
        facesLeft: this.rng() < 0.5,
        from: spot,
        flap: 0,
      });
    }
    for (let i = 0; i < map.ducks && this.waters.length > 0; i++) {
      const spot = this.waters[Math.floor(this.rng() * this.waters.length)]!;
      const image = scene.add.image(spot.x, spot.y, TextureKeys.Ducks, 0).setOrigin(0.5, 1);
      this.ducks.push({
        image,
        // Mostly pairs: a drake, then a hen.
        kind: i % DUCK_KINDS.length,
        x: spot.x,
        y: spot.y,
        target: undefined,
        timer: this.rng() * 3000,
        dabbling: false,
        stroke: this.rng() * 1000,
        facesLeft: this.rng() < 0.5,
      });
    }
    this.draw();
  }

  setReducedMotion(reduced: boolean): void {
    this.reducedMotion = reduced;
    if (!reduced) return;
    // Everyone settles where they are (a bird in the air lands back on its spot).
    for (const bird of this.birds) {
      bird.state = 'ground';
      bird.lift = 0;
      bird.pose = 'stand';
      bird.image.setVisible(true).setAlpha(1);
    }
    for (const duck of this.ducks) duck.dabbling = false;
    this.draw();
  }

  update(deltaMs: number): void {
    if (this.reducedMotion) return;
    const dt = Math.min(deltaMs, 50);
    const people = this.people();
    for (const bird of this.birds) this.updateBird(bird, dt, people);
    for (const duck of this.ducks) this.updateDuck(duck, dt);
    this.draw();
  }

  destroy(): void {
    for (const bird of this.birds) bird.image.destroy();
    for (const duck of this.ducks) duck.image.destroy();
    this.birds.length = 0;
    this.ducks.length = 0;
  }

  private updateBird(bird: Bird, dt: number, people: readonly Point[]): void {
    const seconds = dt / 1000;
    bird.timer -= dt;
    switch (bird.state) {
      case 'ground': {
        if (isStartled(bird, people)) {
          const away = fleeDirection(bird, people);
          bird.state = 'flying';
          bird.velocity = { x: away.x * BIRD.flightSpeed, y: away.y * BIRD.flightSpeed };
          bird.facesLeft = away.x < 0;
          bird.timer = 1600;
          return;
        }
        if (bird.timer <= 0) this.nextGroundMove(bird);
        // Hops are quick: back to standing once the hop is over.
        if (bird.pose === 'hop' && bird.timer < 120) bird.pose = 'stand';
        if (bird.pose === 'peck' && bird.timer < 150) bird.pose = 'stand';
        return;
      }
      case 'flying': {
        bird.x += bird.velocity.x * seconds;
        bird.y += bird.velocity.y * seconds * 0.35;
        bird.lift += -bird.velocity.y * seconds * 0.65 + 20 * seconds;
        bird.flap += dt;
        bird.pose = Math.floor(bird.flap / 70) % 2 === 0 ? 'wings-up' : 'wings-down';
        if (bird.timer <= 0) {
          bird.state = 'away';
          bird.timer = BIRD.awayMs.min + this.rng() * (BIRD.awayMs.max - BIRD.awayMs.min);
        }
        return;
      }
      case 'away': {
        if (bird.timer > 0) return;
        const spot = pickSpot(bird.perches, this.rng, people, BIRD.landFar);
        if (!spot) return;
        bird.state = 'landing';
        bird.from = { x: spot.x + (this.rng() < 0.5 ? -1 : 1) * 110, y: spot.y };
        bird.x = spot.x;
        bird.y = spot.y;
        bird.facesLeft = bird.from.x > spot.x;
        bird.timer = LANDING_MS;
        return;
      }
      case 'landing': {
        bird.flap += dt;
        bird.pose = Math.floor(bird.flap / 80) % 2 === 0 ? 'wings-up' : 'wings-down';
        if (bird.timer <= 0) {
          bird.state = 'ground';
          bird.lift = 0;
          bird.pose = 'stand';
          bird.timer = 600 + this.rng() * 1200;
        }
        return;
      }
    }
  }

  /** Pecking, a hop, a look round, or just standing a moment. */
  private nextGroundMove(bird: Bird): void {
    const roll = this.rng();
    if (roll < 0.4) {
      bird.pose = 'peck';
      bird.timer = 380;
    } else if (roll < 0.7) {
      const step = (this.rng() < 0.5 ? -1 : 1) * (3 + this.rng() * 3);
      const target = { x: bird.x + step, y: bird.y + (this.rng() - 0.5) * 4 };
      // Hops stay on open ground, near the perch.
      if (this.nearPerch(bird, target)) {
        bird.x = target.x;
        bird.y = target.y;
        bird.facesLeft = step < 0;
        bird.pose = 'hop';
        bird.timer = 260;
        return;
      }
      bird.timer = 300;
    } else if (roll < 0.85) {
      bird.facesLeft = !bird.facesLeft;
      bird.pose = 'stand';
      bird.timer = 500 + this.rng() * 900;
    } else {
      bird.pose = 'stand';
      bird.timer = 900 + this.rng() * 1600;
    }
  }

  private nearPerch(bird: Bird, point: Point): boolean {
    return bird.perches.some(
      (perch) => Math.abs(perch.x - point.x) <= 8 && Math.abs(perch.y - point.y) <= 8,
    );
  }

  private updateDuck(duck: Duck, dt: number): void {
    duck.timer -= dt;
    duck.stroke += dt;
    if (duck.target) {
      const dx = duck.target.x - duck.x;
      const dy = duck.target.y - duck.y;
      const distance = Math.hypot(dx, dy);
      const step = (DUCK.speed * dt) / 1000;
      if (distance <= step) {
        duck.x = duck.target.x;
        duck.y = duck.target.y;
        duck.target = undefined;
        duck.timer = DUCK.pauseMs.min + this.rng() * (DUCK.pauseMs.max - DUCK.pauseMs.min);
        duck.dabbling = this.rng() < 0.35;
      } else {
        duck.x += (dx / distance) * step;
        duck.y += (dy / distance) * step;
        if (Math.abs(dx) > 0.5) duck.facesLeft = dx < 0;
      }
      return;
    }
    if (duck.dabbling && duck.timer < DUCK.pauseMs.min / 2) duck.dabbling = false;
    if (duck.timer <= 0) {
      duck.dabbling = false;
      duck.target = nextPaddle(duck, this.waters, this.rng);
      if (!duck.target) duck.timer = DUCK.pauseMs.max;
    }
  }

  private draw(): void {
    for (const bird of this.birds) {
      const visible = bird.state !== 'away';
      bird.image.setVisible(visible);
      if (!visible) continue;
      let x = bird.x;
      let y = bird.y;
      let lift = bird.lift;
      if (bird.state === 'landing') {
        // Gliding in from the side and down out of the sky.
        const t = 1 - Math.max(0, bird.timer) / LANDING_MS;
        x = bird.from.x + (bird.x - bird.from.x) * t;
        lift = (1 - t) * 60;
        y = bird.y;
      }
      const pose = BIRD_POSES.indexOf(bird.pose);
      bird.image
        .setFrame(bird.kind * BIRD_POSES.length + pose)
        .setFlipX(bird.facesLeft)
        .setPosition(Math.round(x), Math.round(y - lift))
        // In the air, over everything; on the ground, among everyone by its feet.
        .setDepth(lift > 2 ? Depth.Overhead - 30 : y);
    }
    for (const duck of this.ducks) {
      const pose = duck.dabbling ? 2 : Math.floor(duck.stroke / (duck.target ? 380 : 900)) % 2;
      duck.image
        .setFrame(duck.kind * DUCK_POSES.length + pose)
        .setFlipX(duck.facesLeft)
        .setPosition(Math.round(duck.x), Math.round(duck.y))
        .setDepth(duck.y);
    }
  }
}
