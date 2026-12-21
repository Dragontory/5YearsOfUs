import type * as Phaser from 'phaser';
import { TextureKeys } from '../../art/textureKeys';
import { ANIMAL_POSES, animalTextureKey, type AnimalPose } from '../../art/zooAnimals';
import {
  ANIMAL_SPECS,
  animalSpots,
  nextPause,
  nextWander,
  spreadOut,
  stride,
  type AnimalKind,
} from '../../maps/animals';
import type { MapDefinition } from '../../maps/mapTypes';
import { Depth } from '../../systems/depth';
import type { Point } from '../../utils/geometry';
import { createRng, type Rng } from '../../utils/random';

interface Animal {
  readonly kind: AnimalKind;
  readonly image: Phaser.GameObjects.Image;
  readonly shadow: Phaser.GameObjects.Image;
  readonly spots: readonly Point[];
  x: number;
  y: number;
  /** Where it is walking to; undefined while it pauses. */
  target: Point | undefined;
  /** Time left in its pause (ms). */
  timer: number;
  acting: boolean;
  /** Time into its stride, for the walk cycle and hops. */
  clock: number;
  facesLeft: boolean;
}

/**
 * The zoo's animals wandering their exhibits: each walks a little way, pauses (sometimes
 * grazing, sitting or raising its trunk), then walks again, always within its exhibit.
 * The lion dancers prance about their stage the same way. With reduced motion they
 * keep still, standing.
 */
export class Animals {
  private readonly animals: Animal[] = [];
  private readonly rng: Rng;
  private reducedMotion = false;

  constructor(scene: Phaser.Scene, map: MapDefinition) {
    this.rng = createRng(8807 + map.width * 17 + map.height);
    for (const group of map.animals) {
      const spots = animalSpots(map, group);
      for (const start of spreadOut(spots, group.count, this.rng)) {
        const image = scene.add.image(start.x, start.y, animalTextureKey(group.kind), 0);
        image.setOrigin(0.5, 1);
        const shadow = scene.add
          .image(start.x, start.y, TextureKeys.ShadowLarge)
          .setOrigin(0.5, 0.5)
          .setDepth(Depth.Shadows)
          .setAlpha(0.6)
          .setScale(Math.max(0.5, image.width / 30), 1);
        const pause = nextPause(group.kind, this.rng);
        this.animals.push({
          kind: group.kind,
          image,
          shadow,
          spots,
          x: start.x + (this.rng() - 0.5) * 8,
          y: start.y + (this.rng() - 0.5) * 6,
          target: undefined,
          timer: pause.ms * this.rng(),
          acting: pause.acting,
          clock: this.rng() * 1000,
          facesLeft: this.rng() < 0.5,
        });
      }
    }
    this.draw();
  }

  /** How many animals there are (for checks). */
  get count(): number {
    return this.animals.length;
  }

  /** Where each animal is, and what it is doing (for checks). */
  get states(): readonly { kind: AnimalKind; x: number; y: number; walking: boolean }[] {
    return this.animals.map(({ kind, x, y, target }) => ({
      kind,
      x,
      y,
      walking: target !== undefined,
    }));
  }

  setReducedMotion(reduced: boolean): void {
    this.reducedMotion = reduced;
    if (!reduced) return;
    for (const animal of this.animals) {
      animal.target = undefined;
      animal.acting = false;
    }
    this.draw();
  }

  update(deltaMs: number): void {
    if (this.reducedMotion || this.animals.length === 0) return;
    const dt = Math.min(deltaMs, 50);
    for (const animal of this.animals) this.updateAnimal(animal, dt);
    this.draw();
  }

  destroy(): void {
    for (const animal of this.animals) {
      animal.image.destroy();
      animal.shadow.destroy();
    }
    this.animals.length = 0;
  }

  private updateAnimal(animal: Animal, dt: number): void {
    const spec = ANIMAL_SPECS[animal.kind];
    if (!animal.target) {
      animal.timer -= dt;
      if (animal.timer > 0) {
        if (animal.kind === 'lion-dancers') animal.clock += dt;
        return;
      }
      animal.target = nextWander(animal, animal.spots, spec.reach, this.rng);
      animal.acting = false;
      if (!animal.target) {
        animal.timer = nextPause(animal.kind, this.rng).ms;
        return;
      }
    }
    const dx = animal.target.x - animal.x;
    const dy = animal.target.y - animal.y;
    const distance = Math.hypot(dx, dy);
    const step = (spec.speed * dt) / 1000;
    animal.clock += dt;
    if (Math.abs(dx) > 0.5) animal.facesLeft = dx < 0;
    if (distance <= step) {
      animal.x = animal.target.x;
      animal.y = animal.target.y;
      animal.target = undefined;
      const pause = nextPause(animal.kind, this.rng);
      animal.timer = pause.ms;
      animal.acting = pause.acting;
      return;
    }
    animal.x += (dx / distance) * step;
    animal.y += (dy / distance) * step;
  }

  private draw(): void {
    for (const animal of this.animals) {
      const { gait } = ANIMAL_SPECS[animal.kind];
      const walking = animal.target !== undefined && !this.reducedMotion;
      // Dancers keep dancing while they pause; everyone else stands still.
      const moving = walking || (animal.kind === 'lion-dancers' && !this.reducedMotion);
      const { lift, step } = moving ? stride(gait, animal.clock) : { lift: 0, step: 0 };
      let pose: AnimalPose = step === 1 ? 'step' : 'stand';
      if (!walking && animal.acting && !this.reducedMotion) pose = 'act';
      const x = Math.round(animal.x);
      const y = Math.round(animal.y);
      animal.image
        .setFrame(ANIMAL_POSES.indexOf(pose))
        .setPosition(x, y - Math.round(lift))
        .setFlipX(animal.facesLeft)
        .setDepth(y);
      animal.shadow.setPosition(x, y - 1).setAlpha(lift > 0 ? 0.35 : 0.6);
    }
  }
}
