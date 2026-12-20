import type * as Phaser from 'phaser';
import { registerCharacter } from '../../characters/characterTextures';
import { BACKGROUND_SKATERS } from '../../config/skaters';
import { Character } from '../../entities/Character';
import { Loop, iceBounds, insetRect } from '../../maps/ice';
import type { MapDefinition } from '../../maps/mapTypes';
import type { Point } from '../../utils/geometry';
import { SWERVE, swerveAround } from '../../utils/skating';

const STILL = { x: 0, y: 0 } as const;

interface Skater {
  readonly character: Character;
  readonly loop: Loop;
  readonly speed: number;
  distance: number;
  swerve: number;
  /** Seconds into its rhythm of pushing and gliding. */
  rhythm: number;
}

/**
 * People skating laps of the rink in the background, counterclockwise as at a public
 * session, each in their own lane and at their own pace. They never collide with
 * anyone: they swerve toward the middle to pass her and him. With reduced motion they
 * stand still on the ice.
 */
export class Skaters {
  private readonly skaters: Skater[] = [];
  private readonly avoid: () => readonly Point[];
  private reduced = false;

  constructor(scene: Phaser.Scene, map: MapDefinition, avoid: () => readonly Point[]) {
    this.avoid = avoid;
    const ice = iceBounds(map);
    const count = Math.min(map.skaters, BACKGROUND_SKATERS.length);
    if (!ice || count === 0) return;
    for (let index = 0; index < count; index++) {
      const definition = BACKGROUND_SKATERS[index];
      if (!definition) continue;
      registerCharacter(scene.textures, scene.anims, definition);
      // Lanes from the boards inward; spread out around the loop.
      const inset = 20 + (index % 3) * 16;
      const loop = new Loop(insetRect(ice, inset), 44 - (index % 3) * 10);
      const distance = (loop.length * index) / count + index * 37;
      const start = loop.at(distance);
      const character = new Character(scene, definition, start.x, start.y);
      character.setOnIce(true);
      this.skaters.push({
        character,
        loop,
        speed: 30 + ((index * 7) % 15),
        distance,
        swerve: 0,
        rhythm: index * 0.9,
      });
    }
  }

  get characters(): readonly Character[] {
    return this.skaters.map((skater) => skater.character);
  }

  update(deltaMs: number): void {
    const seconds = Math.min(deltaMs, 50) / 1000;
    if (seconds <= 0) return;
    const others = this.avoid();
    for (const skater of this.skaters) {
      const { character } = skater;
      if (this.reduced) {
        character.followPath(character.x, character.y, STILL, STILL);
        continue;
      }
      skater.distance += skater.speed * seconds;
      const point = skater.loop.at(skater.distance);
      const heading = { x: Math.cos(point.heading), y: Math.sin(point.heading) };
      // Toward the middle is to the left of travel (the loop runs counterclockwise).
      const inward = { x: heading.y, y: -heading.x };
      const goal = swerveAround(point, heading, inward, skater.swerve, others);
      const step = SWERVE.speed * seconds;
      skater.swerve += Math.max(-step, Math.min(step, goal - skater.swerve));
      const x = point.x + inward.x * skater.swerve;
      const y = point.y + inward.y * skater.swerve;
      const velocity = { x: (x - character.x) / seconds, y: (y - character.y) / seconds };
      // A couple of pushes, then a long glide.
      skater.rhythm = (skater.rhythm + seconds) % 2.6;
      character.followPath(x, y, velocity, skater.rhythm < 0.9 ? heading : STILL);
    }
  }

  syncVisuals(): void {
    for (const skater of this.skaters) skater.character.syncVisuals();
  }

  setReducedMotion(reduced: boolean): void {
    this.reduced = reduced;
  }

  destroy(): void {
    for (const skater of this.skaters) skater.character.destroy();
    this.skaters.length = 0;
  }
}
