import type * as Phaser from 'phaser';
import { balloonTextureKey } from '../../art/rideArt';
import { registerCharacter } from '../../characters/characterTextures';
import type { CharacterDefinition } from '../../characters/types';
import { GAME_CONFIG } from '../../config/gameConfig';
import { STUDENTS } from '../../config/students';
import { VISITORS } from '../../config/visitors';
import { Character } from '../../entities/Character';
import type { MapDefinition } from '../../maps/mapTypes';
import {
  STUDENT,
  between,
  headingBetween,
  isBlocked,
  nextNode,
  rightOf,
  sidestep,
} from '../../maps/students';
import { walkwayDoors, walkwayGraph, type WalkNode } from '../../maps/walkways';
import type { Point } from '../../utils/geometry';
import { createRng, type Rng } from '../../utils/random';

const STILL = { x: 0, y: 0 } as const;

type StudentState = 'walking' | 'paused' | 'entering' | 'inside' | 'leaving';

/** A balloon's string is held this far above the feet (pixels); it bobs a little. */
const BALLOON = { above: 11, side: 6, bob: 1.5, periodMs: 1700 } as const;

interface Student {
  readonly character: Character;
  /** The balloon a visitor carries, if any. */
  readonly balloon?: Phaser.GameObjects.Image;
  readonly speed: number;
  /** The walkway it is on: from one node to the next. */
  from: number;
  to: number;
  /** How far along it (pixels). */
  distance: number;
  /** How far right of its lane it has stepped (pixels; negative: left). */
  offset: number;
  /** Where it is drawn (eased toward where it should be, so corners are smooth). */
  x: number;
  y: number;
  state: StudentState;
  /** Time left in the current state (ms). */
  timer: number;
}

/**
 * Students walking about campus (and visitors about a theme park): along the walkways
 * from junction to junction, keeping right, stepping aside for her and him (and each
 * other), now and then stopping for a moment, and going in and out of the buildings
 * where walkways end. They never block anyone. Visitors may carry a balloon. With
 * reduced motion they stand still.
 */
export class Students {
  private readonly students: Student[] = [];
  private readonly graph: WalkNode[];
  private readonly doors: number[];
  private readonly rng: Rng;
  private readonly avoid: () => readonly Point[];
  private reduced = false;
  private clock = 0;

  constructor(scene: Phaser.Scene, map: MapDefinition, avoid: () => readonly Point[]) {
    this.avoid = avoid;
    this.rng = createRng(6607 + map.width * 13 + map.height);
    const people: { definition: CharacterDefinition; balloon?: number }[] = [
      ...STUDENTS.slice(0, map.students).map((definition) => ({ definition })),
      ...VISITORS.slice(0, map.visitors).map(({ definition, balloon }) =>
        // At a night market, no balloons.
        map.balloons === false || balloon === undefined ? { definition } : { definition, balloon },
      ),
    ];
    this.graph = people.length > 0 ? walkwayGraph(map.walkways) : [];
    this.doors = walkwayDoors(this.graph);
    const edges = this.graph.flatMap((node, index) => node.links.map((link) => [index, link]));
    for (let index = 0; index < people.length && edges.length > 0; index++) {
      const { definition, balloon } = people[index]!;
      const edge = edges[Math.floor(this.rng() * edges.length)];
      if (!edge) continue;
      registerCharacter(scene.textures, scene.anims, definition);
      const [from, to] = edge as [number, number];
      const a = this.graph[from]!;
      const b = this.graph[to]!;
      const distance = this.rng() * Math.hypot(b.x - a.x, b.y - a.y);
      const start = this.lanePoint(from, to, distance, 0);
      const character = new Character(scene, definition, start.x, start.y);
      const speed = STUDENT.speed.min + this.rng() * (STUDENT.speed.max - STUDENT.speed.min);
      character.setPace(speed / GAME_CONFIG.playerSpeed);
      const student: Student = {
        character,
        ...(balloon !== undefined
          ? {
              balloon: scene.add
                .image(start.x, start.y, balloonTextureKey(balloon))
                .setOrigin(0.5, 1),
            }
          : {}),
        speed,
        from,
        to,
        distance,
        offset: 0,
        x: start.x,
        y: start.y,
        state: 'walking',
        timer: 0,
      };
      // A few start inside a building, so they don't all appear at once.
      if (index % 4 === 3 && this.doors.length > 0) {
        student.state = 'inside';
        student.timer = between(STUDENT.insideMs, this.rng);
        character.setAlpha(0);
      }
      this.students.push(student);
      this.placeBalloon(student);
    }
  }

  get count(): number {
    return this.students.length;
  }

  /** Everyone's position and what they are doing (for tests and the dev overlay). */
  get states(): readonly { x: number; y: number; state: StudentState }[] {
    return this.students.map(({ x, y, state }) => ({ x, y, state }));
  }

  /** Where the students are (that can be seen), for anyone keeping out of their way. */
  get positions(): readonly Point[] {
    return this.students.filter((s) => s.state !== 'inside').map(({ x, y }) => ({ x, y }));
  }

  update(deltaMs: number): void {
    const ms = Math.min(deltaMs, 50);
    if (ms <= 0) return;
    if (!this.reduced) this.clock += ms;
    const people = this.avoid();
    for (const student of this.students) {
      if (this.reduced) {
        student.character.followPath(student.x, student.y, STILL, STILL);
        continue;
      }
      this.step(student, ms, people);
    }
  }

