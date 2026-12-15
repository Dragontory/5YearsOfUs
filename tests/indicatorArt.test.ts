import { describe, expect, it } from 'vitest';
import { GLYPHS, paintIndicator } from '../src/game/art/indicatorArt';
import { INDICATOR_HEIGHT, INDICATOR_WIDTH } from '../src/game/interactions/indicatorPlacement';
import type { IndicatorIcon } from '../src/game/interactions/types';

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
});
