import * as Phaser from 'phaser';
import { TextureKeys } from '../../art/textureKeys';
import type { MapDefinition } from '../../maps/mapTypes';
import {
  marksOn,
  placeOnRoute,
  routeField,
  trailFrom,
  type RouteField,
  type Trail,
} from '../../maps/route';
import { Depth } from '../../systems/depth';
import type { Point } from '../../utils/geometry';
import type { ExitGate } from './ExitGates';

/** One mark every this many pixels of walking (a tile and a half). */
const SPACING = 24;
/**
 * The first mark at least this far in front of her (past her head as she walks up: she is
 * 32 pixels tall), and none this close to the exit, whose own arrow shows there.
 */
const AHEAD = 30;
/** How many marks show in front of her. */
const COUNT = 5;
/** How quickly marks fade in and out (fraction of full a second). */
const FADE = 3;
/** On the ground: always this faint, a little brighter as the glow passes. */
const ALPHA = { base: 0.45, glow: 0.35 } as const;
/** The glow travels toward the exit: one pass every this long, this far apart (pixels). */
const GLOW_PERIOD = 1800;
const GLOW_SPACING = SPACING * 6;
/** After dark, the gold copy over the night tint, at most this strong. */
const NIGHT_ALPHA = { base: 0.22, glow: 0.28 } as const;
const GOLD = 0xffd98a;

interface Mark {
  readonly ground: Phaser.GameObjects.Image;
  readonly night: Phaser.GameObjects.Image;
  readonly distance: number;
  /** 0 hidden … 1 fully there. */
  shown: number;
  wanted: boolean;
}

export interface WayTrailOptions {
  /** The way forward, when it is open. */
  readonly gate: () => ExitGate | undefined;
  /** The setting ("Show the way"). */
  readonly enabled: () => boolean;
  readonly reducedMotion: () => boolean;
  /** 0 daylight … 1 night. */
  readonly nightness: () => number;
}

/**
 * Faint arrows on the ground showing the way to the next place, once its way is open
 * (every memory needed here found). A few at a time in front of her, along the way she'd
 * walk (round buildings and water), fixed in the world as she walks: new ones fade in
 * ahead and those she passes fade out. A soft glow runs along them toward the exit.
 */
export class WayTrail {
  private readonly scene: Phaser.Scene;
  private readonly map: MapDefinition;
  private readonly options: WayTrailOptions;
  private readonly marks = new Map<string, Mark>();
  private field: { gate: ExitGate; field: RouteField } | null = null;
  /** The way being shown, from where it was worked out to the exit (tiles). */
  private trail: Trail | null = null;
  /** Her tile when the marks were last worked out. */
  private lastTile = '';
  private clock = 0;

  constructor(scene: Phaser.Scene, map: MapDefinition, options: WayTrailOptions) {
    this.scene = scene;
    this.map = map;
    this.options = options;
  }

  /** The marks showing (for checks). */
  get visible(): number {
    let count = 0;
    for (const mark of this.marks.values()) if (mark.wanted && mark.shown > 0.5) count++;
    return count;
  }

  /** `free`: she can walk now (no dialogue, menu, cutscene or walk together). */
  update(delta: number, her: Point, free: boolean): void {
    this.clock += delta;
    const gate = this.options.gate();
    const showing = free && gate !== undefined && gate.isOpen && this.options.enabled();
    if (showing) this.place(gate, her);
    else this.lastTile = '';
    if (!showing) for (const mark of this.marks.values()) mark.wanted = false;
    this.animate(delta);
  }

  destroy(): void {
    for (const mark of this.marks.values()) {
      mark.ground.destroy();
      mark.night.destroy();
    }
    this.marks.clear();
    this.field = null;
    this.trail = null;
  }

  /** Works out the marks in front of her when she moves onto another tile. */
  private place(gate: ExitGate, her: Point): void {
    if (this.field?.gate !== gate) {
      this.field = { gate, field: routeField(this.map, gate.exit) };
      this.trail = null;
    }
    const tile = { x: Math.floor(her.x / 16), y: Math.floor(her.y / 16) };
    const key = `${tile.x},${tile.y}`;
    if (key === this.lastTile) return;
    this.lastTile = key;
    // Keep to the way shown while she's on it or beside it; a new one once she strays.
    let index = this.trail ? placeOnRoute(this.trail.route, tile) : -1;
    if (index < 0 || !this.trail) {
      this.trail = trailFrom(this.field.field, tile);
      index = 0;
    }
    const wanted = new Set<string>();
    const marks = marksOn(this.trail.path, this.trail.left[index] ?? 0, {
      spacing: SPACING,
      ahead: AHEAD,
      count: COUNT,
    });
    for (const mark of marks) {
      const id = `${mark.x},${mark.y},${mark.direction}`;
      wanted.add(id);
      if (this.marks.has(id)) continue;
      const ground = this.scene.add
        .image(mark.x, mark.y, TextureKeys.Trail, mark.direction)
        .setDepth(Depth.Shadows + 4)
        .setAlpha(0);
      const night = this.scene.add
        .image(mark.x, mark.y, TextureKeys.Trail, mark.direction)
        .setDepth(Depth.Overhead + 51)
        .setBlendMode(Phaser.BlendModes.ADD)
        .setTint(GOLD)
        .setAlpha(0);
      this.marks.set(id, { ground, night, distance: mark.distance, shown: 0, wanted: true });
    }
    for (const [id, mark] of this.marks) mark.wanted = wanted.has(id);
  }

  private animate(delta: number): void {
    const step = (FADE * Math.min(delta, 100)) / 1000;
    const still = this.options.reducedMotion();
    const nightness = Phaser.Math.Clamp(this.options.nightness(), 0, 1);
    for (const [key, mark] of this.marks) {
      mark.shown = Phaser.Math.Clamp(mark.shown + (mark.wanted ? step : -step), 0, 1);
      if (!mark.wanted && mark.shown === 0) {
        mark.ground.destroy();
        mark.night.destroy();
        this.marks.delete(key);
        continue;
      }
      // The glow's peak moves toward the exit (to smaller distances) as time goes on.
      const phase = this.clock / GLOW_PERIOD + mark.distance / GLOW_SPACING;
      const glow = still ? 0.5 : ((1 + Math.cos(phase * Math.PI * 2)) / 2) ** 3;
      mark.ground.setAlpha(mark.shown * (ALPHA.base + ALPHA.glow * glow));
      const night = mark.shown * nightness * (NIGHT_ALPHA.base + NIGHT_ALPHA.glow * glow);
      mark.night.setAlpha(night).setVisible(night > 0.01);
    }
  }
}