  syncVisuals(): void {
    for (const student of this.students) {
      student.character.syncVisuals();
      this.placeBalloon(student);
    }
  }

  setReducedMotion(reduced: boolean): void {
    this.reduced = reduced;
  }

  destroy(): void {
    for (const student of this.students) {
      student.character.destroy();
      student.balloon?.destroy();
    }
    this.students.length = 0;
  }

  /** A balloon floats above the visitor's hand, on the side away from the way they face. */
  private placeBalloon(student: Student): void {
    const { balloon, character } = student;
    if (!balloon) return;
    const sprite = character.sprite;
    const side = character.facing === 'left' ? -BALLOON.side : BALLOON.side;
    const bob =
      Math.sin((this.clock / BALLOON.periodMs) * Math.PI * 2 + student.speed) * BALLOON.bob;
    balloon
      .setPosition(Math.round(sprite.x + side), Math.round(sprite.y - BALLOON.above + bob))
      .setAlpha(sprite.alpha)
      // Behind them when they face away, in front otherwise.
      .setDepth(sprite.depth + (character.facing === 'up' ? -0.1 : 0.1));
  }

  private step(student: Student, ms: number, people: readonly Point[]): void {
    const { character } = student;
    const seconds = ms / 1000;
    student.timer -= ms;
    if (student.state === 'inside') {
      if (student.timer > 0) return;
      // Out of a building somewhere, onto its walkway.
      const door = this.doors[Math.floor(this.rng() * this.doors.length)];
      const next = door === undefined ? undefined : this.graph[door]?.links[0];
      if (door === undefined || next === undefined) return;
      student.from = door;
      student.to = next;
      student.distance = 0;
      student.offset = 0;
      const start = this.lanePoint(door, next, 0, 0);
      student.x = start.x;
      student.y = start.y;
      character.placeAt(start.x, start.y);
      student.state = 'leaving';
      student.timer = STUDENT.fadeMs;
    }
    if (student.state === 'entering') {
      character.followPath(student.x, student.y, STILL, STILL);
      character.setAlpha(Math.max(0, student.timer / STUDENT.fadeMs));
      if (student.timer <= 0) {
        student.state = 'inside';
        student.timer = between(STUDENT.insideMs, this.rng);
      }
      return;
    }
    if (student.state === 'paused') {
      character.followPath(student.x, student.y, STILL, STILL);
      if (student.timer <= 0) student.state = 'walking';
      return;
    }
    if (student.state === 'leaving') {
      character.setAlpha(Math.min(1, 1 - student.timer / STUDENT.fadeMs));
      if (student.timer <= 0) student.state = 'walking';
    }

    const a = this.graph[student.from]!;
    const b = this.graph[student.to]!;
    const heading = headingBetween(a, b);
    const lane = this.lanePoint(student.from, student.to, student.distance, 0);
    const others = [
      ...people,
      ...this.students
        .filter((other) => other !== student && other.state !== 'inside')
        .map(({ x, y }) => ({ x, y })),
    ];
    const goal = sidestep(lane, heading, student.offset, others);
    const shift = STUDENT.sidestepSpeed * seconds;
    student.offset += Math.max(-shift, Math.min(shift, goal - student.offset));
    const blocked = isBlocked({ x: student.x, y: student.y }, heading, others);
    if (!blocked) student.distance += student.speed * seconds;

    const length = Math.hypot(b.x - a.x, b.y - a.y);
    if (student.distance >= length) this.arrive(student, student.distance - length);

    // Ease toward the lane, so turning a corner doesn't jump.
    const target = this.lanePoint(student.from, student.to, student.distance, student.offset);
    const dx = target.x - student.x;
    const dy = target.y - student.y;
    const gap = Math.hypot(dx, dy);
    const reach = (student.speed + 20) * seconds;
    const moved = gap <= reach ? 1 : reach / gap;
    student.x += dx * moved;
    student.y += dy * moved;
    const walking = !blocked;
    const facing = gap > 0.01 ? { x: dx / gap, y: dy / gap } : heading;
    const velocity = walking ? { x: facing.x * student.speed, y: facing.y * student.speed } : STILL;
    character.followPath(student.x, student.y, velocity, walking ? facing : STILL);
  }

  /** Reached the end of a walkway: in at a door, or on along another walkway. */
  private arrive(student: Student, overshoot: number): void {
    const at = student.to;
    if (this.graph[at]?.links.length === 1 && this.doors.length > 0) {
      student.distance = Math.hypot(
        this.graph[at].x - this.graph[student.from]!.x,
        this.graph[at].y - this.graph[student.from]!.y,
      );
      student.state = 'entering';
      student.timer = STUDENT.fadeMs;
      return;
    }
    const next = nextNode(this.graph, student.from, at, this.rng);
    if (next === undefined) return;
    student.from = at;
    student.to = next;
    student.distance = overshoot;
    if (this.rng() < STUDENT.pauseChance) {
      student.state = 'paused';
      student.timer = between(STUDENT.pauseMs, this.rng);
    }
  }

  /** A point on a walkway, `distance` along it, keeping right by the lane plus `offset`. */
  private lanePoint(from: number, to: number, distance: number, offset: number): Point {
    const a = this.graph[from]!;
    const b = this.graph[to]!;
    const heading = headingBetween(a, b);
    const right = rightOf(heading);
    const side = STUDENT.lane + offset;
    return {
      x: a.x + heading.x * distance + right.x * side,
      y: a.y + heading.y * distance + right.y * side,
    };
  }
}
