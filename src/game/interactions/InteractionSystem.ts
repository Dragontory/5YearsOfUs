import * as Phaser from 'phaser';
import type { Character } from '../entities/Character';
import type { ActionInput } from '../systems/ActionInput';
import type { InputLock } from '../systems/InputLock';
import type { InteractionContext } from './actionHandlers';
import type { Interactable } from './Interactable';
import { placeIndicator } from './indicatorPlacement';
import { InteractionIndicator, type IndicatorState } from './InteractionIndicator';
import { InteractionLog, selectVariant } from './InteractionLog';
import { runActions, type ActionHandlers } from './runActions';
import {
  DEFAULT_TARGETING,
  findInteractionTarget,
  type TargetCandidate,
  type TargetingOptions,
} from './targeting';
import type { InteractionAction } from './types';

/** Events emitted on `InteractionSystem.events`, with an `InteractionEvent` payload. */
export const InteractionEvents = {
  Started: 'started',
  Finished: 'finished',
} as const;

export interface InteractionEvent {
  readonly id: string;
  /** Which time this is, counting from 1. */
  readonly count: number;
}

export interface InteractionSystemOptions {
  readonly lock: InputLock;
  readonly actions: ActionInput;
  readonly handlers: ActionHandlers<InteractionAction, InteractionContext>;
  readonly targeting?: TargetingOptions;
  /** Completion counts to continue from (e.g. from the save). */
  readonly log?: InteractionLog;
}

/** Characters are about this wide inside their 16 px frames. */
const PLAYER_VISIBLE_WIDTH = 12;

interface Entry {
  readonly interactable: Interactable;
  readonly indicator: InteractionIndicator;
}

/**
 * Finds what the player can interact with, shows indicators, and runs interactions
 * when the interact button is pressed. Input stays locked until an interaction has
 * completely finished (e.g. its dialogue is closed).
 */
export class InteractionSystem {
  /** Listen here to react to interactions (progress, memories, scripted events). */
  readonly events = new Phaser.Events.EventEmitter();
  readonly log: InteractionLog;
  private readonly scene: Phaser.Scene;
  private readonly options: InteractionSystemOptions;
  private readonly entries = new Map<string, Entry>();
  private player: Character;
  private focusedEntry: Entry | null = null;

  constructor(scene: Phaser.Scene, player: Character, options: InteractionSystemOptions) {
    this.scene = scene;
    this.player = player;
    this.options = options;
    this.log = options.log ?? new InteractionLog();
  }

  add(interactable: Interactable): void {
    const { id, icon } = interactable.definition;
    if (this.entries.has(id)) {
      throw new Error(`Two interactables share the id "${id}".`);
    }
    this.entries.set(id, { interactable, indicator: new InteractionIndicator(this.scene, icon) });
  }

  setPlayer(player: Character): void {
    this.player = player;
  }

  /** What pressing interact would use right now. */
  get focused(): Interactable | null {
    return this.focusedEntry?.interactable ?? null;
  }

  /** Call every frame after physics, so targeting uses final positions. */
  update(timeMs: number, deltaMs: number): void {
    const locked = this.options.lock.isLocked;
    let target: string | null = null;
    let nearby: readonly string[] = [];

    if (!locked) {
      const candidates: TargetCandidate[] = [];
      for (const [id, { interactable }] of this.entries) {
        if (interactable.isAvailable?.(this.player) === false) continue;
        candidates.push({ id, area: interactable.area(), from: interactable.definition.from });
      }
      const feet = this.player.feetArea();
      const probe = {
        x: feet.x + feet.width / 2,
        y: feet.y + feet.height / 2,
        facing: this.player.facing,
      };
      ({ target, nearby } = findInteractionTarget(
        probe,
        candidates,
        this.options.targeting ?? DEFAULT_TARGETING,
      ));
    }

    this.focusedEntry = target === null ? null : (this.entries.get(target) ?? null);
    const playerFigure = {
      x: this.player.x,
      y: this.player.y,
      height: this.player.height,
      width: PLAYER_VISIBLE_WIDTH,
    };
    for (const [id, entry] of this.entries) {
      const state: IndicatorState =
        id === target ? 'focused' : nearby.includes(id) ? 'nearby' : 'hidden';
      const position = placeIndicator(entry.interactable.indicatorAnchor(), playerFigure);
      entry.indicator.update(position, state, timeMs, deltaMs);
    }

    if (this.focusedEntry && this.options.actions.consume('interact')) {
      void this.run(this.focusedEntry.interactable);
    }
  }

  /** Runs an interaction right away. Resolves once it has fully finished. */
  async run(interactable: Interactable): Promise<void> {
    const { id, variants } = interactable.definition;
    const release = this.options.lock.acquire(`interaction:${id}`);
    const player = this.player;
    const count = this.log.count(id) + 1;

    player.stop();
    interactable.begin?.(player);
    this.events.emit(InteractionEvents.Started, { id, count } satisfies InteractionEvent);
    try {
      const actions = selectVariant(variants, count - 1) ?? [];
      await runActions(actions, this.options.handlers, { scene: this.scene, interactable, player });
    } catch (error) {
      console.error(`Interaction "${id}" failed:`, error);
    } finally {
      interactable.end?.(player);
      this.log.record(id);
      release();
      this.events.emit(InteractionEvents.Finished, { id, count } satisfies InteractionEvent);
    }
  }

  destroy(): void {
    for (const { indicator } of this.entries.values()) {
      indicator.destroy();
    }
    this.entries.clear();
    this.events.removeAllListeners();
  }
}
