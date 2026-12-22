import { describe, expect, it, vi } from 'vitest';
import type * as Phaser from 'phaser';
import { INDICATOR_MAX_RISE, propInteractable } from '../src/game/interactions/Interactable';
import { placeIndicator } from '../src/game/interactions/indicatorPlacement';
import { InteractionLog, selectVariant } from '../src/game/interactions/InteractionLog';
import { runActions, type ActionHandlers } from '../src/game/interactions/runActions';
import { InputLock } from '../src/game/systems/InputLock';

describe('InteractionLog and selectVariant', () => {
  it('counts completed interactions per id', () => {
    const log = new InteractionLog();
    expect(log.count('sign')).toBe(0);
    expect(log.record('sign')).toBe(1);
    expect(log.record('sign')).toBe(2);
    expect(log.count('rock')).toBe(0);
  });

  it('uses one variant per visit and repeats the last one', () => {
    const variants = ['first', 'second', 'after'];
    expect([0, 1, 2, 3, 10].map((times) => selectVariant(variants, times))).toEqual([
      'first',
      'second',
      'after',
      'after',
      'after',
    ]);
    expect(selectVariant([], 0)).toBeUndefined();
  });
});

type TestAction = { type: 'say'; text: string } | { type: 'wait'; ms: number };

describe('runActions', () => {
  it('runs actions in order, waiting for asynchronous ones', async () => {
    const log: string[] = [];
    const handlers: ActionHandlers<TestAction, string[]> = {
      say: (action, context) => {
        context.push(action.text);
      },
      wait: async (action, context) => {
        await new Promise((resolve) => setTimeout(resolve, action.ms));
        context.push(`waited ${action.ms}`);
      },
    };
    await runActions(
      [
        { type: 'say', text: 'a' },
        { type: 'wait', ms: 5 },
        { type: 'say', text: 'b' },
      ],
      handlers,
      log,
    );
    expect(log).toEqual(['a', 'waited 5', 'b']);
  });

  it('stops at the first error and passes it on', async () => {
    const after = vi.fn();
    const handlers: ActionHandlers<TestAction, null> = {
      say: () => {
        throw new Error('boom');
      },
      wait: after,
    };
    await expect(
      runActions(
        [
          { type: 'say', text: 'a' },
          { type: 'wait', ms: 1 },
        ],
        handlers,
        null,
      ),
    ).rejects.toThrow('boom');
    expect(after).not.toHaveBeenCalled();
  });
});

describe('InputLock', () => {
  it('stays locked until every holder releases it', () => {
    const lock = new InputLock();
    expect(lock.isLocked).toBe(false);
    const releaseDialogue = lock.acquire('dialogue');
    const releaseMenu = lock.acquire('menu');
    expect(lock.reasons).toEqual(['dialogue', 'menu']);
    releaseDialogue();
    expect(lock.isLocked).toBe(true);
    releaseMenu();
    expect(lock.isLocked).toBe(false);
  });

  it('ignores a second release of the same hold', () => {
    const lock = new InputLock();
    const release = lock.acquire('dialogue');
    lock.acquire('other');
    release();
    release();
    expect(lock.reasons).toEqual(['other']);
  });
});

describe('placeIndicator', () => {
  const player = { x: 100, y: 100, height: 27, width: 12 };

  it('keeps indicators that are clear of the player where they are', () => {
    expect(placeIndicator({ x: 100, y: 40 }, player)).toEqual({ x: 100, y: 40 });
    expect(placeIndicator({ x: 130, y: 90 }, player)).toEqual({ x: 130, y: 90 });
  });

  it('lifts an indicator that would cover the player to just above their head', () => {
    expect(placeIndicator({ x: 102, y: 85 }, player)).toEqual({ x: 102, y: 72 });
  });
});

describe('propInteractable', () => {
  const at = (height: number) => {
    const image = { x: 100, y: 200, displayHeight: height } as Phaser.GameObjects.Image;
    const definition = { id: 'thing', icon: 'talk' as const, variants: [] };
    return propInteractable(definition, image, {
      x: 90,
      y: 190,
      width: 20,
      height: 10,
    }).indicatorAnchor();
  };

  it('floats the indicator just above a prop', () => {
    expect(at(30)).toEqual({ x: 100, y: 168 });
  });

  it('keeps it on the front of a tall building, where it stays on screen at its doors', () => {
    // Geisel Library's art is 152 pixels tall: its roof is off screen from its doors.
    expect(at(152)).toEqual({ x: 100, y: 200 - INDICATOR_MAX_RISE });
    // The top of the view is about 135 pixels above her, and she stands a tile below.
    expect(INDICATOR_MAX_RISE + 13).toBeLessThan(120);
  });
});
