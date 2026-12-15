import { describe, expect, it } from 'vitest';
import { GLYPHS, paintIndicator } from '../src/game/art/indicatorArt';
import { INDICATOR_HEIGHT, INDICATOR_WIDTH } from '../src/game/interactions/indicatorPlacement';
import type { IndicatorIcon } from '../src/game/interactions/types';
import { CHARACTERS } from '../src/game/config/characters';
import { generateSandboxMap } from '../src/game/maps/sandboxMap';
import {
  isSandboxInteractionId,
  SANDBOX_INTERACTIONS,
} from '../src/game/scenes/sandbox/sandboxInteractions';
import { classifyPhotoSource } from '../src/game/ui/photos/photoSource';

// Files that exist under public/ (keys only: nothing is imported).
const publicFiles = new Set(
  Object.keys(import.meta.glob('/public/content/**/*')).map((path) =>
    path.slice('/public/'.length),
  ),
);
const existsSync = (path: string): boolean => publicFiles.has(path.replace(/^public\//, ''));

const pageText = (page: string | { readonly text: string }): string =>
  typeof page === 'string' ? page : page.text;

describe('sandbox interactions', () => {
  it.each(Object.entries(SANDBOX_INTERACTIONS))('%s is well-formed', (key, definition) => {
    expect(definition.id).toBe(key);
    expect(definition.variants.length).toBeGreaterThan(0);
    for (const actions of definition.variants) {
      expect(actions.length).toBeGreaterThan(0);
      for (const action of actions) {
        if (action.type === 'dialogue') {
          expect(action.pages.length).toBeGreaterThan(0);
          for (const page of action.pages) {
            expect(pageText(page).trim()).not.toBe('');
            if (typeof page !== 'string' && 'speaker' in page) {
              expect(Object.keys(CHARACTERS)).toContain(page.speaker);
            }
          }
          if ('speaker' in action) expect(Object.keys(CHARACTERS)).toContain(action.speaker);
        }
        if (action.type === 'photos') {
          expect(action.photos.length).toBeGreaterThan(0);
        }
      }
    }
  });

  it('defines every interaction the sandbox map refers to', () => {
    const map = generateSandboxMap();
    const referenced = [
      ...map.objects.flatMap((object) => (object.interaction ? [object.interaction] : [])),
      ...map.areas.map((area) => area.interaction),
    ];
    expect([...referenced].sort()).toEqual([
      'flower-bed',
      'memory-board',
      'sandbox-bush',
      'sandbox-rock',
      'sandbox-sign',
      'sandbox-tree',
    ]);
    for (const id of referenced) {
      expect(isSandboxInteractionId(id)).toBe(true);
    }
  });

  it('has a talkable interaction for both characters', () => {
    expect(SANDBOX_INTERACTIONS.him.icon).toBe('talk');
    expect(SANDBOX_INTERACTIONS.her.icon).toBe('talk');
  });

  it('keeps personal lines as clearly labeled placeholders', () => {
    for (const id of ['him', 'her'] as const) {
      for (const actions of SANDBOX_INTERACTIONS[id].variants) {
        for (const action of actions) {
          for (const page of action.pages) expect(pageText(page)).toMatch(/^\[INSERT [^\]]+\]/);
        }
      }
    }
  });
});

describe('indicator art', () => {
  it('has 7×5 glyphs', () => {
    for (const rows of Object.values(GLYPHS)) {
      expect(rows).toHaveLength(5);
      for (const row of rows) expect(row).toHaveLength(7);
    }
  });

  it.each(['talk', 'read', 'inspect'] satisfies IndicatorIcon[])(
    '%s bubble matches the placement size and points down at its center',
    (icon) => {
      const art = paintIndicator(icon);
      expect(art.width).toBe(INDICATOR_WIDTH);
      expect(art.height).toBe(INDICATOR_HEIGHT);
      const bottomRow = Array.from({ length: art.width }, (_, x) =>
        art.isOpaque(x, art.height - 1),
      );
      expect(bottomRow.indexOf(true)).toBe((art.width - 1) / 2);
      expect(bottomRow.lastIndexOf(true)).toBe((art.width - 1) / 2);
    },
  );

  it('shows sample photos that exist, plus one placeholder and one missing file', () => {
    const [, photos] = SANDBOX_INTERACTIONS['memory-board'].variants[0];
    const sources = photos.photos.map((photo) => classifyPhotoSource(photo.src));
    const files = sources.flatMap((source) => (source.kind === 'file' ? [source.path] : []));
    expect(sources.filter((source) => source.kind === 'placeholder')).toHaveLength(1);
    expect(files.filter((path) => existsSync(`public/${path}`))).toHaveLength(3);
    expect(files.filter((path) => !existsSync(`public/${path}`))).toEqual([
      'content/examples/photos/not-added-yet.jpg',
    ]);
  });
});
