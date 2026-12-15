import { describe, expect, it } from 'vitest';
import {
  generateSandboxMap,
  SANDBOX_TILE_COUNT,
  SandboxTile,
  type SandboxMap,
} from '../src/game/maps/sandboxMap';
import { createRng } from '../src/game/utils/random';

function tileAt(map: SandboxMap, x: number, y: number): number | undefined {
  return map.tiles[y]?.[x];
}

/** Every path tile reachable from the spawn point by walking along the path. */
function reachablePathTiles(map: SandboxMap): Set<string> {
  const seen = new Set<string>();
  const queue: Array<[number, number]> = [[map.spawn.tileX, map.spawn.tileY]];
  while (queue.length > 0) {
    const [x, y] = queue.pop()!;
    const key = `${x},${y}`;
    if (seen.has(key) || tileAt(map, x, y) !== SandboxTile.Path) continue;
    seen.add(key);
    queue.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
  }
  return seen;
}

describe('generateSandboxMap', () => {
  const map = generateSandboxMap();

  it('has the requested dimensions', () => {
    expect(map.tiles).toHaveLength(map.height);
    for (const row of map.tiles) {
      expect(row).toHaveLength(map.width);
    }
  });

  it('only uses tiles that exist in the tileset', () => {
    for (const row of map.tiles) {
      for (const tile of row) {
        expect(tile).toBeGreaterThanOrEqual(0);
        expect(tile).toBeLessThan(SANDBOX_TILE_COUNT);
      }
    }
  });

  it('is deterministic for the same seed', () => {
    expect(generateSandboxMap({ seed: 42 })).toEqual(generateSandboxMap({ seed: 42 }));
  });

  it('spawns the player on the path', () => {
    expect(tileAt(map, map.spawn.tileX, map.spawn.tileY)).toBe(SandboxTile.Path);
  });

  it('has a continuous path that reaches all four edges', () => {
    const reachable = [...reachablePathTiles(map)].map((key) => key.split(',').map(Number));
    expect(reachable.some(([x]) => x === 0)).toBe(true);
    expect(reachable.some(([x]) => x === map.width - 1)).toBe(true);
    expect(reachable.some(([, y]) => y === 0)).toBe(true);
    expect(reachable.some(([, y]) => y === map.height - 1)).toBe(true);
  });
});

describe('createRng', () => {
  it('repeats the same sequence for the same seed and stays in [0, 1)', () => {
    const a = createRng(99);
    const b = createRng(99);
    for (let i = 0; i < 100; i++) {
      const value = a();
      expect(value).toBe(b());
      expect(value).toBeGreaterThanOrEqual(0);
      expect(value).toBeLessThan(1);
    }
  });
});
