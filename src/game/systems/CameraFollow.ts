import type * as Phaser from 'phaser';
import { centerToScroll, clampCameraCenter, easeToward } from '../utils/camera';

export interface CameraFollowOptions {
  /** How quickly the camera catches up: the gap halves every this many ms. */
  readonly halfLifeMs: number;
  /** Aim this far above the target's feet so the whole character sits centered. */
  readonly offsetY: number;
}

interface Point {
  readonly x: number;
  readonly y: number;
}

/** Following her, the camera aims this far above her feet, so she sits centered (pixels). */
export const FOLLOW_OFFSET_Y = -12;

/**
 * Smooth camera follow that always scrolls by whole pixels, so the player, the ground
 * and every prop move in lockstep with no 1px shimmer. Also keeps the view inside the
 * world, and centers worlds smaller than the screen.
 */
export class CameraFollow {
  private readonly camera: Phaser.Cameras.Scene2D.Camera;
  private readonly worldWidth: number;
  private readonly worldHeight: number;
  private readonly options: CameraFollowOptions;
  private target: Point;
  private centerX = 0;
  private centerY = 0;

  constructor(
    camera: Phaser.Cameras.Scene2D.Camera,
    world: { readonly width: number; readonly height: number },
    target: Point,
    options: CameraFollowOptions,
  ) {
    this.camera = camera;
    this.worldWidth = world.width;
    this.worldHeight = world.height;
    this.options = options;
    this.target = target;
    this.snap();
  }

  /** Switches the follow target; the camera glides over unless `snap` is set. */
  follow(target: Point, snap = false): void {
    this.target = target;
    if (snap) this.snap();
  }

  update(deltaMs: number): void {
    const goalX = this.goalX();
    const goalY = this.goalY();
    this.centerX = easeToward(this.centerX, goalX, deltaMs, this.options.halfLifeMs);
    this.centerY = easeToward(this.centerY, goalY, deltaMs, this.options.halfLifeMs);
    this.apply();
  }

  private snap(): void {
    this.centerX = this.goalX();
    this.centerY = this.goalY();
    this.apply();
  }

  private goalX(): number {
    return clampCameraCenter(this.target.x, this.camera.width, this.worldWidth);
  }

  private goalY(): number {
    return clampCameraCenter(
      this.target.y + this.options.offsetY,
      this.camera.height,
      this.worldHeight,
    );
  }

  private apply(): void {
    this.camera.setScroll(
      centerToScroll(this.centerX, this.camera.width),
      centerToScroll(this.centerY, this.camera.height),
    );
  }
}
