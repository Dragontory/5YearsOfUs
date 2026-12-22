import * as Phaser from 'phaser';
import { riderTextureKey } from '../../art/rideArt';
import { RIDE_SPECS, rideTopTextureKey, riderAt, type RideSpec } from '../../maps/rides';
import type { PlacedProp } from './buildWorld';

/** Where the riders are drawn, above the ride's floor (its base y). */
const LAYER = { shadows: 0.02, back: 0.1, backLines: 0.12, top: 0.2, frontLines: 0.25, front: 0.3 };
const POLE = 0xf4c542;
const ARM = 0xaeb6c0;

interface Ride {
  readonly spec: RideSpec;
  readonly x: number;
  readonly y: number;
  readonly riders: Phaser.GameObjects.Image[];
  readonly back: Phaser.GameObjects.Graphics;
  readonly front: Phaser.GameObjects.Graphics;
  readonly floor: Phaser.GameObjects.Graphics;
  readonly top: Phaser.GameObjects.Image;
}

/**
 * The rides going round: carousel horses rising and falling on their poles, teacups
 * spinning as they circle, rockets flying round the column on their arms, gondolas
 * going round the Ferris wheel. Each ride's
 * prop is its floor; the riders go round above it, behind or in front of the ride's
 * middle (its column and canopy) as they pass. With reduced motion they stand still.
 */
export class Rides {
  private readonly rides: Ride[] = [];
  private clock = 0;
  private reduced = false;

  constructor(scene: Phaser.Scene, props: readonly PlacedProp[]) {
    for (const { prop, image } of props) {
      const spec = RIDE_SPECS[prop.kind];
      if (!spec) continue;
      const x = image.x;
      const y = image.y;
      const ride: Ride = {
        spec,
        x,
        y,
        riders: Array.from({ length: spec.riders }, (_, index) =>
          scene.add
            .image(x, y, riderTextureKey(spec.rider, index), 0)
            // A wheel's gondolas hang below the rim.
            .setOrigin(0.5, spec.upright ? 0 : 1),
        ),
        floor: scene.add.graphics().setDepth(y + LAYER.shadows),
        back: scene.add.graphics().setDepth(y + LAYER.backLines),
        front: scene.add.graphics().setDepth(y + LAYER.frontLines),
        top: scene.add
          .image(x, y, rideTopTextureKey(prop.kind))
          .setOrigin(0.5, 1)
          .setDepth(y + LAYER.top),
      };
      this.rides.push(ride);
      this.draw(ride);
    }
  }

  get count(): number {
    return this.rides.length;
  }

  /** The riders' places (for tests and the dev overlay). */
  get riders(): readonly { x: number; y: number; front: boolean }[] {
    return this.rides.flatMap((ride) =>
      ride.riders.map((image) => ({ x: image.x, y: image.y, front: image.depth > ride.y + 0.2 })),
    );
  }

  update(deltaMs: number): void {
    if (this.reduced || this.rides.length === 0) return;
    this.clock += Math.min(deltaMs, 50);
    for (const ride of this.rides) this.draw(ride);
  }

  setReducedMotion(reduced: boolean): void {
    this.reduced = reduced;
  }

  destroy(): void {
    for (const ride of this.rides) {
      for (const rider of ride.riders) rider.destroy();
      ride.floor.destroy();
      ride.back.destroy();
      ride.front.destroy();
      ride.top.destroy();
    }
    this.rides.length = 0;
  }

  private draw(ride: Ride): void {
    const { spec, x, y } = ride;
    ride.floor.clear();
    ride.back.clear();
    ride.front.clear();
    ride.riders.forEach((image, index) => {
      const place = riderAt(spec, index, this.clock);
      const rx = Math.round(x + place.x);
      const ry = Math.round(y + place.y);
      image
        .setPosition(rx, ry)
        .setDepth(y + (place.front ? LAYER.front : LAYER.back))
        .setFlipX((spec.rider === 'horse' || spec.rider === 'rocket') && place.left);
      if (spec.rider === 'teacup') image.setFrame(place.turn);
      const lines = place.front ? ride.front : ride.back;
      if (spec.pole !== undefined) {
        lines.fillStyle(POLE, 1);
        lines.fillRect(
          rx,
          Math.round(y + place.poleTop),
          1,
          ry - 6 - Math.round(y + place.poleTop),
        );
      }
      if (spec.arm !== undefined) {
        lines.lineStyle(2, ARM, 1);
        lines.lineBetween(x, y + spec.arm, rx, ry - 5);
      }
      if (spec.lift > 0) {
        ride.floor.fillStyle(0x1e1830, 0.3);
        ride.floor.fillEllipse(rx, Math.round(y + place.shadowY), 14, 4);
      }
    });
  }
}
