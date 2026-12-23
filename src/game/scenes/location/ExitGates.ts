import type * as Phaser from 'phaser';
import { TextureKeys } from '../../art/textureKeys';
import type { LocationEntry } from '../../content/locations';
import { sparkle } from '../../interactions/effects';
import type { ExitTarget, MapDefinition, MapExit } from '../../maps/mapTypes';
import { exitDirection } from '../../maps/placement';
import { rectsOverlap, type Rect } from '../../utils/geometry';
import { tileRect } from './buildWorld';
import { playSound } from '../../audio/soundBoard';

export interface ExitGate {
  readonly exit: MapExit;
  /** Where it leads. */
  readonly target: LocationEntry;
  readonly area: Rect;
  readonly isOpen: boolean;
}

interface Gate extends ExitGate {
  isOpen: boolean;
  readonly arrow: Phaser.GameObjects.Image;
  readonly bob: Phaser.Tweens.Tween;
  readonly rest: { readonly x: number; readonly y: number };
}

const ARROW_ANGLE = { right: 0, down: 90, left: 180, up: -90 } as const;
/** How far the arrow bobs toward the way out, in pixels. */
const BOB = 2;

/**
 * The ways out of a place. Walking into one reports it once (until the player steps
 * out again). Open exits show a small bobbing arrow pointing the way.
 */
export class ExitGates {
  private readonly scene: Phaser.Scene;
  private readonly gates: Gate[] = [];
  private inside: Gate | null = null;

  constructor(
    scene: Phaser.Scene,
    map: MapDefinition,
    targets: (to: ExitTarget) => LocationEntry | undefined,
    isOpen: (to: ExitTarget) => boolean,
  ) {
    this.scene = scene;
    for (const exit of map.exits) {
      const target = targets(exit.to);
      if (!target) continue;
      const area = tileRect(exit);
      const direction = exitDirection(map, exit);
      const x = area.x + area.width / 2;
      const y = area.y + area.height / 2;
      const arrow = scene.add.image(x, y, TextureKeys.ExitArrow).setAngle(ARROW_ANGLE[direction]);
      arrow.setDepth(area.y + area.height);
      const dx = direction === 'right' ? BOB : direction === 'left' ? -BOB : 0;
      const dy = direction === 'down' ? BOB : direction === 'up' ? -BOB : 0;
      const bob = scene.tweens.add({
        targets: arrow,
        x: x + dx,
        y: y + dy,
        duration: 550,
        ease: 'Sine.easeInOut',
        yoyo: true,
        repeat: -1,
      });
      const open = isOpen(exit.to);
      arrow.setVisible(open);
      this.gates.push({ exit, target, area, isOpen: open, arrow, bob, rest: { x, y } });
    }
  }

  get all(): readonly ExitGate[] {
    return this.gates;
  }

  /** The exit the player has just walked into, once per entry; otherwise null. */
  check(feet: Rect): ExitGate | null {
    const gate = this.gates.find((candidate) => rectsOverlap(feet, candidate.area)) ?? null;
    const entered = gate !== null && gate !== this.inside ? gate : null;
    this.inside = gate;
    return entered;
  }

  /** Forgets that the player is standing in an exit (after moving them out of it). */
  reset(): void {
    this.inside = null;
  }

  /** Keeps the arrows still (reduced motion) or lets them bob. */
  setReducedMotion(reduced: boolean): void {
    for (const gate of this.gates) {
      if (reduced) {
        gate.bob.pause();
        gate.arrow.setPosition(gate.rest.x, gate.rest.y);
      } else {
        gate.bob.resume();
      }
    }
  }

  /** Opens an exit, with a little sparkle to draw the eye. */
  open(to: ExitTarget): void {
    for (const gate of this.gates) {
      if (gate.exit.to !== to || gate.isOpen) continue;
      gate.isOpen = true;
      gate.arrow.setVisible(true);
      sparkle(this.scene, gate.area);
      playSound('sparkle', { volume: 0.6 });
    }
  }
}
